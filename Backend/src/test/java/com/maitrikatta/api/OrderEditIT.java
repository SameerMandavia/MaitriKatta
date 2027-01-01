package com.maitrikatta.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.util.Collections;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.ResultActions;

/** Staff put an order right after it was placed. Each order starts with two portions of ₹150. */
class OrderEditIT extends OrderingTest {

    private long other;

    @BeforeEach
    void addSecondDish() throws Exception {
        other = createDish(3);
    }

    // ------------------------------------------------------------------ Dishes

    @Test
    void dishesChangeWithStockTotalAndCash() throws Exception {
        String number = placed(null, 30000);
        String items = items(dish, 1, other, 2);
        send(HttpMethod.POST, number, "dishes/preview", "{\"items\":" + items + "}").andExpect(status().isOk())
                .andExpect(jsonPath("$.totalPaise").value(45000));
        assertThat(stock()).isEqualTo(18); // a preview changes nothing
        dishes(number, items, 45000, true, version(number)).andExpect(status().isOk())
                .andExpect(jsonPath("$.order.items[*].quantity", contains(1, 2)))
                .andExpect(jsonPath("$.order.totalPaise").value(45000))
                .andExpect(jsonPath("$.order.changeReason").value("Ran out"))
                .andExpect(jsonPath("$.version").value(version(number)));
        assertThat(stock()).isEqualTo(19);
        assertThat(stock(other)).isEqualTo(1);
        assertThat(cash(number)).isEqualTo(45000);
        assertThat(jdbc.queryForObject("SELECT CONCAT(old_value, ' > ', new_value) FROM audit_logs WHERE entity_id = ? "
                + "AND action = 'ORDER_DISHES_CHANGED'", String.class, number)).contains("₹300.00", "₹450.00", "Ran out");
        mvc.perform(get("/api/orders/" + number).cookie(customer))
                .andExpect(jsonPath("$.changeReason").value("Ran out"))
                .andExpect(jsonPath("$.totalPaise").value(45000));
        // Cancelling returns what the order has now
        send(HttpMethod.POST, number, "cancel", "{\"reason\":\"x\",\"returnToStock\":true}").andExpect(status().isOk());
        assertThat(stock()).isEqualTo(20);
        assertThat(stock(other)).isEqualTo(3);
    }

    @Test
    void aDishThatRanOutStaysOutOfStock() throws Exception {
        String number = placed(null, 30000);
        dishes(number, items(other, 1), 15000, false, version(number)).andExpect(status().isOk())
                .andExpect(jsonPath("$.order.items[*].dishId", contains((int) other)));
        assertThat(stock()).isEqualTo(18);
    }

    @Test
    void orderedDishesKeepTheirPriceAndNewOnesCostWhatTheyDoNow() throws Exception {
        String number = placed(null, 30000);
        jdbc.update("UPDATE dishes SET price_paise = 20000 WHERE id IN (?, ?)", dish, other);
        dishes(number, items(dish, 3, other, 1), 65000, false, version(number)).andExpect(status().isOk())
                .andExpect(jsonPath("$.order.items[0].lineTotalPaise").value(45000))
                .andExpect(jsonPath("$.order.items[1].lineTotalPaise").value(20000));
    }

