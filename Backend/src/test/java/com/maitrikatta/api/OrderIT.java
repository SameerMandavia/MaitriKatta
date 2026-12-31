package com.maitrikatta.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.matchesPattern;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;

class OrderIT extends OrderingTest {

    private static final Instant MONDAY_3AM = Instant.parse("2027-01-03T21:30:00Z");

    // ------------------------------------------------------------------ Quotes

    @Test
    void quoteShowsDistanceFeeAndTotal() throws Exception {
        quote(2, "2.5 km away", null).andExpect(status().isOk())
                .andExpect(jsonPath("$.subtotalPaise").value(30000))
                .andExpect(jsonPath("$.distanceKm").value(2.5))
                .andExpect(jsonPath("$.deliveryFeePaise").value(2000))
                .andExpect(jsonPath("$.totalPaise").value(32000))
                .andExpect(jsonPath("$.estimatedDeliveryMinutes").value(35))
                .andExpect(jsonPath("$.problems", hasSize(0)));
        quote(2, "1 km away", null).andExpect(jsonPath("$.deliveryFeePaise").value(0));
    }

    @Test
    void quoteWithoutAnAddressLeavesTheFeeOpen() throws Exception {
        mvc.perform(json(HttpMethod.POST, "/api/checkout/quote",
                        "{\"items\":[{\"dishId\":%d,\"quantity\":1}]}".formatted(dish)).cookie(customer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.deliveryFeePaise").isEmpty())
                .andExpect(jsonPath("$.amountToMinimumPaise").value(4900))
                .andExpect(jsonPath("$.problems[*].code", contains("BELOW_MINIMUM")));
    }

    @Test
    void quoteListsEveryProblemAtOnce() throws Exception {
        frozenTime = MONDAY_3AM;
        jdbc.update("UPDATE dishes SET stock_quantity = 0 WHERE id = ?", dish);
        quote(1, "6 km away", "NOPE").andExpect(status().isOk())
                .andExpect(jsonPath("$.nextOpening").value("2027-01-04T05:30:00Z"))
                .andExpect(jsonPath("$.problems[0].message", containsString("Mon 4 Jan, 11:00")))
                .andExpect(jsonPath("$.problems[1].dishId").value(dish))
                .andExpect(jsonPath("$.problems[*].code", contains("CLOSED", "INSUFFICIENT_STOCK", "BELOW_MINIMUM",
                        "PROMO_INVALID", "OUT_OF_RANGE")));
    }

    @Test
    void gstIsChargedOnFoodAfterDiscount() throws Exception {
        setting("gstRatePercent", "5.00");
        String code = createPromo("\"discountType\":\"FLAT\",\"flatOffPaise\":10000", null);
        quote(2, "2 km away", code)
                .andExpect(jsonPath("$.gstPaise").value(1000)) // 5% of 300 - 100
                .andExpect(jsonPath("$.totalPaise").value(22000));
    }

    // ------------------------------------------------------------------ Placing orders

    @Test
    void placingAnOrderRecordsEverything() throws Exception {
        String code = createPromo("\"discountType\":\"PERCENT\",\"percentOff\":10", 5);
        String body = place(customer, key(), order(2, "2.5 km away", code.toLowerCase(), 29000))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.orderNumber", matchesPattern("MK-270104-[2-9A-Z]{5}")))
                .andExpect(jsonPath("$.status").value("PLACED"))
                .andExpect(jsonPath("$.codPaymentStatus").value("PENDING"))
                .andExpect(jsonPath("$.discountPaise").value(3000))
                .andExpect(jsonPath("$.promoCode").value(code))
                .andExpect(jsonPath("$.deliveryAddress").value("2.5 km away, MG Road, Near Temple, Pune 411001"))
                .andReturn().getResponse().getContentAsString();
        String number = JsonPath.read(body, "$.orderNumber");
        Long orderId = jdbc.queryForObject("SELECT id FROM orders WHERE order_number = ?", Long.class, number);

        assertThat(stock()).isEqualTo(18);
        assertThat(jdbc.queryForMap("SELECT quantity_change, quantity_after, reason FROM stock_movements "
                + "WHERE order_id = ?", orderId))
                .containsEntry("quantity_change", -2).containsEntry("quantity_after", 18)
                .containsEntry("reason", "ORDER_PLACED");
        assertThat(jdbc.queryForMap("SELECT type, method, status, amount_paise FROM payments WHERE order_id = ?",
                orderId)).containsEntry("type", "FOOD_COD").containsEntry("method", "CASH")
                .containsEntry("status", "PENDING").containsEntry("amount_paise", 29000L);
        assertThat(jdbc.queryForObject("SELECT discount_paise FROM promo_redemptions WHERE order_id = ?", Long.class,
                orderId)).isEqualTo(3000);
        assertThat(used(code)).isEqualTo(1);

        // Later menu changes do not touch the order
        jdbc.update("UPDATE dishes SET name = 'Renamed', price_paise = 99900 WHERE id = ?", dish);
        mvc.perform(get("/api/orders/" + number).cookie(customer)).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].unitPricePaise").value(15000))
                .andExpect(jsonPath("$.items[0].name", containsString("Order dish")))
                .andExpect(jsonPath("$.statusHistory[0].status").value("PLACED"));
        mvc.perform(get("/api/orders").cookie(customer)).andExpect(jsonPath("$.totalItems").value(1));
    }

    @Test
    void customersOnlySeeTheirOwnOrders() throws Exception {
        String body = place(customer, key(), order(2, "near", null, 30000)).andReturn().getResponse()
                .getContentAsString();
        Cookie other = customerSession();
        mvc.perform(get("/api/orders/" + JsonPath.read(body, "$.orderNumber")).cookie(other))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/orders").cookie(other)).andExpect(jsonPath("$.items", hasSize(0)));
        mvc.perform(get("/api/orders")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/orders").cookie(adminSession())).andExpect(status().isForbidden());
    }

    @Test
    void anOrderIsRefusedWhenAnythingChangedSinceTheQuote() throws Exception {
        jdbc.update("UPDATE dishes SET price_paise = 16000 WHERE id = ?", dish);
        refused("TOTAL_CHANGED", order(2, "near", null, 30000));
        jdbc.update("UPDATE dishes SET stock_quantity = 1 WHERE id = ?", dish);
        refused("INSUFFICIENT_STOCK", order(2, "near", null, 32000));
        jdbc.update("UPDATE dishes SET active = FALSE WHERE id = ?", dish);
        refused("DISH_UNAVAILABLE", order(2, "near", null, 32000));
        assertThat(stock()).isEqualTo(1);
    }

    @Test
    void orderingRulesAreEnforcedWhenPlacing() throws Exception {
        refused("BELOW_MINIMUM", order(1, "near", null, 15000));
        refused("QUANTITY_LIMIT", order(11, "near", null, 165000));
        refused("OUT_OF_RANGE", order(2, "5.02 km away", null, 35000));
        refused("ADDRESS_NOT_FOUND", order(2, "unknown", null, 30000));
        refused("PROMO_INVALID", order(2, "near", "NOPE", 30000));
        frozenTime = MONDAY_3AM;
        refused("CLOSED", order(2, "near", null, 30000));
        frozenTime = MONDAY_NOON;
        jdbc.update("DELETE FROM site_settings WHERE setting_key = 'restaurantLatitude'");
        refused("ORDERING_NOT_SET_UP", order(2, "near", null, 30000));
        assertThat(stock()).isEqualTo(20);
    }

    @Test
    void repeatedLinesForOneDishAreAddedTogether() throws Exception {
        String line = "{\"dishId\":%d,\"quantity\":6}".formatted(dish);
        refused("QUANTITY_LIMIT", order(2, "near", null, 180000)
                .replaceFirst("\\[.*?]", "[" + line + "," + line + "]"));
    }

    @Test
    void invalidDetailsAreReportedPerField() throws Exception {
        place(customer, key(), "{\"items\":[],\"address\":{\"pincode\":\"12\"},\"consent\":false}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.items").exists())
                .andExpect(jsonPath("$.fieldErrors.name").exists())
                .andExpect(jsonPath("$.fieldErrors['address.pincode']").exists())
                .andExpect(jsonPath("$.fieldErrors['address.line1']").exists())
                .andExpect(jsonPath("$.fieldErrors.consent").exists());
        mvc.perform(json(HttpMethod.POST, "/api/orders", order(2, "near", null, 30000)).cookie(customer))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("IDEMPOTENCY_KEY_REQUIRED"));
    }

