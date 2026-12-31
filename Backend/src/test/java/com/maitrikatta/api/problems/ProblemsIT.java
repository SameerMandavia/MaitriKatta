package com.maitrikatta.api.problems;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.maitrikatta.api.IntegrationTest;
import java.time.Instant;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.ResultActions;

class ProblemsIT extends IntegrationTest {

    @Autowired
    private ProblemLog problems;

    @BeforeEach
    void noneYet() {
        jdbc.update("DELETE FROM problems");
    }

    @Test
    void theSameProblemIsCountedOnceForEveryOrder() throws Exception {
        report("x is undefined", "/orders/MK-261231-AB12C").andExpect(status().isNoContent());
        report("x is undefined", "/orders/MK-261231-ZZ99Z?a=1").andExpect(status().isNoContent());
        String list = mvc.perform(get("/api/admin/problems").cookie(adminSession())).andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(1)).andExpect(jsonPath("$.items[0].times").value(2))
                .andExpect(jsonPath("$.items[0].source").value("WEBSITE"))
                .andExpect(jsonPath("$.items[0].place").value("/orders/…"))
                .andReturn().getResponse().getContentAsString();
        mvc.perform(get("/api/admin/overview").cookie(adminSession())).andExpect(jsonPath("$.problems").value(1));

        Integer id = JsonPath.read(list, "$.items[0].id");
        mvc.perform(delete("/api/admin/problems/" + id).cookie(adminSession())).andExpect(status().isNoContent());
        mvc.perform(delete("/api/admin/problems/" + id).cookie(adminSession())).andExpect(status().isNotFound());
    }

    @Test
    void personalDetailsAreLeftOut() throws Exception {
        report("cannot reach +91 91234 56780 or asha@home.example", "/checkout");
        String stored = jdbc.queryForObject("SELECT CONCAT(summary, details) FROM problems", String.class);
        assertThat(stored).contains("[number]", "[email]").doesNotContain("56780", "home.example")
                .contains("run@https://shop.test/assets/index.js:1:20");

        problems.server(new IllegalStateException("Asha, 9123456780", new RuntimeException("secret")), "GET", "/api/orders/MK-1");
        String server = jdbc.queryForObject("SELECT CONCAT(summary, place, details) FROM problems WHERE source = 'SERVER'", String.class);
        assertThat(server).contains("IllegalStateException, caused by RuntimeException", "GET /api/orders/…")
                .doesNotContain("Asha").doesNotContain("secret");
    }

    @Test
    void oldProblemsGoAndStrangersCannotFillTheList() throws Exception {
        report("old", "/menu");
        frozenTime = Instant.now().plusSeconds(31L * 24 * 3600);
        for (int i = 0; i < 205; i++) {
            problems.website(new ProblemReport("made up " + "x".repeat(i), "/menu", null, null));
        }
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM problems", Integer.class)).isEqualTo(200);
        // What is new still gets in, and what happens again and again stays
        for (int i = 0; i < 2; i++) {
            problems.website(new ProblemReport("real", "/checkout", null, null));
        }
        for (int i = 0; i < 205; i++) {
            problems.website(new ProblemReport("more " + "y".repeat(i), "/menu", null, null));
        }
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM problems", Integer.class)).isEqualTo(200);
        assertThat(jdbc.queryForObject("SELECT times FROM problems WHERE summary = 'real'", Integer.class)).isEqualTo(2);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM problems WHERE summary = 'old'", Integer.class)).isZero();
    }

    @Test
    void onlyAdminsReadThem() throws Exception {
        mvc.perform(get("/api/admin/problems")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/problems").cookie(customerSession())).andExpect(status().isForbidden());
        report("", "/menu").andExpect(status().isBadRequest());
    }

    private ResultActions report(String message, String path) throws Exception {
        return mvc.perform(fromNewClient(json(HttpMethod.POST, "/api/problems", """
                {"message":"%s","path":"%s","stack":"run@https://shop.test/assets/index.js:1:20","browser":"Test"}"""
                .formatted(message, path))));
    }
}
