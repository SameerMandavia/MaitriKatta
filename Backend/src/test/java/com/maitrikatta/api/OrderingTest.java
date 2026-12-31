package com.maitrikatta.api;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.ResultActions;

/** The menu dish costs ₹150. Settings are the defaults: ₹199 minimum, 1 km free, then ₹10 per km up to 5 km. */
public abstract class OrderingTest extends IntegrationTest {

    protected static final Instant MONDAY_NOON = Instant.parse("2027-01-04T06:30:00Z");

    protected Cookie customer;
    protected long dish;

    @BeforeEach
    void openRestaurantWithOneDish() throws Exception {
        setting("restaurantLatitude", "20.000000");
        setting("restaurantLongitude", "75.000000");
        frozenTime = MONDAY_NOON; // open: the default hours are 11:00 to 23:00
        customer = customerSession();
        dish = createDish(20);
    }

    @AfterEach
    void restoreDefaultSettings() {
        jdbc.update("DELETE FROM site_settings WHERE setting_key IN ('restaurantLatitude', 'restaurantLongitude', "
                + "'scheduledOrdersEnabled', 'gstRatePercent', 'ordersPausedUntil')");
    }

    protected interface Task {
        String run(int index) throws Exception;
    }

    protected static List<String> inParallel(int count, Task task) throws Exception {
        List<Callable<String>> work = new ArrayList<>();
        for (int i = 0; i < count; i++) {
            int index = i;
            work.add(() -> task.run(index));
        }
        var pool = Executors.newFixedThreadPool(count);
        try {
            List<String> results = new ArrayList<>();
            for (Future<String> result : pool.invokeAll(work)) {
                results.add(result.get());
            }
            return results;
        } finally {
            pool.shutdown();
        }
    }

    protected void setting(String key, String value) {
        jdbc.update("REPLACE INTO site_settings (setting_key, setting_value) VALUES (?, ?)", key, value);
    }

    protected long createDish(int stock) throws Exception {
        String body = mvc.perform(json(HttpMethod.POST, "/api/admin/dishes", MenuIT.dish(1,
                        "Order dish " + UUID.randomUUID(), 15000, ",\"initialStock\":" + stock)).cookie(adminSession()))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.<Number>read(body, "$.id").longValue();
    }

    protected String createPromo(String discount, Integer limit) throws Exception {
        String code = "T" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        mvc.perform(json(HttpMethod.POST, "/api/admin/promo-codes", """
                        {"code":"%s",%s,"minOrderPaise":0,"usageLimit":%s,"active":true}"""
                        .formatted(code, discount, limit)).cookie(adminSession())).andExpect(status().isCreated());
        return code;
    }

    protected ResultActions quote(int quantity, String line1, String promo) throws Exception {
        return mvc.perform(json(HttpMethod.POST, "/api/checkout/quote", order(quantity, line1, promo, 0))
                .cookie(customer));
    }

    protected ResultActions place(Cookie session, String key, String body) throws Exception {
        return mvc.perform(json(HttpMethod.POST, "/api/orders", body).cookie(session).header("Idempotency-Key", key));
    }

    protected void refused(String code, String body) throws Exception {
        place(customer, key(), body).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value(code));
    }

    protected String order(int quantity, String line1, String promo, long expectedTotal) {
        return """
                {"items":[{"dishId":%d,"quantity":%d}],"name":"Asha","phone":"9812345678",
                 "address":{"line1":"%s","line2":"MG Road","landmark":"Temple","city":"Pune","pincode":"411001"},
                 "promoCode":%s,"expectedTotalPaise":%d,"consent":true}""".formatted(dish, quantity, line1,
                promo == null ? "null" : "\"" + promo + "\"", expectedTotal);
    }

    protected static String key() {
        return UUID.randomUUID().toString();
    }

    protected int stock() {
        return jdbc.queryForObject("SELECT stock_quantity FROM dishes WHERE id = ?", Integer.class, dish);
    }

    protected int used(String code) {
        return jdbc.queryForObject("SELECT used_count FROM promo_codes WHERE code = ?", Integer.class, code);
    }
}
