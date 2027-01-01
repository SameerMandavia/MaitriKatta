package com.maitrikatta.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.ResultActions;

/** Staff block customers, and help those who forgot their password. */
class CustomerHelpIT extends OrderingTest {

    private String phone;
    private long id;

    @BeforeEach
    void signUp() throws Exception {
        phone = randomPhone();
        customer = register(phone).andReturn().getResponse().getCookie("mk_session");
        id = jdbc.queryForObject("SELECT id FROM users WHERE phone = ?", Long.class, "+91" + phone);
    }

    @Test
    void aBlockedCustomerIsLoggedOutAndCannotComeBack() throws Exception {
        block(id, " ").andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.reason").exists());
        block(id, "Three fake orders").andExpect(status().isOk()).andExpect(jsonPath("$.blocked").value(true))
                .andExpect(jsonPath("$.blockedReason").value("Three fake orders"));
        mvc.perform(get("/api/auth/me").cookie(customer)).andExpect(status().isUnauthorized());
        login(phone, PASSWORD).andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("ACCOUNT_DISABLED"))
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.not(
                        org.hamcrest.Matchers.containsString("fake"))));
        register(phone).andExpect(status().isConflict());
        customers("&blocked=true").andExpect(jsonPath("$.totalItems").value(1));

        // Nor with another account, or through staff who do not know
        place(customerSession(), key(), order(2, "near", null, 30000).replace("9812345678", phone))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("PHONE_BLOCKED"));
        admin(HttpMethod.POST, "/phone-orders/caller", "{\"phone\":\"" + phone + "\"}")
                .andExpect(jsonPath("$.blocked").value(true));
        mvc.perform(json(HttpMethod.POST, "/api/admin/phone-orders",
                        order(2, "near", null, 30000).replace("9812345678", phone)).cookie(adminSession())
                        .header("Idempotency-Key", key()))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("PHONE_BLOCKED"));

        admin(HttpMethod.DELETE, "/customers/" + id + "/block", "").andExpect(status().isOk())
                .andExpect(jsonPath("$.blocked").value(false)).andExpect(jsonPath("$.blockedReason").isEmpty());
        admin(HttpMethod.DELETE, "/customers/" + id + "/block", "").andExpect(status().isOk());
        customers("&blocked=true").andExpect(jsonPath("$.totalItems").value(0));
        mvc.perform(get("/api/auth/me").cookie(customer)).andExpect(status().isUnauthorized()); // old sessions stay ended
        login(phone, PASSWORD).andExpect(status().isOk());
        assertThat(audited()).containsExactly("CUSTOMER_BLOCKED", "CUSTOMER_UNBLOCKED");
    }

    @Test
    void staffReadOutACodeWithWhichTheCustomerChoosesAPassword() throws Exception {
        String code = JsonPath.read(loginCode(id).andExpect(status().isOk()).andReturn().getResponse()
                .getContentAsString(), "$.code");
        assertThat(code).matches("\\d{6}");
        reset(code.charAt(0) == '9' ? "1" + code.substring(1) : "9" + code.substring(1))
                .andExpect(status().isBadRequest());
        reset(code).andExpect(status().isOk());
        reset(code).andExpect(status().isBadRequest()); // works once
        login(phone, "a-new-password").andExpect(status().isOk());
        mvc.perform(get("/api/auth/me").cookie(customer)).andExpect(status().isUnauthorized());
        assertThat(audited()).containsExactly("CUSTOMER_LOGIN_CODE");
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM audit_logs WHERE entity_type = 'Customer' AND entity_id = ? "
                + "AND CONCAT_WS(' ', old_value, new_value) <> ''", Integer.class, String.valueOf(id))).isZero();
    }

    @Test
    void aBlockedCustomerGetsNoCodeAndLosesAnEarlierOne() throws Exception {
        String code = JsonPath.read(loginCode(id).andReturn().getResponse().getContentAsString(), "$.code");
        block(id, "Abusive").andExpect(status().isOk());
        reset(code).andExpect(status().isBadRequest());
        loginCode(id).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("ACCOUNT_DISABLED"));
    }

    @Test
    void staffAccountsAreNotCustomersAndCustomersAreNotStaff() throws Exception {
        long staff = jdbc.queryForObject("SELECT MIN(id) FROM users WHERE email IS NOT NULL", Long.class);
        block(staff, "x").andExpect(status().isNotFound());
        loginCode(staff).andExpect(status().isNotFound());
        for (HttpMethod method : List.of(HttpMethod.PUT, HttpMethod.DELETE)) {
            mvc.perform(json(method, "/api/admin/customers/" + id + "/block", "{\"reason\":\"x\"}").cookie(customer))
                    .andExpect(status().isForbidden());
        }
        mvc.perform(json(HttpMethod.POST, "/api/admin/customers/" + id + "/login-code", "").cookie(customer))
                .andExpect(status().isForbidden());
    }

    private ResultActions admin(HttpMethod method, String path, String body) throws Exception {
        return mvc.perform(json(method, "/api/admin" + path, body).cookie(adminSession()));
    }

    private ResultActions block(long customerId, String reason) throws Exception {
        return admin(HttpMethod.PUT, "/customers/" + customerId + "/block", "{\"reason\":\"" + reason + "\"}");
    }

    private ResultActions loginCode(long customerId) throws Exception {
        return admin(HttpMethod.POST, "/customers/" + customerId + "/login-code", "");
    }

    private ResultActions customers(String filter) throws Exception {
        jdbc.update("UPDATE users SET name = ? WHERE id = ?", "Blocktest " + id, id);
        return admin(HttpMethod.GET, "/customers?q=Blocktest " + id + filter, "");
    }

    private ResultActions reset(String code) throws Exception {
        return mvc.perform(fromNewClient(json(HttpMethod.POST, "/api/auth/password-reset",
                "{\"phone\":\"%s\",\"code\":\"%s\",\"password\":\"a-new-password\"}".formatted(phone, code))));
    }

    private List<String> audited() {
        return jdbc.queryForList("SELECT action FROM audit_logs WHERE entity_type = 'Customer' AND entity_id = ? ORDER BY id",
                String.class, String.valueOf(id));
    }
}
