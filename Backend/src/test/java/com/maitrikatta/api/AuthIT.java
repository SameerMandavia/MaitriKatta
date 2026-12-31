package com.maitrikatta.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.servlet.http.Cookie;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;

class AuthIT extends IntegrationTest {

    @Test
    void registeringStartsASecureSessionAndStoresABcryptHash() throws Exception {
        String phone = randomPhone();
        Cookie session = register(phone)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.phone").value("+91" + phone))
                .andExpect(jsonPath("$.role").value("CUSTOMER"))
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andExpect(cookie().httpOnly("mk_session", true))
                .andExpect(cookie().secure("mk_session", true))
                .andExpect(header().string("Set-Cookie", containsString("SameSite=Lax")))
                .andReturn().getResponse().getCookie("mk_session");

        mvc.perform(get("/api/auth/me").cookie(session))
                .andExpect(status().isOk()).andExpect(jsonPath("$.name").value("Asha"));
        assertThat(jdbc.queryForObject("SELECT password_hash FROM users WHERE phone = ?", String.class, "+91" + phone))
                .startsWith("$2a$12$");
        assertThat(jdbc.queryForObject("SELECT consent_at IS NOT NULL FROM users WHERE phone = ?", Boolean.class,
                "+91" + phone)).isTrue();
    }

    @Test
    void invalidSignUpListsEveryBadField() throws Exception {
        mvc.perform(fromNewClient(json(HttpMethod.POST, "/api/auth/register",
                        "{\"name\":\" \",\"phone\":\"\",\"password\":\"short\",\"consent\":false}")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.fieldErrors.name").exists())
                .andExpect(jsonPath("$.fieldErrors.phone").exists())
                .andExpect(jsonPath("$.fieldErrors.password").exists())
                .andExpect(jsonPath("$.fieldErrors.consent").exists());
    }

    @Test
    void passwordsBeyondTheBcryptLimitAreRejectedNotTruncated() throws Exception {
        mvc.perform(fromNewClient(json(HttpMethod.POST, "/api/auth/register", """
                        {"name":"Asha","phone":"%s","password":"%s","consent":true}"""
                        .formatted(randomPhone(), "अ".repeat(30)))))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.password").exists());
        login(randomPhone(), "अ".repeat(60)).andExpect(status().isUnauthorized());
    }

    @Test
    void simultaneousSignUpsCreateOneAccount() throws Exception {
        String phone = randomPhone();
        Callable<Integer> signUp = () -> register(phone).andReturn().getResponse().getStatus();
        var pool = Executors.newFixedThreadPool(4);
        try {
            List<Integer> statuses = pool.invokeAll(List.of(signUp, signUp, signUp, signUp)).stream()
                    .map(f -> {
                        try {
                            return f.get();
                        } catch (Exception e) {
                            throw new IllegalStateException(e);
                        }
                    }).sorted().toList();
            assertThat(statuses).containsExactly(201, 409, 409, 409);
        } finally {
            pool.shutdown();
        }
    }

    @Test
    void customersLogInWithAnyPhoneFormatAndAdminsWithEmail() throws Exception {
        String phone = randomPhone();
        register(phone);
        login("+91 " + phone, PASSWORD).andExpect(status().isOk());
        login("ADMIN@test.example", ADMIN_PASSWORD)
                .andExpect(status().isOk()).andExpect(jsonPath("$.role").value("ADMIN"));
    }

    @Test
    void wrongPasswordAndUnknownAccountLookTheSame() throws Exception {
        String phone = randomPhone();
        register(phone);
        login(phone, "wrong-password").andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("BAD_CREDENTIALS"));
        login(randomPhone(), "wrong-password").andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("BAD_CREDENTIALS"));
    }

    @Test
    void disablingAnAccountEndsItsSessionsImmediately() throws Exception {
        String phone = randomPhone();
        Cookie session = register(phone).andReturn().getResponse().getCookie("mk_session");
        jdbc.update("UPDATE users SET enabled = FALSE WHERE phone = ?", "+91" + phone);

        mvc.perform(get("/api/auth/me").cookie(session)).andExpect(status().isUnauthorized());
        login(phone, PASSWORD).andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCOUNT_DISABLED"));
    }

    @Test
    void raisingTheTokenVersionRevokesOldTokens() throws Exception {
        String phone = randomPhone();
        Cookie session = register(phone).andReturn().getResponse().getCookie("mk_session");
        jdbc.update("UPDATE users SET token_version = token_version + 1 WHERE phone = ?", "+91" + phone);
        mvc.perform(get("/api/auth/me").cookie(session)).andExpect(status().isUnauthorized());
    }

    @Test
    void logoutClearsTheCookie() throws Exception {
        mvc.perform(post("/api/auth/logout")).andExpect(status().isNoContent())
                .andExpect(cookie().maxAge("mk_session", 0));
    }

    @Test
    void repeatedLoginsAgainstOneAccountAreLimited() throws Exception {
        String phone = randomPhone();
        for (int i = 0; i < 10; i++) {
            login(phone, "wrong-password").andExpect(status().isUnauthorized());
        }
        login("0" + phone, "wrong-password").andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"))
                .andExpect(jsonPath("$.code").value("RATE_LIMITED"));
    }
}
