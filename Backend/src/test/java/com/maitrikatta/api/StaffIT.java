package com.maitrikatta.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Executors;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.ResultActions;

/** Each test makes its own admins, because the shared session of the first one must survive. */
class StaffIT extends IntegrationTest {

    private static final String STAFF_PASSWORD = "staff-test-password";

    private record Admin(long id, String email, Cookie session) {
    }

    @Test
    void anAccountNeedsTheAdminsOwnPasswordAndAnUnusedEmail() throws Exception {
        Admin boss = admin();
        String email = email();
        create(boss, email, STAFF_PASSWORD, "wrong-password").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.yourPassword").exists());
        create(boss, email, "too-short", STAFF_PASSWORD).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.password").exists());
        create(boss, email, "म".repeat(30), STAFF_PASSWORD).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.password").exists());
        create(boss, "not an email", STAFF_PASSWORD, STAFF_PASSWORD).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.email").exists());
        create(boss, email.toUpperCase(), STAFF_PASSWORD, STAFF_PASSWORD).andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value(email)).andExpect(jsonPath("$.enabled").value(true))
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
        create(boss, email, STAFF_PASSWORD, STAFF_PASSWORD).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.email").exists());
        mvc.perform(get("/api/admin/staff").cookie(login(email, STAFF_PASSWORD).andReturn().getResponse()
                .getCookie("mk_session"))).andExpect(status().isOk()).andExpect(jsonPath("$[*].email", hasItem(email)));
        // The email address is personal, so the log has the name only
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM audit_logs WHERE new_value LIKE ?", Integer.class,
                "%" + email + "%")).isZero();
    }

    @Test
    void switchingOffLogsOutAtOnceAndForGood() throws Exception {
        Admin boss = admin();
        Admin other = admin();
        access(boss, boss.id(), false).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("OWN_ACCOUNT"));
        access(boss, other.id(), false).andExpect(status().isOk()).andExpect(jsonPath("$.enabled").value(false));
        mvc.perform(get("/api/admin/staff").cookie(other.session())).andExpect(status().isUnauthorized());
        login(other.email(), STAFF_PASSWORD).andExpect(status().isForbidden());
        access(boss, other.id(), true).andExpect(status().isOk());
        access(boss, other.id(), true).andExpect(status().isOk()); // a double tap
        mvc.perform(get("/api/admin/staff").cookie(other.session())).andExpect(status().isUnauthorized());
        login(other.email(), STAFF_PASSWORD).andExpect(status().isOk());
        assertThat(jdbc.queryForList("SELECT action FROM audit_logs WHERE entity_type = 'User' AND entity_id = ? "
                + "ORDER BY id", String.class, other.id()))
                .containsExactly("ADMIN_CREATED", "ADMIN_DISABLED", "ADMIN_ENABLED");
    }

    @Test
    void twoAdminsCannotSwitchEachOtherOff() throws Exception {
        for (int round = 0; round < 5; round++) {
            Admin one = admin();
            Admin two = admin();
            var pool = Executors.newFixedThreadPool(2);
            try {
                var first = pool.submit(() -> access(one, two.id(), false).andReturn());
                var second = pool.submit(() -> access(two, one.id(), false).andReturn());
                first.get();
                second.get();
            } finally {
                pool.shutdown();
            }
            assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM users WHERE enabled AND id IN (?, ?)", Integer.class,
                    one.id(), two.id())).isEqualTo(1);
        }
    }

    @Test
    void aNewPasswordEndsTheOldSessions() throws Exception {
        Admin boss = admin();
        Admin other = admin();
        String next = "another-test-password";
        password(boss, other.id(), next, "wrong-password").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.yourPassword").exists());
        password(boss, other.id(), next, STAFF_PASSWORD).andExpect(status().isNoContent())
                .andExpect(cookie().doesNotExist("mk_session"));
        mvc.perform(get("/api/admin/staff").cookie(other.session())).andExpect(status().isUnauthorized());
        login(other.email(), STAFF_PASSWORD).andExpect(status().isUnauthorized());
        login(other.email(), next).andExpect(status().isOk());

        Cookie fresh = password(boss, boss.id(), next, STAFF_PASSWORD).andExpect(status().isNoContent()).andReturn()
                .getResponse().getCookie("mk_session");
        mvc.perform(get("/api/admin/staff").cookie(boss.session())).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/staff").cookie(fresh)).andExpect(status().isOk());
    }

    @Test
    void guessingTheOwnPasswordIsLimited() throws Exception {
        Admin boss = admin();
        for (int i = 0; i < 9; i++) { // the first of the ten set the password in admin()
            password(boss, boss.id(), STAFF_PASSWORD, "wrong-password").andExpect(status().isBadRequest());
        }
        password(boss, boss.id(), STAFF_PASSWORD, STAFF_PASSWORD).andExpect(status().isTooManyRequests());
    }

    @Test
    void customersAreNotStaff() throws Exception {
        Admin boss = admin();
        Cookie customer = customerSession();
        long id = JsonPath.<Number>read(mvc.perform(get("/api/auth/me").cookie(customer)).andReturn().getResponse()
                .getContentAsString(), "$.id").longValue();
        access(boss, id, false).andExpect(status().isNotFound());
        password(boss, id, STAFF_PASSWORD, STAFF_PASSWORD).andExpect(status().isNotFound());
        mvc.perform(get("/api/admin/staff").cookie(customer)).andExpect(status().isForbidden());
    }

    @Test
    void theLogIsFilteredByPersonAndBySeveralActions() throws Exception {
        Admin boss = admin();
        Admin other = admin();
        access(boss, other.id(), false);
        access(boss, other.id(), true);
        password(boss, other.id(), STAFF_PASSWORD, STAFF_PASSWORD);
        String mine = "/api/admin/audit-logs?actorId=" + boss.id();
        mvc.perform(get(mine).cookie(adminSession())).andExpect(jsonPath("$.totalItems").value(3))
                .andExpect(jsonPath("$.items[*].actorId", everyItem(is((int) boss.id()))));
        mvc.perform(get(mine + "&action=ADMIN_ENABLED&action=ADMIN_DISABLED").cookie(adminSession()))
                .andExpect(jsonPath("$.totalItems").value(2));
    }

    private static String email() {
        return "staff-" + UUID.randomUUID() + "@test.example";
    }

    private Admin admin() throws Exception {
        String email = email();
        // Written directly, because the first admin may only create a few accounts in ten minutes
        jdbc.update("INSERT INTO users (role_id, name, email, password_hash) SELECT role_id, 'Staff Member', ?, "
                + "password_hash FROM users WHERE email = ?", email, ADMIN_EMAIL);
        long id = jdbc.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, email);
        Cookie first = login(email, ADMIN_PASSWORD).andReturn().getResponse().getCookie("mk_session");
        Cookie session = password(new Admin(id, email, first), id, STAFF_PASSWORD, ADMIN_PASSWORD).andReturn()
                .getResponse().getCookie("mk_session");
        // Leaves the account as if somebody had just created it
        jdbc.update("DELETE FROM audit_logs WHERE entity_type = 'User' AND entity_id = ?", id);
        jdbc.update("INSERT INTO audit_logs (actor_name, action, entity_type, entity_id) VALUES ('System', "
                + "'ADMIN_CREATED', 'User', ?)", id);
        return new Admin(id, email, session);
    }

    private ResultActions create(Admin by, String email, String password, String own) throws Exception {
        return mvc.perform(json(HttpMethod.POST, "/api/admin/staff", """
                {"name":"New Person","email":"%s","role":"ADMIN","password":"%s","yourPassword":"%s"}"""
                .formatted(email, password, own)).cookie(by.session()));
    }

    private ResultActions access(Admin by, long id, boolean enabled) throws Exception {
        return mvc.perform(json(HttpMethod.PUT, "/api/admin/staff/" + id + "/enabled", "{\"enabled\":" + enabled + "}")
                .cookie(by.session()));
    }

    private ResultActions password(Admin by, long id, String password, String own) throws Exception {
        return mvc.perform(json(HttpMethod.PUT, "/api/admin/staff/" + id + "/password",
                "{\"password\":\"%s\",\"yourPassword\":\"%s\"}".formatted(password, own)).cookie(by.session()));
    }
}