    @Test
    void dishesAreRefusedWhenTheyMakeNoSense() throws Exception {
        String number = placed(null, 30000);
        long version = version(number);
        refusedDishes("INSUFFICIENT_STOCK", number, items(dish, 2, other, 4), 90000, version);
        refusedDishes("NOTHING_CHANGED", number, items(dish, 2), 30000, version);
        refusedDishes("TOTAL_CHANGED", number, items(dish, 1), 14000, version);
        refusedDishes("ORDER_CHANGED", number, items(dish, 1), 15000, version - 1);
        refusedDishes("DISH_UNAVAILABLE", number, items(999_999_999L, 1), 15000, version);
        dishes(number, "[]", 0, false, version).andExpect(status().isBadRequest());
        send(HttpMethod.PUT, number, "dishes", "{\"items\":%s,\"reason\":\" \",\"returnToStock\":false,\"expectedTotalPaise\":15000,\"version\":%d}"
                .formatted(items(dish, 1), version)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.reason").exists());
        assertThat(stock()).isEqualTo(18);
        move(number, "PREPARING");
        move(number, "OUT_FOR_DELIVERY");
        refusedDishes("ORDER_STATUS_CHANGED", number, items(dish, 1), 15000, version(number));
    }

    @Test
    void theCustomerKeepsThePromoCode() throws Exception {
        String code = createPromo("\"discountType\":\"PERCENT\",\"percentOff\":10", 1);
        String number = placed(code, 27000);
        // The order is now too small for the code, and the code is switched off
        jdbc.update("UPDATE promo_codes SET min_order_paise = 30000, active = FALSE WHERE code = ?", code);
        dishes(number, items(dish, 1), 13500, false, version(number)).andExpect(status().isOk())
                .andExpect(jsonPath("$.order.discountPaise").value(1500))
                .andExpect(jsonPath("$.order.promoCode").value(code));
        assertThat(used(code)).isEqualTo(1);
        // Once its terms are different, the customer keeps the amount
        jdbc.update("UPDATE promo_codes SET percent_off = 50 WHERE code = ?", code);
        dishes(number, items(dish, 2), 28500, false, version(number)).andExpect(status().isOk())
                .andExpect(jsonPath("$.order.discountPaise").value(1500));
    }

    @Test
    void parallelChangesCountOnce() throws Exception {
        String number = placed(null, 30000);
        long version = version(number);
        adminSession();
        var results = inParallel(4, i -> String.valueOf(dishes(number, items(dish, 1), 15000, true, version).andReturn()
                .getResponse().getStatus()));
        assertThat(Collections.frequency(results, "200")).isEqualTo(1);
        assertThat(Collections.frequency(results, "409")).isEqualTo(3);
        assertThat(stock()).isEqualTo(19);
    }

    // ------------------------------------------------------------------ Delivery details

    @Test
    void correctingTheWordsOfAnAddressKeepsTheFeeAndStaysOutOfTheLog() throws Exception {
        String number = placed(null, 30000);
        delivery(number, "Asha Rao", "9898989898", "\"address\":\"Flat 21, MG Road, Pune 411001\"").andExpect(status().isOk())
                .andExpect(jsonPath("$.order.customerName").value("Asha Rao"))
                .andExpect(jsonPath("$.order.customerPhone").value("+919898989898"))
                .andExpect(jsonPath("$.order.deliveryAddress").value("Flat 21, MG Road, Pune 411001"))
                .andExpect(jsonPath("$.order.totalPaise").value(30000));
        assertThat(jdbc.queryForObject("SELECT new_value FROM audit_logs WHERE entity_id = ? AND action = "
                + "'ORDER_DELIVERY_CHANGED'", String.class, number)).isEqualTo("Changed: name, phone number, address");
        delivery(number, "Asha Rao", "12", "\"address\":\"Flat 21\"").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.phone").exists());
        delivery(number, "Asha Rao", "9898989898", "\"address\":\" \"").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.address").exists());
    }

    @Test
    void anotherPlaceHasItsOwnFee() throws Exception {
        String number = placed(null, 30000);
        send(HttpMethod.POST, number, "delivery/preview", "{" + place("2.5 km") + "}").andExpect(status().isOk())
                .andExpect(jsonPath("$.deliveryFeePaise").value(2000)).andExpect(jsonPath("$.totalPaise").value(32000));
        delivery(number, "Asha", "9812345678", place("2.5 km") + ",\"expectedTotalPaise\":30000")
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("TOTAL_CHANGED"));
        delivery(number, "Asha", "9812345678", place("2.5 km") + ",\"expectedTotalPaise\":32000").andExpect(status().isOk())
                .andExpect(jsonPath("$.order.distanceKm").value(2.5));
        assertThat(cash(number)).isEqualTo(32000);
        send(HttpMethod.POST, number, "delivery/preview", "{" + place("9 km") + "}").andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("OUT_OF_RANGE"));
        send(HttpMethod.POST, number, "delivery/preview", "{" + place("unknown") + "}").andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ADDRESS_NOT_FOUND"));
    }

    // ------------------------------------------------------------------ Money off

    @Test
    void moneyOffComesOffTheCashUntilItIsCollected() throws Exception {
        String number = placed(null, 30000);
        moneyOff(number, 10000, " ").andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.reason").exists());
        moneyOff(number, 30001, "Late").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.amountPaise").exists());
        moneyOff(number, 10000, "Late").andExpect(status().isOk())
                .andExpect(jsonPath("$.order.totalPaise").value(20000))
                .andExpect(jsonPath("$.order.moneyOffReason").value("Late"));
        // The whole amount, not on top of the earlier one
        moneyOff(number, 5000, "Late").andExpect(jsonPath("$.order.totalPaise").value(25000));
        assertThat(cash(number)).isEqualTo(25000);
        // It stays when the dishes change, but never makes the total negative
        moneyOff(number, 20000, "Late");
        dishes(number, items(dish, 1), 0, false, version(number)).andExpect(status().isOk())
                .andExpect(jsonPath("$.order.moneyOffPaise").value(15000));
        moneyOff(number, 0, "").andExpect(jsonPath("$.order.totalPaise").value(15000))
                .andExpect(jsonPath("$.order.moneyOffReason").isEmpty());
        moneyOff(number, 1000, "Late");
        move(number, "PREPARING");
        move(number, "OUT_FOR_DELIVERY");
        send(HttpMethod.PATCH, number, "status", "{\"status\":\"DELIVERED\",\"cashCollected\":true}");
        moneyOff(number, 2000, "Cold").andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("CASH_COLLECTED"));
        mvc.perform(get("/api/admin/sales?from=2027-01-04&to=2027-01-04").cookie(adminSession())).andExpect(result -> {
            String body = result.getResponse().getContentAsString();
            long adds = JsonPath.<Number>read(body, "$.totals.dishesPaise").longValue()
                    - JsonPath.<Number>read(body, "$.totals.discountPaise").longValue()
                    + JsonPath.<Number>read(body, "$.totals.deliveryFeePaise").longValue()
                    + JsonPath.<Number>read(body, "$.totals.gstPaise").longValue();
            assertThat(JsonPath.<Number>read(body, "$.totals.salesPaise").longValue()).isEqualTo(adds);
        });
    }

    // ------------------------------------------------------------------ Undo and notes

    @Test
    void stepsCanBeUndoneOneAtATime() throws Exception {
        String number = placed(null, 30000);
        undo(number, "PLACED").andExpect(status().isConflict());
        move(number, "PREPARING");
        move(number, "OUT_FOR_DELIVERY");
        send(HttpMethod.PATCH, number, "status", "{\"status\":\"DELIVERED\",\"cashCollected\":true}");
        undo(number, "DELIVERED").andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("CASH_COLLECTED"));
        send(HttpMethod.PUT, number, "cash", "{\"collected\":false}");
        undo(number, "DELIVERED").andExpect(status().isOk())
                .andExpect(jsonPath("$.history[*].status", contains("PLACED", "PREPARING", "OUT_FOR_DELIVERY")));
        undo(number, "DELIVERED").andExpect(status().isConflict()); // a double tap undoes one step
        assertThat(jdbc.queryForObject("SELECT delivered_at IS NULL FROM orders WHERE order_number = ?",
                Boolean.class, number)).isTrue();
        undo(number, "OUT_FOR_DELIVERY").andExpect(status().isOk());
        undo(number, "PREPARING").andExpect(jsonPath("$.order.status").value("PLACED"));
        move(number, "PREPARING").andExpect(status().isOk())
                .andExpect(jsonPath("$.history[*].status", contains("PLACED", "PREPARING")));
        send(HttpMethod.POST, number, "cancel", "{\"reason\":\"x\",\"returnToStock\":true}");
        undo(number, "CANCELLED").andExpect(status().isConflict());
    }

    @Test
    void aRatedOrderStaysDelivered() throws Exception {
        String number = placed(null, 30000);
        for (String step : new String[] {"PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"}) {
            move(number, step);
        }
        mvc.perform(json(HttpMethod.PUT, "/api/orders/" + number + "/review", "{\"rating\":5}").cookie(customer))
                .andExpect(status().isOk());
        undo(number, "DELIVERED").andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("ORDER_REVIEWED"));
    }

    @Test
    void onlyStaffSeeNotes() throws Exception {
        String number = placed(null, 30000);
        send(HttpMethod.POST, number, "notes", "{\"text\":\" \"}").andExpect(status().isBadRequest());
        send(HttpMethod.POST, number, "notes", "{\"text\":\"Ring twice\"}").andExpect(status().isOk())
                .andExpect(jsonPath("$.notes[0].text").value("Ring twice"))
                .andExpect(jsonPath("$.notes[0].by").value("Test Admin"));
        assertThat(mvc.perform(get("/api/orders/" + number).cookie(customer)).andReturn().getResponse()
                .getContentAsString()).doesNotContain("Ring twice");
        for (String action : new String[] {"notes", "undo", "dishes/preview", "delivery/preview"}) {
            mvc.perform(json(HttpMethod.POST, "/api/admin/orders/" + number + "/" + action, "{}").cookie(customer))
                    .andExpect(status().isForbidden());
        }
        for (String action : new String[] {"dishes", "delivery", "money-off"}) {
            mvc.perform(json(HttpMethod.PUT, "/api/admin/orders/" + number + "/" + action, "{}").cookie(customer))
                    .andExpect(status().isForbidden());
        }
    }

    // ------------------------------------------------------------------ Helpers

    private String placed(String promo, long total) throws Exception {
        return JsonPath.read(place(customer, key(), order(2, "near", promo, total)).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.orderNumber");
    }

    /** Dish ids, each followed by its quantity. */
    private static String items(long... idsAndQuantities) {
        StringBuilder items = new StringBuilder();
        for (int i = 0; i < idsAndQuantities.length; i += 2) {
            items.append(i == 0 ? "" : ",").append("{\"dishId\":%d,\"quantity\":%d}"
                    .formatted(idsAndQuantities[i], idsAndQuantities[i + 1]));
        }
        return "[" + items + "]";
    }

    private static String place(String line1) {
        return "\"place\":{\"line1\":\"%s\",\"line2\":\"MG Road\",\"city\":\"Pune\",\"pincode\":\"411001\"}".formatted(line1);
    }

    private ResultActions send(HttpMethod method, String number, String action, String body) throws Exception {
        return mvc.perform(json(method, "/api/admin/orders/" + number + "/" + action, body).cookie(adminSession()));
    }

    private ResultActions dishes(String number, String items, long total, boolean returnToStock, long version)
            throws Exception {
        return send(HttpMethod.PUT, number, "dishes", """
                {"items":%s,"reason":"Ran out","returnToStock":%s,"expectedTotalPaise":%d,"version":%d}"""
                .formatted(items, returnToStock, total, version));
    }

    private void refusedDishes(String code, String number, String items, long total, long version) throws Exception {
        dishes(number, items, total, false, version).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(code));
    }

    private ResultActions delivery(String number, String name, String phone, String where) throws Exception {
        return send(HttpMethod.PUT, number, "delivery", "{\"name\":\"%s\",\"phone\":\"%s\",%s,\"version\":%d}"
                .formatted(name, phone, where, version(number)));
    }

    private ResultActions moneyOff(String number, long paise, String reason) throws Exception {
        return send(HttpMethod.PUT, number, "money-off", "{\"amountPaise\":%d,\"reason\":\"%s\",\"version\":%d}"
                .formatted(paise, reason, version(number)));
    }

    private ResultActions move(String number, String status) throws Exception {
        return send(HttpMethod.PATCH, number, "status", "{\"status\":\"%s\"}".formatted(status));
    }

    private ResultActions undo(String number, String status) throws Exception {
        return send(HttpMethod.POST, number, "undo", "{\"status\":\"%s\"}".formatted(status));
    }

    private long version(String number) {
        return jdbc.queryForObject("SELECT version FROM orders WHERE order_number = ?", Long.class, number);
    }

    private long cash(String number) {
        return jdbc.queryForObject("SELECT p.amount_paise FROM payments p JOIN orders o ON o.id = p.order_id "
                + "WHERE o.order_number = ?", Long.class, number);
    }

    private int stock(long id) {
        return jdbc.queryForObject("SELECT stock_quantity FROM dishes WHERE id = ?", Integer.class, id);
    }
}