    @Test
    void scheduledOrdersWorkWhileClosedOnceEnabled() throws Exception {
        frozenTime = MONDAY_3AM;
        String slot = "2027-01-04T07:30:00Z"; // 13:00 in India
        String scheduled = order(2, "near", null, 30000).replaceFirst("\\{", "{\"scheduledFor\":\"" + slot + "\",");
        refused("SLOT_UNAVAILABLE", scheduled);
        mvc.perform(get("/api/restaurant/delivery-slots")).andExpect(jsonPath("$", hasSize(0)));

        setting("scheduledOrdersEnabled", "true");
        mvc.perform(get("/api/restaurant/delivery-slots"))
                .andExpect(jsonPath("$[0]").value("2027-01-04T06:30:00Z")); // first half hour after 11:35
        refused("SLOT_UNAVAILABLE", scheduled.replace("07:30", "07:40"));
        place(customer, key(), scheduled).andExpect(status().isCreated())
                .andExpect(jsonPath("$.scheduledFor").value(slot));
    }

    @Test
    void statusSaysWhenTheRestaurantOpensNext() throws Exception {
        mvc.perform(get("/api/restaurant/status")).andExpect(jsonPath("$.open").value(true))
                .andExpect(jsonPath("$.nextOpening").isEmpty());
        frozenTime = MONDAY_3AM;
        mvc.perform(get("/api/restaurant/status")).andExpect(jsonPath("$.open").value(false))
                .andExpect(jsonPath("$.nextOpening").value("2027-01-04T05:30:00Z"));
    }

