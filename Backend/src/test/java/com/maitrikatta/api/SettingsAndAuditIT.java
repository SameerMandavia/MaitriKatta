package com.maitrikatta.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;

class SettingsAndAuditIT extends IntegrationTest {

    @Test
    void guestsCanReadSettingsWithTheirDefaults() throws Exception {
        mvc.perform(get("/api/settings")).andExpect(status().isOk())
                .andExpect(jsonPath("$.cancellationFeePercent").value(30.0))
                .andExpect(jsonPath("$.gstRatePercent").value(0.0))
                .andExpect(jsonPath("$.freeDeliveryRadiusKm").value(1.0))
                .andExpect(jsonPath("$.restaurantLatitude").isEmpty())
                .andExpect(jsonPath("$.openingHours.SUNDAY[0].open").value("11:00"));
    }

    @Test
    void aChangeIsSavedAndAuditedOnce() throws Exception {
        var admin = adminSession();
        String body = "{\"maxQuantityPerItem\": 7, \"estimatedDeliveryMinutes\": 35}";
        for (int i = 0; i < 2; i++) { // the second, identical update must not add audit rows
            mvc.perform(json(HttpMethod.PATCH, "/api/admin/settings", body).cookie(admin))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.maxQuantityPerItem").value(7));
        }
        mvc.perform(get("/api/settings")).andExpect(jsonPath("$.maxQuantityPerItem").value(7));

        String today = LocalDate.now(ZoneId.of("Asia/Kolkata")).toString();
        mvc.perform(get("/api/admin/audit-logs").cookie(admin)
                        .param("q", "MAXquantity").param("from", today).param("to", today))
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].actorName").value("Test Admin"))
                .andExpect(jsonPath("$.items[0].oldValue").value("10"))
                .andExpect(jsonPath("$.items[0].newValue").value("7"));
        mvc.perform(get("/api/admin/audit-logs").cookie(admin).param("q", "estimatedDelivery"))
                .andExpect(jsonPath("$.items", hasSize(0)));
    }

    @Test
    void oneInvalidValueRejectsTheWholeUpdate() throws Exception {
        mvc.perform(json(HttpMethod.PATCH, "/api/admin/settings", """
                        {"restaurantName":"Changed","gstRatePercent":99,"madeUp":1}""").cookie(adminSession()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.gstRatePercent").exists())
                .andExpect(jsonPath("$.fieldErrors.madeUp").value("Unknown setting."));
        mvc.perform(json(HttpMethod.PATCH, "/api/admin/settings", """
                        {"restaurantName":"Changed","maxDeliveryRadiusKm":0.5}""").cookie(adminSession()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.maxDeliveryRadiusKm").exists());
        mvc.perform(get("/api/settings")).andExpect(jsonPath("$.restaurantName").value("Maitri Katta"));
    }

    @Test
    void policyPagesAreSeededForReviewAndEditsAreAudited() throws Exception {
        var admin = adminSession();
        mvc.perform(get("/api/policies")).andExpect(jsonPath("$[*].slug",
                is(java.util.List.of("terms", "privacy", "cancellation-refund"))));
        mvc.perform(get("/api/policies/privacy")).andExpect(jsonPath("$.needsReview").value(true));
        // V5 rewrites the seeded text, whatever its line ends
        mvc.perform(get("/api/policies/cancellation-refund"))
                .andExpect(jsonPath("$.content").value(containsString("free of charge, until we start preparing it")))
                .andExpect(jsonPath("$.content").value(not(containsString("fee"))));

        mvc.perform(json(HttpMethod.PUT, "/api/admin/policies/terms", """
                        {"title":"Terms","content":"New terms","needsReview":false}""").cookie(admin))
                .andExpect(status().isOk());
        mvc.perform(get("/api/policies/terms")).andExpect(jsonPath("$.content").value("New terms"));
        mvc.perform(get("/api/admin/audit-logs").cookie(admin).param("action", "POLICY_PAGE_UPDATED"))
                .andExpect(jsonPath("$.totalItems").value(1))
                .andExpect(jsonPath("$.items[*].entityId", everyItem(is("terms"))));
    }

    @Test
    void auditLogIsPagedAndSortable() throws Exception {
        var admin = adminSession();
        mvc.perform(get("/api/admin/audit-logs").cookie(admin).param("size", "5000").param("sort", "createdAt,asc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.size").value(100))
                .andExpect(jsonPath("$.items[0].action").value("ADMIN_CREATED"))
                .andExpect(jsonPath("$.items[0].actorName").value("System"));
        mvc.perform(get("/api/admin/audit-logs").cookie(admin).param("sort", "nope"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/admin/audit-logs").cookie(admin).param("from", "yesterday"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("BAD_REQUEST"));
    }

    @Test
    void menuIsSeededWithOpeningStockMovements() {
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM dishes WHERE image_url LIKE '/images/%'", Integer.class)).isEqualTo(33);
        assertThat(jdbc.queryForObject("SELECT COUNT(DISTINCT category_id) FROM dishes WHERE image_url LIKE '/images/%'",
                Integer.class)).isEqualTo(6);
        assertThat(jdbc.queryForObject("""
                SELECT COUNT(*) FROM dishes d JOIN stock_movements m ON m.dish_id = d.id
                WHERE d.image_url LIKE '/images/%' AND m.quantity_after = d.stock_quantity AND m.reason = 'INITIAL'""", Integer.class)).isEqualTo(33);
    }
}
