package com.maitrikatta.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.time.Instant;
import java.util.HashSet;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.ResultActions;

/** Staff take an order from somebody who calls. */
class PhoneOrderIT extends OrderingTest {

    @Test
    void aCallerWithoutAnAccountCanOrder() throws Exception {
        String phone = randomPhone();
        caller(phone).andExpect(status().isOk()).andExpect(jsonPath("$.customerId").isEmpty())
                .andExpect(jsonPath("$.name").isEmpty()).andExpect(jsonPath("$.lastAddress").isEmpty());
        String number = number(call(key(), phone, 2, "near", 30000).andExpect(status().isCreated()));
        assertThat(stock()).isEqualTo(18);
        mvc.perform(get("/api/admin/orders/" + number).cookie(adminSession())).andExpect(status().isOk())
                .andExpect(jsonPath("$.takenByPhone").value(true)).andExpect(jsonPath("$.customerId").isEmpty())
                .andExpect(jsonPath("$.history[0].by").value("Test Admin"));
        assertThat(jdbc.queryForObject("SELECT CONCAT(action, ' ', new_value) FROM audit_logs WHERE entity_id = ?",
                String.class, number)).isEqualTo("ORDER_TAKEN_BY_PHONE ₹300.00");
        caller(phone).andExpect(jsonPath("$.name").value("Ravi"))
                .andExpect(jsonPath("$.lastAddress").value(org.hamcrest.Matchers.containsString("MG Road")));

        // Nobody else's business, and staff can finish or cancel it like any other order
        mvc.perform(get("/api/orders/" + number).cookie(customer)).andExpect(status().isNotFound());
        mvc.perform(json(HttpMethod.POST, "/api/orders/" + number + "/cancel", "{}").cookie(customer))
                .andExpect(status().isNotFound());
        mvc.perform(json(HttpMethod.POST, "/api/admin/orders/" + number + "/cancel",
                "{\"reason\":\"Called back\",\"returnToStock\":true}").cookie(adminSession())).andExpect(status().isOk());
        assertThat(stock()).isEqualTo(20);
    }

    @Test
    void theOrderShowsInTheAccountOfTheCaller() throws Exception {
        String phone = randomPhone();
        customer = register(phone).andReturn().getResponse().getCookie("mk_session");
        mvc.perform(json(HttpMethod.POST, "/api/account/addresses", """
                {"label":"Home","address":{"line1":"Flat 9","line2":"MG Road","city":"Pune","pincode":"411001"}}""").cookie(customer))
                .andExpect(status().is2xxSuccessful());
        caller("+91 " + phone).andExpect(jsonPath("$.customerId").isNumber()).andExpect(jsonPath("$.name").value("Asha"))
                .andExpect(jsonPath("$.blocked").value(false))
                .andExpect(jsonPath("$.addresses[0].address.line1").value("Flat 9"));
        String number = number(call(key(), phone, 2, "near", 30000).andExpect(status().isCreated()));
        mvc.perform(get("/api/orders/" + number).cookie(customer)).andExpect(status().isOk())
                .andExpect(jsonPath("$.totalPaise").value(30000));
        mvc.perform(json(HttpMethod.POST, "/api/orders/" + number + "/cancel", "{}").cookie(customer))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CANCELLED"));
    }

    @Test
    void staffMayGoPastOpeningHoursAndTheMinimumButNotPastStockOrDistance() throws Exception {
        frozenTime = Instant.parse("2027-01-04T02:30:00Z"); // 08:00, closed
        mvc.perform(json(HttpMethod.POST, "/api/admin/phone-orders/quote", order(1, "near", null, 0))
                .cookie(adminSession())).andExpect(status().isOk())
                .andExpect(jsonPath("$.problems[?(@.code == 'CLOSED')]").isNotEmpty())
                .andExpect(jsonPath("$.problems[?(@.code == 'BELOW_MINIMUM')]").isNotEmpty());
        call(key(), randomPhone(), 1, "near", 15000).andExpect(status().isCreated());
        refusedCall("INSUFFICIENT_STOCK", 20, "near", 300000);
        refusedCall("OUT_OF_RANGE", 1, "9 km", 15000);
        refusedCall("ADDRESS_NOT_FOUND", 1, "unknown", 15000);
        refusedCall("TOTAL_CHANGED", 1, "near", 14000);
        refused("CLOSED", order(1, "near", null, 15000)); // customers still cannot
        assertThat(stock()).isEqualTo(19);
    }

    @Test
    void aDoubleTapTakesOneOrder() throws Exception {
        String key = key();
        String phone = randomPhone();
        adminSession();
        var numbers = inParallel(4, i -> number(call(key, phone, 1, "near", 15000)));
        assertThat(new HashSet<>(numbers)).hasSize(1);
        assertThat(stock()).isEqualTo(19);
        call("short", phone, 1, "near", 15000).andExpect(status().isBadRequest());
    }

    @Test
    void onlyStaffTakePhoneOrders() throws Exception {
        caller("12").andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.phone").exists());
        for (String path : new String[] {"/caller", "/quote", ""}) {
            mvc.perform(json(HttpMethod.POST, "/api/admin/phone-orders" + path, body(randomPhone(), 1, "near", 15000))
                    .cookie(customer).header("Idempotency-Key", key())).andExpect(status().isForbidden());
        }
    }

    private void refusedCall(String code, int quantity, String line1, long total) throws Exception {
        call(key(), randomPhone(), quantity, line1, total).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(code));
    }

    private ResultActions caller(String phone) throws Exception {
        return mvc.perform(json(HttpMethod.POST, "/api/admin/phone-orders/caller", "{\"phone\":\"" + phone + "\"}")
                .cookie(adminSession()));
    }

    private ResultActions call(String key, String phone, int quantity, String line1, long total) throws Exception {
        return mvc.perform(json(HttpMethod.POST, "/api/admin/phone-orders", body(phone, quantity, line1, total))
                .cookie(adminSession()).header("Idempotency-Key", key));
    }

    private String body(String phone, int quantity, String line1, long total) {
        return order(quantity, line1, null, total).replace("9812345678", phone).replace("Asha", "Ravi");
    }

    private static String number(ResultActions placed) throws Exception {
        return JsonPath.read(placed.andReturn().getResponse().getContentAsString(), "$.orderNumber");
    }
}
