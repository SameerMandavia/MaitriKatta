package com.maitrikatta.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.util.Collections;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.ResultActions;

class AdminOrderIT extends OrderingTest {

    @Test
    void anOrderMovesOneStepAtATimeToDelivery() throws Exception {
        String number = placed(null);
        move(number, "OUT_FOR_DELIVERY").andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ORDER_STATUS_CHANGED"));
        move(number, "PREPARING").andExpect(status().isOk());
        move(number, "PREPARING").andExpect(status().isOk()); // a repeated tap changes nothing
        move(number, "OUT_FOR_DELIVERY").andExpect(status().isOk());
        send(HttpMethod.PATCH, number, "status", "{\"status\":\"DELIVERED\",\"cashCollected\":true}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.order.codPaymentStatus").value("COLLECTED"))
                .andExpect(jsonPath("$.cashCollectedAt").value(MONDAY_NOON.toString()))
                .andExpect(jsonPath("$.history[*].status",
                        contains("PLACED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED")))
                .andExpect(jsonPath("$.history[*].by", contains("Asha", "Test Admin", "Test Admin", "Test Admin")));
        move(number, "PLACED").andExpect(status().isConflict());
        cancel(number, "Too late", true).andExpect(status().isConflict());
        assertThat(jdbc.queryForObject("SELECT delivered_at IS NOT NULL FROM orders WHERE order_number = ?",
                Boolean.class, number)).isTrue();
        assertThat(audited(number)).isEqualTo(4); // three steps and the cash
    }

    @Test
    void cashCanBeTakenBackButOnlyOnceTheOrderIsOnItsWay() throws Exception {
        String number = placed(null);
        send(HttpMethod.PATCH, number, "status", "{\"status\":\"PREPARING\",\"cashCollected\":true}")
                .andExpect(status().isBadRequest());
        cash(number, true).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("CASH_NOT_DUE"));
        move(number, "PREPARING");
        move(number, "OUT_FOR_DELIVERY");
        cash(number, true).andExpect(jsonPath("$.order.codPaymentStatus").value("COLLECTED"));
        cancel(number, "Customer refused", false).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CASH_COLLECTED"));
        cash(number, false).andExpect(jsonPath("$.order.codPaymentStatus").value("PENDING"))
                .andExpect(jsonPath("$.cashCollectedAt").isEmpty());
        cancel(number, "Customer refused", false).andExpect(status().isOk());
        assertThat(stock()).isEqualTo(18); // the food was cooked
    }

    @Test
    void cancellingRestoresStockAndPromoUseAndTellsTheCustomerWhy() throws Exception {
        String code = createPromo("\"discountType\":\"PERCENT\",\"percentOff\":10", 1);
        String number = placed(code);
        assertThat(used(code)).isEqualTo(1);
        cancel(number, " ", true).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.reason").exists());
        cancel(number, "Gas ran out", true).andExpect(status().isOk())
                .andExpect(jsonPath("$.order.status").value("CANCELLED"))
                .andExpect(jsonPath("$.order.codPaymentStatus").value("FAILED"))
                .andExpect(jsonPath("$.order.cancellationFeePaise").value(0));
        assertThat(stock()).isEqualTo(20);
        assertThat(used(code)).isZero();
        assertThat(jdbc.queryForList("SELECT reason FROM stock_movements WHERE dish_id = ? ORDER BY id", String.class,
                dish)).containsExactly("INITIAL", "ORDER_PLACED", "ORDER_CANCELLED");
        mvc.perform(get("/api/orders/" + number).cookie(customer))
                .andExpect(jsonPath("$.cancelReason").value("Gas ran out"));
        move(number, "PREPARING").andExpect(status().isConflict());
    }

    @Test
    void parallelCancellationsRestoreStockOnce() throws Exception {
        String number = placed(null);
        adminSession();
        var results = inParallel(4, i -> String.valueOf(cancel(number, "Closed early", true).andReturn().getResponse()
                .getStatus()));
        assertThat(Collections.frequency(results, "200")).isEqualTo(1);
        assertThat(Collections.frequency(results, "409")).isEqualTo(3);
        assertThat(stock()).isEqualTo(20);
    }

    @Test
    void ordersCanBeFiltered() throws Exception {
        String name = "Filter " + UUID.randomUUID();
        String first = placed(null, name);
        String second = placed(null, name);
        move(second, "PREPARING");
        list("q=" + name).andExpect(jsonPath("$.items[*].orderNumber", contains(second, first)));
        list("q=" + name + "&sort=id,asc").andExpect(jsonPath("$.items[*].orderNumber", contains(first, second)));
        list("q=" + name + "&status=PLACED&status=DELIVERED")
                .andExpect(jsonPath("$.items[*].orderNumber", contains(first)));
        list("q=" + first.toLowerCase()).andExpect(jsonPath("$.items[*].orderNumber", contains(first)));
        list("q=" + name + "&from=2027-01-04&to=2027-01-04").andExpect(jsonPath("$.totalItems").value(2));
        list("q=" + name + "&from=2027-01-05").andExpect(jsonPath("$.totalItems").value(0));
        list("q=" + name + "&cash=PENDING").andExpect(jsonPath("$.totalItems").value(2));
        list("q=" + name + "&cash=COLLECTED").andExpect(jsonPath("$.totalItems").value(0));
        list("q=5678&size=1").andExpect(jsonPath("$.items[0].customerPhone").value("••••••5678"));
        list("q=567").andExpect(jsonPath("$.items[?(@.customerName == '" + name + "')]").isEmpty());
    }

    @Test
    void customersCannotManageOrders() throws Exception {
        String number = placed(null);
        for (HttpMethod method : new HttpMethod[] {HttpMethod.GET, HttpMethod.PATCH}) {
            mvc.perform(json(method, "/api/admin/orders/" + number + (method == HttpMethod.GET ? "" : "/status"),
                    "{\"status\":\"PREPARING\"}").cookie(customer)).andExpect(status().isForbidden());
        }
        mvc.perform(get("/api/admin/orders")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/orders/MK-NOPE").cookie(adminSession())).andExpect(status().isNotFound());
    }

    private String placed(String promo) throws Exception {
        return placed(promo, "Asha");
    }

    /** Two portions, delivered nearby. */
    private String placed(String promo, String name) throws Exception {
        String body = order(2, "near", promo, promo == null ? 30000 : 27000).replace("Asha", name);
        return JsonPath.read(place(customer, key(), body).andExpect(status().isCreated()).andReturn().getResponse()
                .getContentAsString(), "$.orderNumber");
    }

    private ResultActions send(HttpMethod method, String number, String action, String body) throws Exception {
        return mvc.perform(json(method, "/api/admin/orders/" + number + "/" + action, body).cookie(adminSession()));
    }

    private ResultActions move(String number, String status) throws Exception {
        return send(HttpMethod.PATCH, number, "status", "{\"status\":\"%s\"}".formatted(status));
    }

    private ResultActions cash(String number, boolean collected) throws Exception {
        return send(HttpMethod.PUT, number, "cash", "{\"collected\":%s}".formatted(collected));
    }

    private ResultActions cancel(String number, String reason, boolean returnToStock) throws Exception {
        return send(HttpMethod.POST, number, "cancel",
                "{\"reason\":\"%s\",\"returnToStock\":%s}".formatted(reason, returnToStock));
    }

    private ResultActions list(String query) throws Exception {
        return mvc.perform(get("/api/admin/orders?" + query).cookie(adminSession())).andExpect(status().isOk());
    }

    private int audited(String number) {
        return jdbc.queryForObject("SELECT COUNT(*) FROM audit_logs WHERE entity_type = 'Order' AND entity_id = ?",
                Integer.class, number);
    }
}
