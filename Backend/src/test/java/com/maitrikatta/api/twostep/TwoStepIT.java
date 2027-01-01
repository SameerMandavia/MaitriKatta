package com.maitrikatta.api.twostep;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.maitrikatta.api.IntegrationTest;
import jakarta.servlet.http.Cookie;
import java.io.ByteArrayOutputStream;
import java.time.Instant;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.ResultActions;

class TwoStepIT extends IntegrationTest {

    private static final String OWN = "staff-test-password";

    private String email;
    private int id;
    private Cookie session;
    private Instant now;

    @BeforeEach
    void somebodyNew() throws Exception {
        email = "staff-" + UUID.randomUUID() + "@test.example";
        id = JsonPath.read(send(adminSession(), "", """
                {"name":"Ravi","email":"%s","role":"ADMIN","password":"%s","yourPassword":"%s"}""".formatted(email, OWN, ADMIN_PASSWORD))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.twoStep").value(false))
                .andReturn().getResponse().getContentAsString(), "$.id");
        session = enter(null).andExpect(status().isOk()).andReturn().getResponse().getCookie("mk_session");
        now = Instant.now();
        frozenTime = now;
    }

    @Test
    void afterSetupThePasswordAloneIsNotEnough() throws Exception {
        byte[] secret = prepare();
        enter(null).andExpect(status().isOk()); // nothing changes until the first code
        send(session, "/me/two-step/confirm", "{\"code\":\"000000x\"}").andExpect(status().isUnauthorized());
        Cookie fresh = confirm(secret).andReturn().getResponse().getCookie("mk_session");

        mvc.perform(get("/api/auth/me").cookie(session)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/me").cookie(fresh)).andExpect(status().isOk());
        enter(null).andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("CODE_NEEDED"));
        enter("123").andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("WRONG_CODE"));
        enter(code(secret, 0)).andExpect(jsonPath("$.code").value("WRONG_CODE")); // used while setting up
        enter(code(secret, 1)).andExpect(status().isOk()).andExpect(cookie().exists("mk_session"));
        enter(code(secret, 1)).andExpect(status().isUnauthorized());
        login(email, "wrong").andExpect(jsonPath("$.code").value("BAD_CREDENTIALS"));

        byte[] stored = jdbc.queryForObject("SELECT secret FROM two_step WHERE user_id = ?", byte[].class, id);
        assertThat(HexFormat.of().formatHex(stored)).doesNotContain(HexFormat.of().formatHex(secret));
        assertThat(stored).hasSizeGreaterThan(secret.length);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM audit_logs WHERE action = 'ADMIN_TWO_STEP_ON' "
                + "AND entity_id = ?", Integer.class, String.valueOf(id))).isEqualTo(1);
    }

    @Test
    void aRecoveryCodeWorksOnce() throws Exception {
        List<String> codes = JsonPath.read(confirm(prepare()).andReturn().getResponse().getContentAsString(),
                "$.recoveryCodes");
        assertThat(codes).hasSize(8).doesNotHaveDuplicates();
        enter(codes.get(0).toLowerCase().replace("-", " ")).andExpect(status().isOk());
        enter(codes.get(0)).andExpect(status().isUnauthorized());
        enter(codes.get(1)).andExpect(status().isOk());
        assertThat(jdbc.queryForList("SELECT code_hash FROM recovery_codes WHERE user_id = ?", String.class, id))
                .hasSize(6).doesNotContainAnyElementsOf(codes);
    }

    @Test
    void anotherAdminCanSwitchItOffWithTheirOwnPassword() throws Exception {
        confirm(prepare());
        send(adminSession(), "/" + id + "/two-step/off", "{\"yourPassword\":\"wrong\"}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.yourPassword").exists());
        enter(null).andExpect(status().isUnauthorized());
        send(adminSession(), "/" + id + "/two-step/off", "{\"yourPassword\":\"%s\"}".formatted(ADMIN_PASSWORD))
                .andExpect(status().isNoContent());
        enter(null).andExpect(status().isOk());
    }

    @Test
    void settingUpNeedsThePasswordAndAnAdmin() throws Exception {
        send(session, "/me/two-step", "{\"yourPassword\":\"wrong\"}").andExpect(status().isBadRequest());
        send(customerSession(), "/me/two-step", "{\"yourPassword\":\"" + PASSWORD + "\"}").andExpect(status().isForbidden());
        confirm(prepare());
        Cookie fresh = adminSession();
        send(fresh, "/me/two-step/confirm", "{\"code\":\"123456\"}").andExpect(status().isUnauthorized());
    }

    @Test
    void guessingCodesIsLimited() throws Exception {
        byte[] secret = prepare();
        confirm(secret); // the first of 10 attempts
        for (int i = 0; i < 9; i++) {
            enter("12345" + i).andExpect(status().isUnauthorized());
        }
        enter(code(secret, 1)).andExpect(status().isTooManyRequests());
    }

    private byte[] prepare() throws Exception {
        String secret = JsonPath.read(send(session, "/me/two-step", "{\"yourPassword\":\"%s\"}".formatted(OWN))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString(), "$.secret");
        return fromBase32(secret);
    }

    private ResultActions confirm(byte[] secret) throws Exception {
        return send(session, "/me/two-step/confirm", "{\"code\":\"%s\"}".formatted(code(secret, 0)))
                .andExpect(status().isOk());
    }

    private String code(byte[] secret, int stepsLater) {
        return Totp.code(secret, Totp.stepAt(now) + stepsLater);
    }

    private ResultActions send(Cookie who, String path, String body) throws Exception {
        return mvc.perform(json(HttpMethod.POST, "/api/admin/staff" + path, body).cookie(who));
    }

    private ResultActions enter(String code) throws Exception {
        return mvc.perform(fromNewClient(json(HttpMethod.POST, "/api/auth/login", """
                {"login":"%s","password":"%s","code":%s}""".formatted(email, OWN, code == null ? "null" : "\"" + code + "\""))));
    }

    private static byte[] fromBase32(String text) {
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        int buffer = 0;
        int bits = 0;
        for (char letter : text.toCharArray()) {
            buffer = (buffer << 5) | "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(letter);
            bits += 5;
            if (bits >= 8) {
                bits -= 8;
                bytes.write(buffer >> bits);
            }
        }
        return bytes.toByteArray();
    }
}