    // ------------------------------------------------------------------ Races

    @Test
    void aDoubleTapPlacesOneOrderEvenForTheLastPortions() throws Exception {
        jdbc.update("UPDATE dishes SET stock_quantity = 2 WHERE id = ?", dish);
        String key = key();
        String body = order(2, "near", null, 30000);
        List<String> results = inParallel(4, i -> {
            var response = place(customer, key, body).andReturn().getResponse();
            return response.getStatus() + " " + JsonPath.read(response.getContentAsString(), "$.orderNumber");
        });
        assertThat(results.stream().map(r -> r.substring(0, 3)).sorted()).containsExactly("200", "200", "200", "201");
        assertThat(results.stream().map(r -> r.substring(4)).distinct()).hasSize(1);
        assertThat(stock()).isZero();
    }

    @Test
    void theLastPortionsGoToOneCustomer() throws Exception {
        jdbc.update("UPDATE dishes SET stock_quantity = 5 WHERE id = ?", dish);
        assertThat(ordersFromDifferentCustomers(6, null, 30000)).containsExactly("201", "201",
                "INSUFFICIENT_STOCK", "INSUFFICIENT_STOCK", "INSUFFICIENT_STOCK", "INSUFFICIENT_STOCK");
        assertThat(stock()).isEqualTo(1);
    }

    @Test
    void aPromoCodeNeverPassesItsUsageLimit() throws Exception {
        String code = createPromo("\"discountType\":\"FLAT\",\"flatOffPaise\":5000", 2);
        assertThat(ordersFromDifferentCustomers(5, code, 25000)).containsExactly("201", "201",
                "PROMO_INVALID", "PROMO_INVALID", "PROMO_INVALID");
        assertThat(used(code)).isEqualTo(2);
        assertThat(stock()).isEqualTo(16); // refused orders gave their portions back
    }

    private List<String> ordersFromDifferentCustomers(int count, String promo, long total) throws Exception {
        List<Cookie> customers = new ArrayList<>();
        for (int i = 0; i < count; i++) {
            customers.add(customerSession());
        }
        return inParallel(count, i -> {
            var response = place(customers.get(i), key(), order(2, "near", promo, total)).andReturn().getResponse();
            return response.getStatus() == 201 ? "201" : JsonPath.read(response.getContentAsString(), "$.code");
        }).stream().sorted().toList();
    }
}
