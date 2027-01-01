package com.maitrikatta.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.stream.Collectors;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.ResultActions;

/** What staff change on the website itself: words, photos, the parts of the homepage and its dishes. */
class WebsiteIT extends IntegrationTest {

    private static final List<String> PARTS = List.of("facts", "categories", "popular", "offers", "story",
            "testimonials", "visit");

    @AfterEach
    void backToTheDefaults() {
        jdbc.update("DELETE FROM site_settings");
    }

    @Test
    void wordsHaveDefaultsAndCanBeChanged() throws Exception {
        mvc.perform(get("/api/settings")).andExpect(jsonPath("$.marathiName").value("मैत्री कट्टा"))
                .andExpect(jsonPath("$.storyText").value(containsString("Nobody plans it. Someone")))
                .andExpect(jsonPath("$.storyImageUrl").isEmpty()).andExpect(jsonPath("$.whatsappNumber").isEmpty())
                .andExpect(jsonPath("$.homeSections[*].id", contains(PARTS.toArray())));
        change("{\"tagline\":\"Ghar ka khana\",\"marathiName\":\"\",\"whatsappNumber\":\"98765 43210\"}")
                .andExpect(status().isOk()).andExpect(jsonPath("$.tagline").value("Ghar ka khana"))
                .andExpect(jsonPath("$.marathiName").value(""))
                .andExpect(jsonPath("$.whatsappNumber").value("+919876543210"));
        change("{\"tagline\":\" \",\"storyImageUrl\":\"https://evil.example/x.jpg\"}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.tagline").exists())
                .andExpect(jsonPath("$.fieldErrors.storyImageUrl").exists());
    }

    @Test
    void thePartsOfTheHomepageMoveAndHide() throws Exception {
        change(parts(List.of("facts", "story", "offers", "popular", "categories", "visit", "testimonials")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.homeSections[1].id").value("story"))
                .andExpect(jsonPath("$.homeSections[2].shown").value(false));
        List<String> refused = List.of(parts(PARTS.subList(0, 6)), parts(List.of("story", "facts", "categories",
                        "popular", "offers", "testimonials", "visit")),
                parts(List.of("facts", "facts", "categories", "popular", "offers", "story", "visit")),
                parts(List.of("facts", "made-up", "categories", "popular", "offers", "story", "visit")));
        for (String body : refused) {
            change(body).andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.homeSections").exists());
        }
    }

    @Test
    void festivalLooksHaveTheirDaysAndGreeting() throws Exception {
        mvc.perform(get("/api/settings")).andExpect(jsonPath("$.festivalLooks").isEmpty());
        change(looks(look("holi", true, "2027-03-20", "2027-03-23", " Happy Holi! "), look("republic", false, "", "", "")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.festivalLooks[0].look").value("holi"))
                .andExpect(jsonPath("$.festivalLooks[0].to").value("2027-03-23"))
                .andExpect(jsonPath("$.festivalLooks[0].greeting").value("Happy Holi!"))
                .andExpect(jsonPath("$.festivalLooks[1].on").value(false));
        List<String> refused = List.of(look("holi", true, "", "2027-03-23", ""), look("holi", true, "2027-03-23", "2027-03-22", ""),
                look("holi", false, "2027-02-30", "", ""), look("../x", false, "", "", ""),
                look("holi", false, "", "", "a".repeat(71)), look("holi", false, "", "", "") + "," + look("holi", false, "", "", ""), "1");
        for (String entry : refused) {
            change(looks(entry)).andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.festivalLooks").exists());
        }
        change("{\"festivalLooks\":[]}").andExpect(status().isOk());
        restore(lastChange("festivalLooks")).andExpect(status().isOk()).andExpect(jsonPath("$.festivalLooks[0].look").value("holi"));
    }

    private static String looks(String... entries) {
        return "{\"festivalLooks\":[" + String.join(",", entries) + "]}";
    }

    private static String look(String id, boolean on, String from, String to, String greeting) {
        return "{\"look\":\"%s\",\"on\":%s,\"from\":\"%s\",\"to\":\"%s\",\"greeting\":\"%s\"}"
                .formatted(id, on, from, to, greeting);
    }

    @Test
    void photosAreUploadedReplacedAndRemoved() throws Exception {
        String first = url(upload("storyImageUrl", "\u0089PNG\r\n\u001A\nfirst").andExpect(status().isOk()), "storyImageUrl");
        mvc.perform(get(first)).andExpect(status().isOk());
        String second = url(upload("storyImageUrl", "\u0089PNG\r\n\u001A\nsecond"), "storyImageUrl");
        mvc.perform(get(second)).andExpect(status().isOk());
        mvc.perform(delete("/api/admin/settings/storyImageUrl/image").cookie(adminSession()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.storyImageUrl").isEmpty());
        mvc.perform(get(first)).andExpect(status().isOk()); // kept, so that it can be brought back
        upload("storyImageUrl", "<html>").andExpect(status().isBadRequest());
        upload("restaurantName", "\u0089PNG\r\n\u001A\nx").andExpect(status().isNotFound());
        upload("madeUp", "\u0089PNG\r\n\u001A\nx").andExpect(status().isNotFound());
        mvc.perform(multipart("/api/admin/settings/storyImageUrl/image").file(file("x")).cookie(customerSession()))
                .andExpect(status().isForbidden());
    }

    @Test
    void anOldValueCanBeBroughtBack() throws Exception {
        change("{\"tagline\":\"First words\"}").andExpect(status().isOk());
        change("{\"tagline\":\"Second words\"}").andExpect(status().isOk());
        restore(lastChange("tagline")).andExpect(status().isOk()).andExpect(jsonPath("$.tagline").value("First words"));
        // This is a change as well, so it can be taken back too
        restore(lastChange("tagline")).andExpect(status().isOk()).andExpect(jsonPath("$.tagline").value("Second words"));

        String photo = url(upload("storyImageUrl", "\u0089PNG\r\n\u001A\nold"), "storyImageUrl");
        mvc.perform(delete("/api/admin/settings/storyImageUrl/image").cookie(adminSession())).andExpect(status().isOk());
        restore(lastChange("storyImageUrl")).andExpect(status().isOk()).andExpect(jsonPath("$.storyImageUrl").value("http://api.test" + photo));
        jdbc.update("UPDATE audit_logs SET old_value = '/uploads/gone.png' WHERE id = ?", lastChange("storyImageUrl"));
        restore(lastChange("storyImageUrl")).andExpect(status().isConflict());

        change("{\"restaurantLatitude\":20,\"restaurantLongitude\":75}").andExpect(status().isOk());
        change("{\"restaurantLatitude\":21,\"restaurantLongitude\":76}").andExpect(status().isOk());
        restore(lastChange("restaurantLatitude")).andExpect(status().isOk())
                .andExpect(jsonPath("$.restaurantLatitude").value(20.0)).andExpect(jsonPath("$.restaurantLongitude").value(75.0));
        change("{\"restaurantLatitude\":22,\"restaurantLongitude\":77}").andExpect(status().isOk());
        restore(lastChange("restaurantLongitude")).andExpect(status().isOk())
                .andExpect(jsonPath("$.restaurantLatitude").value(20.0)).andExpect(jsonPath("$.restaurantLongitude").value(75.0));
        change("{\"restaurantLatitude\":null,\"restaurantLongitude\":null}").andExpect(status().isOk());

        change("{\"freeDeliveryRadiusKm\":2,\"maxDeliveryRadiusKm\":9}").andExpect(status().isOk());
        change("{\"freeDeliveryRadiusKm\":8}").andExpect(status().isOk());
        restore(lastChange("maxDeliveryRadiusKm")).andExpect(status().isConflict()); // 5 km is less than what is free now
        change("{\"freeDeliveryRadiusKm\":1,\"maxDeliveryRadiusKm\":5}").andExpect(status().isOk());
        restore(0L).andExpect(status().isNotFound());
    }

    private Long lastChange(String key) {
        return jdbc.queryForObject("SELECT MAX(id) FROM audit_logs WHERE action = 'SETTING_UPDATED' AND entity_id = ?", Long.class, key);
    }

    private ResultActions restore(Long id) throws Exception {
        return mvc.perform(post("/api/admin/settings/history/" + id + "/restore").cookie(adminSession()));
    }

    @Test
    void theSharePictureKeepsItsAddress() throws Exception {
        mvc.perform(get("/api/restaurant/share-picture")).andExpect(status().isFound())
                .andExpect(header().string("Location", FRONTEND + "/images/share.jpg"));
        upload("shareImageUrl", "\u0089PNG\r\n\u001A\nshared").andExpect(status().isOk());
        mvc.perform(get("/api/restaurant/share-picture")).andExpect(status().isOk())
                .andExpect(content().contentType("image/png"))
                .andExpect(content().bytes(bytes("\u0089PNG\r\n\u001A\nshared")));
    }

    @Test
    void topDishesComeInTheOrderOfTheStaff() throws Exception {
        List<Long> before = top();
        List<Long> chosen = List.of(before.get(2), before.get(0), other(before));
        try {
            setTop(chosen).andExpect(status().isNoContent());
            assertThat(top()).isEqualTo(chosen);
            setTop(chosen).andExpect(status().isNoContent()); // nothing changes, so nothing is logged
            assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM audit_logs WHERE action = 'TOP_DISHES_CHANGED'",
                    Integer.class)).isEqualTo(1);
            setTop(List.of(999_999_999L)).andExpect(status().isNotFound());
            assertThat(top()).isEqualTo(chosen);
            mvc.perform(get("/api/admin/dishes?popular=true&sort=popularPosition").cookie(adminSession()))
                    .andExpect(jsonPath("$.items[*].id", contains(chosen.stream().map(Long::intValue).toArray())));
            mvc.perform(get("/api/dishes?sort=popularPosition")).andExpect(status().isBadRequest());
        } finally {
            setTop(before);
        }
    }

    private Long other(List<Long> ids) {
        return jdbc.queryForList("SELECT id FROM dishes WHERE deleted_at IS NULL AND active ORDER BY id", Long.class)
                .stream().filter(id -> !ids.contains(id)).findFirst().orElseThrow();
    }

    private List<Long> top() throws Exception {
        List<Number> ids = JsonPath.read(mvc.perform(get("/api/dishes?popular=true&size=20")).andReturn().getResponse()
                .getContentAsString(), "$.items[*].id");
        return ids.stream().map(Number::longValue).toList();
    }

    private ResultActions setTop(List<Long> ids) throws Exception {
        return mvc.perform(json(HttpMethod.PUT, "/api/admin/dishes/popular", "{\"ids\":" + ids + "}")
                .cookie(adminSession()));
    }

    private ResultActions change(String body) throws Exception {
        return mvc.perform(json(HttpMethod.PATCH, "/api/admin/settings", body).cookie(adminSession()));
    }

    /** Offers are hidden. */
    private static String parts(List<String> ids) {
        return ids.stream().map(id -> "{\"id\":\"%s\",\"shown\":%s}".formatted(id, !id.equals("offers")))
                .collect(Collectors.joining(",", "{\"homeSections\":[", "]}"));
    }

    private ResultActions upload(String key, String content) throws Exception {
        return mvc.perform(multipart("/api/admin/settings/" + key + "/image").file(file(content)).cookie(adminSession()));
    }

    private static MockMultipartFile file(String content) {
        return new MockMultipartFile("file", "photo.png", "image/png", bytes(content));
    }

    private static byte[] bytes(String content) {
        return content.getBytes(StandardCharsets.ISO_8859_1);
    }

    private static String url(ResultActions saved, String key) throws Exception {
        String url = JsonPath.read(saved.andReturn().getResponse().getContentAsString(), "$." + key);
        return url.substring("http://api.test".length());
    }
}
