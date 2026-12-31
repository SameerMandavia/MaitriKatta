package com.maitrikatta.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.ResultActions;

class AccountIT extends OrderingTest {

    @Test
    void onlyADeliveredOrderCanBeRatedAndOnlyByItsCustomer() throws Exception {
        String number = placed();
        review(number, 5, "Lovely").andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ORDER_NOT_DELIVERED"));
        deliver(number);
        mvc.perform(json(HttpMethod.PUT, "/api/orders/" + number + "/review", "{\"rating\":1}")
                .cookie(customerSession())).andExpect(status().isNotFound());
        review(number, 6, null).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.rating").exists());
        review(number, 4, "  Hot and fresh  ").andExpect(status().isOk())
                .andExpect(jsonPath("$.review.rating").value(4))
                .andExpect(jsonPath("$.review.comment").value("Hot and fresh"));
        mvc.perform(get("/api/orders").cookie(customer)).andExpect(jsonPath("$.items[0].review.rating").value(4));
    }

    @Test
    void changingAReviewNeedsANewApproval() throws Exception {
        String number = placed();
        deliver(number);
        var results = inParallel(3, i -> String.valueOf(review(number, 5, "Tap " + i).andReturn().getResponse()
                .getStatus()));
        assertThat(results).containsOnly("200");
        jdbc.update("UPDATE reviews SET status = 'APPROVED' WHERE order_id = " + id(number));
        review(number, 2, " ").andExpect(jsonPath("$.review.comment").isEmpty());
        assertThat(jdbc.queryForList("SELECT rating, status FROM reviews WHERE order_id = " + id(number)))
                .containsExactly(Map.of("rating", 2, "status", "PENDING"));
    }

