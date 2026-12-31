package com.maitrikatta.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.lessThanOrEqualTo;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.ResultActions;

class MenuIT extends IntegrationTest {

    private Cookie admin;

    @BeforeEach
    void logIn() throws Exception {
        admin = adminSession();
    }

    @Test
    void guestsBrowseTheMenuInCategoryOrder() throws Exception {
        mvc.perform(get("/api/categories")).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].slug").value("starters"));
        mvc.perform(get("/api/dishes")).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].name").value("Paneer Tikka"))
                .andExpect(jsonPath("$.items[0].inStock").value(true))
                .andExpect(jsonPath("$.items[0].stockQuantity").doesNotExist());
    }

    @Test
    void searchAndFiltersCombine() throws Exception {
        mvc.perform(get("/api/dishes").param("q", "BIRYANI").param("veg", "false").param("sort", "pricePaise,desc")
                        .param("category", "rice-and-biryani"))
                .andExpect(jsonPath("$.items[*].name", contains("Mutton Biryani", "Chicken Biryani")));
        mvc.perform(get("/api/dishes").param("minPricePaise", "10000").param("maxPricePaise", "20000"))
                .andExpect(jsonPath("$.items[*].pricePaise", everyItem(greaterThanOrEqualTo(10000))))
                .andExpect(jsonPath("$.items[*].pricePaise", everyItem(lessThanOrEqualTo(20000))));
        mvc.perform(get("/api/dishes").param("q", "%")).andExpect(jsonPath("$.items", hasSize(0)));
        mvc.perform(get("/api/dishes").param("popular", "true").param("size", "3"))
                .andExpect(jsonPath("$.items", hasSize(3)))
                .andExpect(jsonPath("$.items[*].popular", everyItem(is(true))));
    }

    @Test
    void customersCannotSortByHiddenFields() throws Exception {
        mvc.perform(get("/api/dishes").param("sort", "stockQuantity")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/admin/dishes").param("sort", "stockQuantity").cookie(admin)).andExpect(status().isOk());
    }

    @Test
    void onlyAdminsCanChangeTheMenu() throws Exception {
        Cookie customer = customerSession();
        mvc.perform(json(HttpMethod.POST, "/api/admin/dishes", dish(1, "X", 100, ""))).andExpect(status().isUnauthorized());
        mvc.perform(json(HttpMethod.POST, "/api/admin/dishes", dish(1, "X", 100, "")).cookie(customer))
                .andExpect(status().isForbidden());
        mvc.perform(delete("/api/admin/categories/1").cookie(customer)).andExpect(status().isForbidden());
    }

    @Test
    void dishLifecycleIsPublicOnlyWhileActiveAndIsAudited() throws Exception {
        long category = createCategory("Lifecycle");
        String name = "Dish " + UUID.randomUUID();
        long id = createDish(category, name, 10000, ",\"initialStock\":4");
        mvc.perform(get("/api/dishes/" + id)).andExpect(status().isOk())
                .andExpect(jsonPath("$.category.slug", startsWith("lifecycle")));

        mvc.perform(json(HttpMethod.PUT, "/api/admin/dishes/" + id, dish(category, name, 12050, "")).cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pricePaise").value(12050))
                .andExpect(jsonPath("$.stockQuantity").value(4));
        mvc.perform(get("/api/admin/audit-logs").cookie(admin).param("q", name).param("action", "DISH_PRICE_CHANGED"))
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].oldValue").value(name + ": ₹100.00"))
                .andExpect(jsonPath("$.items[0].newValue").value(name + ": ₹120.50"));

        mvc.perform(json(HttpMethod.PATCH, "/api/admin/dishes/" + id + "/active", "{\"active\":false}").cookie(admin))
                .andExpect(status().isOk());
        mvc.perform(get("/api/dishes/" + id)).andExpect(status().isNotFound());
        mvc.perform(get("/api/admin/dishes/" + id).cookie(admin)).andExpect(status().isOk());

        mvc.perform(delete("/api/admin/categories/" + category).cookie(admin)).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CATEGORY_NOT_EMPTY"));
        mvc.perform(delete("/api/admin/dishes/" + id).cookie(admin)).andExpect(status().isNoContent());
        mvc.perform(get("/api/admin/dishes/" + id).cookie(admin)).andExpect(status().isNotFound());
        mvc.perform(delete("/api/admin/categories/" + category).cookie(admin)).andExpect(status().isNoContent());
        // The row and its stock history survive
        mvc.perform(get("/api/admin/stock-movements").param("dishId", "" + id).cookie(admin))
                .andExpect(jsonPath("$.items[0].dishName").value(name));
    }

    @Test
    void hidingACategoryHidesItsDishes() throws Exception {
        long category = createCategory("Hidden");
        long id = createDish(category, "Hidden dish", 5000, "");
        mvc.perform(json(HttpMethod.PUT, "/api/admin/categories/" + category,
                        category("Hidden " + UUID.randomUUID(), false)).cookie(admin)).andExpect(status().isOk());
        mvc.perform(get("/api/dishes/" + id)).andExpect(status().isNotFound());
        mvc.perform(get("/api/dishes").param("q", "Hidden dish")).andExpect(jsonPath("$.items", hasSize(0)));
    }

    @Test
    void invalidInputIsReportedPerField() throws Exception {
        mvc.perform(json(HttpMethod.POST, "/api/admin/dishes", "{\"name\":\"\",\"pricePaise\":0}").cookie(admin))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.name").exists())
                .andExpect(jsonPath("$.fieldErrors.pricePaise").exists())
                .andExpect(jsonPath("$.fieldErrors.veg").exists());
        mvc.perform(json(HttpMethod.POST, "/api/admin/dishes", dish(999999, "X", 100, "")).cookie(admin))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.categoryId").exists());
        mvc.perform(json(HttpMethod.POST, "/api/admin/categories", category("STARTERS", true)).cookie(admin))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.name").exists());
        mvc.perform(json(HttpMethod.PUT, "/api/admin/dishes/1", dish(1, "X", 100, ",\"initialStock\":9")).cookie(admin))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.initialStock").exists());
    }

    @Test
    void uploadedImagesAreServedAndReplaced() throws Exception {
        long id = createDish(createCategory("Images"), "Photo dish", 5000, "");
        String first = upload(id, "\u0089PNG\r\n\u001A\nfirst").andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String firstUrl = JsonPath.read(first, "$.imageUrl");
        assertThat(firstUrl).matches("http://api\\.test/uploads/[0-9a-f-]{36}\\.png");
        String firstPath = firstUrl.substring("http://api.test".length());
        mvc.perform(get(firstPath)).andExpect(status().isOk())
                .andExpect(content().contentType("image/png"))
                .andExpect(header().string("Cache-Control", containsString("immutable")))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"));

        String second = upload(id, "RIFF1234WEBPsecond").andReturn().getResponse().getContentAsString();
        String secondPath = JsonPath.<String>read(second, "$.imageUrl").substring("http://api.test".length());
        mvc.perform(get(secondPath)).andExpect(status().isOk()).andExpect(content().contentType("image/webp"));
        mvc.perform(get(firstPath)).andExpect(status().isNotFound());

        mvc.perform(delete("/api/admin/dishes/" + id).cookie(admin)).andExpect(status().isNoContent());
        mvc.perform(get(secondPath)).andExpect(status().isNotFound());
    }

    @Test
    void filesThatOnlyClaimToBeImagesAreRejected() throws Exception {
        long id = createDish(createCategory("Fakes"), "Fake photo", 5000, "");
        upload(id, "<html><script>alert(1)</script></html>").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.file").exists());
        upload(id, "\u0089PNG\r\n\u001A\n" + "x".repeat(2 * 1024 * 1024)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.file").value("Images can be at most 2 MB."));
    }

    private ResultActions upload(long dishId, String bytes) throws Exception {
        return mvc.perform(multipart("/api/admin/dishes/" + dishId + "/image").file(new MockMultipartFile(
                "file", "photo.png", "image/png", bytes.getBytes(StandardCharsets.ISO_8859_1))).cookie(admin));
    }

    private long createCategory(String prefix) throws Exception {
        return id(mvc.perform(json(HttpMethod.POST, "/api/admin/categories",
                category(prefix + " " + UUID.randomUUID(), true)).cookie(admin)));
    }

    private long createDish(long category, String name, long pricePaise, String extra) throws Exception {
        return id(mvc.perform(json(HttpMethod.POST, "/api/admin/dishes", dish(category, name, pricePaise, extra))
                .cookie(admin)));
    }

    private static long id(ResultActions created) throws Exception {
        return JsonPath.<Number>read(created.andExpect(status().isCreated()).andReturn().getResponse()
                .getContentAsString(), "$.id").longValue();
    }

    private static String category(String name, boolean active) {
        return "{\"name\":\"%s\",\"displayOrder\":99,\"active\":%s}".formatted(name, active);
    }

    static String dish(long category, String name, long pricePaise, String extra) {
        return """
                {"categoryId":%d,"name":"%s","description":"Test","pricePaise":%d,"veg":true,"lowStockThreshold":2,
                 "popular":false,"active":true%s}""".formatted(category, name, pricePaise, extra);
    }
}
