package com.maitrikatta.api;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.ResultActions;

class PromoCodeIT extends IntegrationTest {

    private static final String URL = "/api/admin/promo-codes";

    private Cookie admin;
    private String code;

    @BeforeEach
    void setUp() throws Exception {
        admin = adminSession();
        code = "P" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    }

    @Test
    void codesAreCreatedEditedDisabledAndAudited() throws Exception {
        String created = send(HttpMethod.POST, URL, promo(code.toLowerCase(), "PERCENT", "12.5", "null", "null"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.code").value(code))
                .andReturn().getResponse().getContentAsString();
        String url = URL + "/" + JsonPath.read(created, "$.id");

        send(HttpMethod.PUT, url, promo(code, "FLAT", "null", "5000", "10")).andExpect(status().isOk())
                .andExpect(jsonPath("$.percentOff").isEmpty()).andExpect(jsonPath("$.flatOffPaise").value(5000));
        send(HttpMethod.PATCH, url + "/active", "{\"active\":false}").andExpect(jsonPath("$.active").value(false));

        mvc.perform(get(URL).param("q", code).param("active", "false").cookie(admin))
                .andExpect(jsonPath("$.items", hasSize(1)));
        mvc.perform(get(URL).param("q", code).param("active", "true").cookie(admin))
                .andExpect(jsonPath("$.items", hasSize(0)));
        mvc.perform(get("/api/admin/audit-logs").param("q", code).cookie(admin))
                .andExpect(jsonPath("$.items", hasSize(3)));
    }

    @Test
    void impossibleCodesAreRejected() throws Exception {
        String url = URL + "/" + JsonPath.read(send(HttpMethod.POST, URL, promo(code, "FLAT", "null", "5000", "10"))
                .andReturn().getResponse().getContentAsString(), "$.id");
        jdbc.update("UPDATE promo_codes SET used_count = 5 WHERE code = ?", code);

        rejected(send(HttpMethod.POST, URL, promo(code, "FLAT", "null", "5000", "null")), "code");
        rejected(send(HttpMethod.PUT, url, promo(code + "X", "FLAT", "null", "5000", "null")), "code");
        rejected(send(HttpMethod.PUT, url, promo(code, "FLAT", "null", "5000", "4")), "usageLimit");
        rejected(send(HttpMethod.POST, URL, promo(code + "A", "PERCENT", "101", "null", "null")), "percentOff");
        rejected(send(HttpMethod.POST, URL, promo(code + "A", "PERCENT", "10", "5000", "null")), "percentOff");
        rejected(send(HttpMethod.POST, URL, promo(code + "A", "FLAT", "null", "null", "null")), "flatOffPaise");
        rejected(send(HttpMethod.POST, URL, promo("no spaces", "FLAT", "null", "5000", "null")), "code");
    }

    @Test
    void customersCannotManageCodes() throws Exception {
        mvc.perform(get(URL).cookie(customerSession())).andExpect(status().isForbidden());
    }

    private static void rejected(ResultActions result, String field) throws Exception {
        result.andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors." + field).exists());
    }

    private ResultActions send(HttpMethod method, String url, String body) throws Exception {
        return mvc.perform(json(method, url, body).cookie(admin));
    }

    private static String promo(String code, String type, String percent, String flat, String limit) {
        return """
                {"code":"%s","discountType":"%s","percentOff":%s,"flatOffPaise":%s,"minOrderPaise":0,
                 "usageLimit":%s,"active":true}""".formatted(code, type, percent, flat, limit);
    }
}