    @Test
    void onlyWordsTheAdminHasReadReachTheLandingPage() throws Exception {
        String number = placed();
        deliver(number);
        review(number, 5, null);
        long id = jdbc.queryForObject("SELECT id FROM reviews WHERE order_id = " + id(number), Long.class);
        moderate(id, "APPROVED", updatedAt(id)).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("NOTHING_TO_SHOW"));
        review(number, 5, "Lovely");
        String read = updatedAt(id);
        review(number, 1, "Something else");
        moderate(id, "APPROVED", read).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("REVIEW_CHANGED"));
        assertThat(quotes(id)).isEmpty();

        moderate(id, "APPROVED", updatedAt(id)).andExpect(status().isNoContent());
        moderate(id, "APPROVED", read).andExpect(status().isNoContent()); // a double tap
        assertThat(quotes(id)).containsExactly("Something else");
        long quote = jdbc.queryForObject("SELECT id FROM testimonials WHERE review_id = " + id, Long.class);
        mvc.perform(delete("/api/admin/testimonials/" + quote).cookie(adminSession())).andExpect(status().isConflict());

        review(number, 2, "Changed my mind");
        assertThat(quotes(id)).isEmpty();
        moderate(id, "APPROVED", updatedAt(id)).andExpect(status().isNoContent());
        moderate(id, "HIDDEN", null).andExpect(status().isNoContent());
        assertThat(quotes(id)).isEmpty();
        mvc.perform(get("/api/admin/reviews/summary").cookie(adminSession())).andExpect(status().isOk())
                .andExpect(jsonPath("$.total").isNumber()).andExpect(jsonPath("$.averageRating").isNumber());
        mvc.perform(get("/api/admin/reviews").cookie(customer)).andExpect(status().isForbidden());
    }

    @Test
    void theNameCanBeChanged() throws Exception {
        mvc.perform(json(HttpMethod.PATCH, "/api/account", "{\"name\":\" \"}").cookie(customer))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.name").exists());
        mvc.perform(json(HttpMethod.PATCH, "/api/account", "{\"name\":\"Asha Patil\"}").cookie(customer))
                .andExpect(status().isOk());
        mvc.perform(get("/api/auth/me").cookie(customer)).andExpect(jsonPath("$.name").value("Asha Patil"));
        mvc.perform(get("/api/account/addresses").cookie(adminSession())).andExpect(status().isForbidden());
    }

    @Test
    void oneAddressIsAlwaysPreferred() throws Exception {
        long home = lastId(address(HttpMethod.POST, "", "Home", null).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].preferred").value(true)));
        address(HttpMethod.POST, "", "Work", null).andExpect(jsonPath("$[*].preferred", contains(true, false)));
        address(HttpMethod.POST, "", "Aunt", true).andExpect(jsonPath("$[*].label", contains("Aunt", "Home", "Work")))
                .andExpect(jsonPath("$[*].preferred", contains(true, false, false)));
        address(HttpMethod.PUT, "/" + home, "Old home", true)
                .andExpect(jsonPath("$[*].label", contains("Old home", "Work", "Aunt")));
        mvc.perform(delete("/api/account/addresses/" + home).cookie(customer)).andExpect(status().isOk())
                .andExpect(jsonPath("$[*].label", contains("Work", "Aunt")))
                .andExpect(jsonPath("$[*].preferred", contains(true, false)));
        mvc.perform(json(HttpMethod.POST, "/api/account/addresses", "{\"address\":{\"line1\":\"A\",\"pincode\":\"1\"}}")
                        .cookie(customer)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors['address.pincode']").exists());
    }

    @Test
    void addressesArePrivateAndLimited() throws Exception {
        long id = lastId(address(HttpMethod.POST, "", "Home", null));
        var other = customerSession();
        mvc.perform(get("/api/account/addresses").cookie(other)).andExpect(jsonPath("$", hasSize(0)));
        mvc.perform(delete("/api/account/addresses/" + id).cookie(other)).andExpect(status().isNotFound());
        for (int i = 0; i < 7; i++) {
            address(HttpMethod.POST, "", "Extra", null).andExpect(status().isOk());
        }
        var results = inParallel(4, i -> String.valueOf(address(HttpMethod.POST, "", "Last", null).andReturn()
                .getResponse().getStatus()));
        assertThat(Collections.frequency(results, "200")).isEqualTo(2);
        assertThat(Collections.frequency(results, "409")).isEqualTo(2);
    }

    @Test
    void deletingTheAccountKeepsOrdersButNothingPersonal() throws Exception {
        String phone = randomPhone();
        customer = register(phone).andReturn().getResponse().getCookie("mk_session");
        long userId = jdbc.queryForObject("SELECT id FROM users WHERE phone = ?", Long.class, "+91" + phone);
        address(HttpMethod.POST, "", "Home", null);
        jdbc.update("INSERT INTO contact_messages (name, phone, message) VALUES ('Asha', ?, 'Hello')", "+91" + phone);
        String number = placed();
        deleteAccount("wrong-password").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.password").exists());
        deleteAccount(PASSWORD).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ORDER_IN_PROGRESS"));
        deliver(number);
        review(number, 5, "From Asha");
        jdbc.update("INSERT INTO testimonials (review_id, author_name, content) SELECT id, 'Asha', comment FROM reviews "
                + "WHERE user_id = ?", userId);

        deleteAccount(PASSWORD).andExpect(status().isNoContent()).andExpect(cookie().maxAge("mk_session", 0));

        mvc.perform(get("/api/auth/me").cookie(customer)).andExpect(status().isUnauthorized());
        login(phone, PASSWORD).andExpect(status().isUnauthorized());
        assertThat(jdbc.queryForMap("SELECT customer_name, customer_phone, delivery_address, delivery_latitude, "
                + "delivery_longitude, notes, total_paise FROM orders WHERE order_number = ?", number))
                .containsEntry("customer_name", "Deleted customer").containsEntry("customer_phone", "")
                .containsEntry("delivery_address", "").containsEntry("delivery_latitude", null)
                .containsEntry("delivery_longitude", null).containsEntry("notes", null)
                .containsEntry("total_paise", 30000L);
        assertThat(jdbc.queryForMap("SELECT rating, comment FROM reviews WHERE user_id = ?", userId))
                .containsEntry("rating", 5).containsEntry("comment", null);
        for (String table : List.of("addresses WHERE user_id = " + userId, "contact_messages WHERE phone = '+91" + phone
                + "'", "testimonials WHERE author_name = 'Asha'")) {
            assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM " + table, Integer.class)).as(table).isZero();
        }
        mvc.perform(get("/api/admin/orders/" + number).cookie(adminSession())).andExpect(status().isOk())
                .andExpect(jsonPath("$.history[0].by").value("Deleted customer"));
        register(phone).andExpect(status().isCreated()); // the number is free again
    }

    private String placed() throws Exception {
        String body = place(customer, key(), order(2, "near", null, 30000)).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.orderNumber");
    }

    private void deliver(String number) throws Exception {
        for (String step : List.of("PREPARING", "OUT_FOR_DELIVERY", "DELIVERED")) {
            mvc.perform(json(HttpMethod.PATCH, "/api/admin/orders/" + number + "/status",
                    "{\"status\":\"" + step + "\"}").cookie(adminSession())).andExpect(status().isOk());
        }
    }

    private ResultActions review(String number, int rating, String comment) throws Exception {
        return mvc.perform(json(HttpMethod.PUT, "/api/orders/" + number + "/review", "{\"rating\":%d,\"comment\":%s}"
                .formatted(rating, comment == null ? "null" : "\"" + comment + "\"")).cookie(customer));
    }

    private ResultActions moderate(long id, String status, String updatedAt) throws Exception {
        return mvc.perform(json(HttpMethod.PUT, "/api/admin/reviews/" + id + "/status", "{\"status\":\"%s\",\"updatedAt\":%s}"
                .formatted(status, updatedAt == null ? "null" : "\"" + updatedAt + "\"")).cookie(adminSession()));
    }

    /** As the admin sees it in the list. */
    private String updatedAt(long id) throws Exception {
        String body = mvc.perform(get("/api/admin/reviews?status=PENDING&size=100").cookie(adminSession()))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        List<String> found = JsonPath.read(body, "$.items[?(@.id == " + id + ")].updatedAt");
        return found.get(0);
    }

    private List<String> quotes(long reviewId) {
        return jdbc.queryForList("SELECT content FROM testimonials WHERE author_name = 'Asha' AND review_id = ?",
                String.class, reviewId);
    }

    private ResultActions address(HttpMethod method, String path, String label, Boolean preferred) throws Exception {
        return mvc.perform(json(method, "/api/account/addresses" + path, """
                {"label":"%s","address":{"line1":"Flat 1","line2":"MG Road","city":"Pune","pincode":"411001"},
                 "preferred":%s}""".formatted(label, preferred)).cookie(customer));
    }

    private ResultActions deleteAccount(String password) throws Exception {
        return mvc.perform(json(HttpMethod.POST, "/api/account/delete", "{\"password\":\"" + password + "\"}")
                .cookie(customer));
    }

    private static long lastId(ResultActions result) throws Exception {
        List<Integer> ids = JsonPath.read(result.andReturn().getResponse().getContentAsString(), "$[*].id");
        return Collections.max(ids);
    }

    private long id(String number) {
        return jdbc.queryForObject("SELECT id FROM orders WHERE order_number = ?", Long.class, number);
    }
}
