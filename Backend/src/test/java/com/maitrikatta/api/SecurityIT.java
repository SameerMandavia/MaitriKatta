package com.maitrikatta.api;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.util.Date;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;

class SecurityIT extends IntegrationTest {

    @Test
    void adminEndpointsNeedTheAdminRole() throws Exception {
        mvc.perform(get("/api/admin/audit-logs")).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
        mvc.perform(get("/api/admin/audit-logs").cookie(customerSession())).andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));
        mvc.perform(json(HttpMethod.PATCH, "/api/admin/settings", "{}").cookie(customerSession()))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/audit-logs").cookie(adminSession())).andExpect(status().isOk());
    }

    @Test
    void forgedAndExpiredTokensAreIgnored() throws Exception {
        Long adminId = jdbc.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, ADMIN_EMAIL);
        Instant later = Instant.now().plusSeconds(600);

        mvc.perform(get("/api/admin/audit-logs").cookie(token(adminId, JWT_SECRET, later)))
                .andExpect(status().isOk()); // proves the two cases below fail for the right reason
        mvc.perform(get("/api/admin/audit-logs").cookie(token(adminId, "x".repeat(40), later)))
                .andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/audit-logs").cookie(token(adminId, JWT_SECRET, Instant.now().minusSeconds(600))))
                .andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/audit-logs").cookie(new Cookie("mk_session", "not-a-token")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void requestsFromOtherSitesAreRejected() throws Exception {
        mvc.perform(post("/api/auth/logout").header("Origin", "https://evil.example"))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/auth/logout").header("Origin", FRONTEND))
                .andExpect(status().isNoContent())
                .andExpect(header().string("Access-Control-Allow-Origin", FRONTEND))
                .andExpect(header().string("Access-Control-Allow-Credentials", "true"));
        mvc.perform(options("/api/admin/settings").header("Origin", FRONTEND)
                        .header("Access-Control-Request-Method", "PATCH")
                        .header("Access-Control-Request-Headers", "content-type"))
                .andExpect(status().isOk());
    }

    @Test
    void responsesCarrySecurityHeaders() throws Exception {
        mvc.perform(get("/api/settings"))
                .andExpect(header().string("Content-Security-Policy", containsString("default-src 'none'")))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("Referrer-Policy", "strict-origin-when-cross-origin"));
    }

    @Test
    void errorsShareOneJsonShape() throws Exception {
        mvc.perform(fromNewClient(json(HttpMethod.POST, "/api/auth/login", "{broken")))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("BAD_REQUEST"));
        mvc.perform(get("/api/policies/nope"))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.path").value("/api/policies/nope"));
        mvc.perform(get("/api/admin/nope").cookie(adminSession()))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOT_FOUND"));
    }

    private static Cookie token(Long userId, String secret, Instant expires) throws Exception {
        SignedJWT jwt = new SignedJWT(new JWSHeader(JWSAlgorithm.HS256), new JWTClaimsSet.Builder()
                .subject(userId.toString()).claim("ver", 0)
                .issueTime(Date.from(expires.minusSeconds(60))).expirationTime(Date.from(expires)).build());
        jwt.sign(new MACSigner(secret));
        return new Cookie("mk_session", jwt.serialize());
    }
}
