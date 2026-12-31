package com.maitrikatta.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

class ContentIT extends IntegrationTest {

    @BeforeEach
    void empty() {
        jdbc.update("DELETE FROM offers");
        jdbc.update("DELETE FROM testimonials");
    }

    @Test
    void adminsManageOffers() throws Exception {
        int id = id(offer(HttpMethod.POST, "", "\"20% off\"", null, "2027-01-31T18:29:59Z").andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Family night")));
        String url = "/api/admin/offers/" + id;
        byte[] png = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n'};
        mvc.perform(multipart(url + "/image").file(new MockMultipartFile("file", png)).cookie(adminSession()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.imageUrl").isNotEmpty());
        mvc.perform(delete(url + "/image").cookie(adminSession())).andExpect(jsonPath("$.imageUrl").isEmpty());
        offer(HttpMethod.PUT, "/" + id, null, 19900L, "2027-01-31T18:29:59Z").andExpect(status().isOk())
                .andExpect(jsonPath("$.discountText").isEmpty()).andExpect(jsonPath("$.pricePaise").value(19900));
        mvc.perform(get("/api/admin/offers").cookie(adminSession())).andExpect(jsonPath("$.totalItems").value(1));

        offer(HttpMethod.PUT, "/" + id, "\"20% off\"", 19900L, "2027-01-31T18:29:59Z").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.pricePaise").exists());
        offer(HttpMethod.PUT, "/" + id, null, null, "2026-12-01T00:00:00Z").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.endsAt").exists());
        offer(HttpMethod.PUT, "/" + id, null, null, "+20270-01-01T00:00:00Z").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.endsAt").exists());
        mvc.perform(get("/api/admin/offers").cookie(customerSession())).andExpect(status().isForbidden());

        mvc.perform(delete(url).cookie(adminSession())).andExpect(status().isNoContent());
        mvc.perform(get(url).cookie(adminSession())).andExpect(status().isNotFound());
        assertThat(jdbc.queryForList("SELECT action FROM audit_logs WHERE entity_type = 'Offer' AND entity_id = ? "
                + "ORDER BY id", String.class, String.valueOf(id))).containsExactly("OFFER_CREATED", "OFFER_UPDATED",
                "OFFER_UPDATED", "OFFER_UPDATED", "OFFER_DELETED");
    }

    @Test
    void adminsWriteHideAndReorderQuotes() throws Exception {
        int asha = id(quote(HttpMethod.POST, "", "Asha", true).andExpect(status().isCreated()));
        int ravi = id(quote(HttpMethod.POST, "", "Ravi", true));
        quote(HttpMethod.POST, "", " ", true).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.authorName").exists());
        shownAuthors("Ravi", "Asha"); // the newest first
        reorder(asha, ravi).andExpect(status().isOk());
        shownAuthors("Asha", "Ravi");
        reorder(asha).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("LIST_CHANGED"));
        reorder(asha, asha).andExpect(status().isConflict());
        quote(HttpMethod.PUT, "/" + asha, "Asha", false).andExpect(status().isOk());
        shownAuthors("Ravi");
        mvc.perform(delete("/api/admin/testimonials/" + ravi).cookie(adminSession())).andExpect(status().isNoContent());
        mvc.perform(get("/api/admin/testimonials").cookie(adminSession()))
                .andExpect(jsonPath("$[*].authorName", contains("Asha")));
    }

    @Test
    void onlyRunningOffersAreShown() throws Exception {
        frozenTime = Instant.parse("2027-01-04T06:30:00Z");
        offer("Running", "2027-01-04 06:30:00", "2027-01-05 00:00:00", true);
        offer("Ended", "2027-01-01 00:00:00", "2027-01-04 06:30:00", true);
        offer("Upcoming", "2027-01-04 06:30:01", "2027-01-05 00:00:00", true);
        offer("Switched off", "2027-01-01 00:00:00", "2027-01-05 00:00:00", false);
        mvc.perform(get("/api/offers")).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[*].title", contains("Running")));
    }

    @Test
    void onlyApprovedTestimonialsAreShownInOrder() throws Exception {
        testimonial("Second", true, 2);
        testimonial("Hidden", false, 0);
        testimonial("First", true, 1);
        mvc.perform(get("/api/testimonials")).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[*].authorName", contains("First", "Second")));
    }

    @Test
    void contactMessagesAreStoredValidatedAndLimited() throws Exception {
        RequestPostProcessor sameClient = r -> {
            r.setRemoteAddr("10.200.0.1");
            return r;
        };
        String valid = "{\"name\":\"Asha\",\"phone\":\"98123 45678\",\"message\":\"Table for six?\"}";
        for (int i = 0; i < 4; i++) {
            mvc.perform(json(HttpMethod.POST, "/api/contact-messages", valid).with(sameClient))
                    .andExpect(status().isNoContent());
        }
        mvc.perform(json(HttpMethod.POST, "/api/contact-messages", valid.replace("98123", "123")).with(sameClient))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.phone").exists());
        mvc.perform(json(HttpMethod.POST, "/api/contact-messages", valid).with(sameClient))
                .andExpect(status().isTooManyRequests());
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM contact_messages WHERE phone = '+919812345678' "
                + "AND message = 'Table for six?' AND handled_at IS NULL", Integer.class)).isEqualTo(4);
    }

    private ResultActions offer(HttpMethod method, String path, String discount, Long price, String ends)
            throws Exception {
        return mvc.perform(json(method, "/api/admin/offers" + path, """
                {"title":" Family night ","description":"","discountText":%s,"pricePaise":%s,
                 "startsAt":"2026-12-31T18:30:00Z","endsAt":"%s","active":true}""".formatted(discount, price, ends))
                .cookie(adminSession()));
    }

    private ResultActions quote(HttpMethod method, String path, String author, boolean visible) throws Exception {
        return mvc.perform(json(method, "/api/admin/testimonials" + path,
                "{\"authorName\":\"%s\",\"content\":\"Good\",\"rating\":5,\"visible\":%s}".formatted(author, visible))
                .cookie(adminSession()));
    }

    private ResultActions reorder(Integer... ids) throws Exception {
        return mvc.perform(json(HttpMethod.PUT, "/api/admin/testimonials/order", "{\"ids\":" + List.of(ids) + "}")
                .cookie(adminSession()));
    }

    private void shownAuthors(String... authors) throws Exception {
        mvc.perform(get("/api/testimonials")).andExpect(jsonPath("$.items[*].authorName", contains(authors)));
    }

    private static int id(ResultActions created) throws Exception {
        return JsonPath.read(created.andReturn().getResponse().getContentAsString(), "$.id");
    }

    private void offer(String title, String starts, String ends, boolean active) {
        jdbc.update("INSERT INTO offers (title, starts_at, ends_at, active) VALUES (?, ?, ?, ?)",
                title, starts, ends, active);
    }

    private void testimonial(String author, boolean visible, int order) {
        jdbc.update("INSERT INTO testimonials (author_name, content, visible, display_order) VALUES (?, 'Good', ?, ?)",
                author, visible, order);
    }
}
