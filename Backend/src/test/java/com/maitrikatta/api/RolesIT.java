package com.maitrikatta.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.ResultActions;

/** What owners, managers, the kitchen and riders can do. */
class RolesIT extends OrderingTest {

    private record Person(long id, String email, Cookie session) {
    }

    @Test
    void theKitchenCooksWithoutKnowingWhereTheCustomerLives() throws Exception {
        Cookie kitchen = person("KITCHEN").session();
        String number = placed();
        get(kitchen, "/api/admin/orders?status=PLACED&size=100").andExpect(status().isOk())
                .andExpect(jsonPath("$.items[*].orderNumber", hasItem(number)))
                .andExpect(jsonPath("$.items[?(@.deliveryAddress != '')]", hasSize(0)))
                .andExpect(jsonPath("$.items[?(@.customerPhone != '')]", hasSize(0)));
        get(kitchen, "/api/admin/orders/" + number).andExpect(status().isOk())
                .andExpect(jsonPath("$.order.deliveryAddress").value("")).andExpect(jsonPath("$.order.customerPhone").value(""))
                .andExpect(jsonPath("$.order.distanceKm").isEmpty()).andExpect(jsonPath("$.customerId").isEmpty());
        move(kitchen, number, "PREPARING").andExpect(status().isOk()).andExpect(jsonPath("$.order.customerPhone").value(""));
        undo(kitchen, number, "PREPARING").andExpect(status().isOk()).andExpect(jsonPath("$.order.deliveryAddress").value(""));
        move(kitchen, number, "PREPARING").andExpect(status().isOk());
        move(kitchen, number, "OUT_FOR_DELIVERY").andExpect(status().isOk());
        move(kitchen, number, "DELIVERED").andExpect(status().isForbidden());
        send(kitchen, HttpMethod.PUT, "/api/admin/orders/" + number + "/cash", "{\"collected\":true}").andExpect(status().isForbidden());
        send(kitchen, HttpMethod.POST, "/api/admin/orders/" + number + "/cancel", "{\"reason\":\"x\",\"returnToStock\":true}")
                .andExpect(status().isForbidden());
        move(adminSession(), number, "DELIVERED").andExpect(status().isOk());
        get(kitchen, "/api/admin/orders/" + number).andExpect(status().isNotFound());
        send(kitchen, HttpMethod.POST, "/api/admin/orders/" + number + "/notes", "{\"text\":\"Hi\"}").andExpect(status().isNotFound());
    }

    @Test
    void theKitchenCannotSearchForWhatIsHidden() throws Exception {
        Cookie kitchen = person("KITCHEN").session();
        placed();
        String all = get(kitchen, "/api/admin/orders").andReturn().getResponse().getContentAsString();
        String searched = get(kitchen, "/api/admin/orders?q=0000000&customerId=999999").andReturn().getResponse().getContentAsString();
        assertThat(JsonPath.<Integer>read(searched, "$.totalItems")).isEqualTo(JsonPath.<Integer>read(all, "$.totalItems"));
    }

    @Test
    void theKitchenLooksAfterTheStockButNotThePrices() throws Exception {
        Cookie kitchen = person("KITCHEN").session();
        get(kitchen, "/api/admin/dishes").andExpect(status().isOk());
        get(kitchen, "/api/admin/categories").andExpect(status().isOk());
        send(kitchen, HttpMethod.POST, "/api/admin/dishes/" + dish + "/stock", "{\"type\":\"RESTOCK\",\"change\":5}")
                .andExpect(status().isOk());
        send(kitchen, HttpMethod.PATCH, "/api/admin/dishes/" + dish + "/active", "{\"active\":false}").andExpect(status().isOk());
        send(kitchen, HttpMethod.PUT, "/api/admin/dishes/" + dish, MenuIT.dish(1, "Cheap", 1, "")).andExpect(status().isForbidden());
        send(kitchen, HttpMethod.PUT, "/api/admin/dishes/popular", "{\"ids\":[]}").andExpect(status().isForbidden());
        mvc.perform(request(HttpMethod.DELETE, "/api/admin/dishes/" + dish).cookie(kitchen)).andExpect(status().isForbidden());
    }

    @Test
    void ridersSeeWhatIsOnTheRoad() throws Exception {
        Cookie rider = person("DELIVERY").session();
        String number = placed();
        get(rider, "/api/admin/orders/" + number).andExpect(status().isNotFound());
        get(rider, "/api/admin/orders?status=PLACED").andExpect(jsonPath("$.totalItems").value(0));
        move(rider, number, "PREPARING").andExpect(status().isNotFound());
        move(adminSession(), number, "PREPARING");
        move(adminSession(), number, "OUT_FOR_DELIVERY").andExpect(status().isOk());
        String phone = JsonPath.read(get(rider, "/api/admin/orders/" + number).andExpect(status().isOk())
                .andExpect(jsonPath("$.order.deliveryAddress").isNotEmpty()).andExpect(jsonPath("$.customerId").isEmpty())
                .andReturn().getResponse().getContentAsString(), "$.order.customerPhone");
        assertThat(phone).matches("\\+91\\d{10}");
        get(rider, "/api/admin/orders?status=OUT_FOR_DELIVERY&size=100")
                .andExpect(jsonPath("$.items[*].customerPhone", hasItem(phone)));
        undo(rider, number, "OUT_FOR_DELIVERY").andExpect(status().isForbidden());
        move(rider, number, "DELIVERED").andExpect(status().isOk());
        undo(rider, number, "DELIVERED").andExpect(status().isOk());
        move(rider, number, "DELIVERED").andExpect(status().isOk());
        send(rider, HttpMethod.PUT, "/api/admin/orders/" + number + "/cash", "{\"collected\":true}").andExpect(status().isOk());
        jdbc.update("UPDATE orders SET delivered_at = '2027-01-03 06:30:00' WHERE order_number = ?", number);
        get(rider, "/api/admin/orders/" + number).andExpect(status().isNotFound());
    }

    @Test
    void everythingElseIsClosedToTheKitchenAndRiders() throws Exception {
        for (String role : List.of("KITCHEN", "DELIVERY")) {
            Cookie session = person(role).session();
            for (String path : List.of("overview", "sales", "sales/export?from=2027-01-01&to=2027-01-02", "customers", "reviews",
                    "contact-messages", "offers", "promo-codes", "testimonials", "stock-movements", "audit-logs", "problems", "backups")) {
                get(session, "/api/admin/" + path).andExpect(status().isForbidden());
            }
            send(session, HttpMethod.PATCH, "/api/admin/settings", "{\"tagline\":\"x\"}").andExpect(status().isForbidden());
            send(session, HttpMethod.PUT, "/api/admin/ordering-pause", "{\"length\":\"HALF_HOUR\"}").andExpect(status().isForbidden());
            send(session, HttpMethod.POST, "/api/admin/phone-orders/caller", "{\"phone\":\"9123456780\"}").andExpect(status().isForbidden());
            send(session, HttpMethod.POST, "/api/orders", "{}").andExpect(status().isForbidden());
        }
        get(person("DELIVERY").session(), "/api/admin/dishes").andExpect(status().isForbidden());
        get(person("DELIVERY").session(), "/api/admin/push").andExpect(status().isForbidden());
    }

    @Test
    void managersRunTheRestaurantButNotTheStaff() throws Exception {
        Person manager = person("MANAGER");
        for (String path : List.of("overview", "sales", "customers", "orders", "dishes", "offers", "reviews", "push")) {
            get(manager.session(), "/api/admin/" + path).andExpect(status().isOk());
        }
        send(manager.session(), HttpMethod.PATCH, "/api/admin/settings", "{\"minOrderValuePaise\":19900}").andExpect(status().isOk());
        for (String path : List.of("audit-logs", "problems", "backups")) {
            get(manager.session(), "/api/admin/" + path).andExpect(status().isForbidden());
        }
        send(manager.session(), HttpMethod.POST, "/api/admin/settings/history/1/restore", "").andExpect(status().isForbidden());
        jdbc.update("INSERT INTO problems (fingerprint, source, summary, place, details, first_seen, last_seen) VALUES "
                + "(SHA2(UUID(), 256), 'SERVER', 'x', 'x', 'x', NOW(), NOW())");
        get(manager.session(), "/api/admin/overview").andExpect(jsonPath("$.problems").value(0))
                .andExpect(jsonPath("$.backupLate").value(false));
        get(adminSession(), "/api/admin/overview").andExpect(jsonPath("$.problems").isNotEmpty());
    }

    @Test
    void othersOnlyLookAfterTheirOwnLogin() throws Exception {
        for (String role : List.of("MANAGER", "KITCHEN", "DELIVERY")) {
            Person me = person(role);
            Person other = person("KITCHEN");
            get(me.session(), "/api/admin/staff").andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(1)))
                    .andExpect(jsonPath("$[0].email").value(me.email())).andExpect(jsonPath("$[0].role").value(role));
            String passwords = "{\"password\":\"a-new-test-password\",\"yourPassword\":\"" + ADMIN_PASSWORD + "\"}";
            send(me.session(), HttpMethod.PUT, "/api/admin/staff/" + other.id() + "/password", passwords).andExpect(status().isForbidden());
            send(me.session(), HttpMethod.POST, "/api/admin/staff/" + other.id() + "/two-step/off",
                    "{\"yourPassword\":\"" + ADMIN_PASSWORD + "\"}").andExpect(status().isForbidden());
            send(me.session(), HttpMethod.PUT, "/api/admin/staff/" + me.id() + "/role", "{\"role\":\"ADMIN\"}").andExpect(status().isForbidden());
            send(me.session(), HttpMethod.PUT, "/api/admin/staff/" + other.id() + "/enabled", "{\"enabled\":false}").andExpect(status().isForbidden());
            send(me.session(), HttpMethod.POST, "/api/admin/staff", "{}").andExpect(status().isForbidden());
            send(me.session(), HttpMethod.POST, "/api/admin/staff/me/two-step", "{\"yourPassword\":\"" + ADMIN_PASSWORD + "\"}")
                    .andExpect(status().isOk());
            send(me.session(), HttpMethod.PUT, "/api/admin/staff/" + me.id() + "/password", passwords).andExpect(status().isNoContent());
        }
    }

    @Test
    void aNewRoleCountsAtOnceAndIsLogged() throws Exception {
        Person person = person("MANAGER");
        role(person.id(), "CUSTOMER").andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.role").exists());
        role(person.id(), "KITCHEN").andExpect(status().isOk()).andExpect(jsonPath("$.role").value("KITCHEN"));
        role(person.id(), "KITCHEN").andExpect(status().isOk());
        get(person.session(), "/api/admin/orders").andExpect(status().isUnauthorized());
        get(login(person.email(), ADMIN_PASSWORD).andReturn().getResponse().getCookie("mk_session"), "/api/admin/customers")
                .andExpect(status().isForbidden());
        assertThat(jdbc.queryForList("SELECT CONCAT(old_value, ' > ', new_value) FROM audit_logs WHERE "
                + "action = 'ADMIN_ROLE_CHANGED' AND entity_id = ?", String.class, person.id()))
                .containsExactly("Staff Member: MANAGER > Staff Member: KITCHEN");
        long me = jdbc.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, ADMIN_EMAIL);
        role(me, "MANAGER").andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("OWN_ACCOUNT"));
    }

    @Test
    void twoOwnersCannotDemoteEachOther() throws Exception {
        for (int round = 0; round < 4; round++) {
            Person one = person("ADMIN");
            Person two = person("ADMIN");
            inParallel(2, index -> {
                Person by = index == 0 ? one : two;
                send(by.session(), HttpMethod.PUT, "/api/admin/staff/" + (index == 0 ? two : one).id() + "/role", "{\"role\":\"KITCHEN\"}");
                return "";
            });
            assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM users u JOIN roles r ON r.id = u.role_id WHERE r.name = 'ADMIN' "
                    + "AND u.id IN (?, ?)", Integer.class, one.id(), two.id())).isOne();
        }
    }

    @Test
    void aClosedWebsiteTakesNoOrders() throws Exception {
        setting("scheduledOrdersEnabled", "true");
        setting("websiteClosed", "true");
        try {
            mvc.perform(request(HttpMethod.GET, "/api/restaurant/status"))
                    .andExpect(jsonPath("$.open").value(false)).andExpect(jsonPath("$.nextOpening").isEmpty())
                    .andExpect(jsonPath("$.websiteClosed").value(true));
            mvc.perform(request(HttpMethod.GET, "/api/restaurant/delivery-slots"))
                    .andExpect(jsonPath("$", hasSize(0)));
            refused("CLOSED", order(2, "near", null, 30000));
        } finally {
            jdbc.update("DELETE FROM site_settings WHERE setting_key = 'websiteClosed'");
        }
        placed();
    }

    @Test
    void backupsAreListedAndMissedWhenTheyStop() throws Exception {
        jdbc.update("DELETE FROM backups");
        get(adminSession(), "/api/admin/overview").andExpect(jsonPath("$.backupLate").value(true));
        jdbc.update("INSERT INTO backups VALUES ('2027-01-03', '2027-01-03 00:00:05', 1000), ('2027-01-04', '2027-01-04 00:00:05', 2000)");
        get(adminSession(), "/api/admin/backups").andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].day").value("2027-01-04")).andExpect(jsonPath("$[0].sizeBytes").value(2000))
                .andExpect(jsonPath("$[0].finishedAt").value("2027-01-04T00:00:05Z"));
        get(adminSession(), "/api/admin/overview").andExpect(jsonPath("$.backupLate").value(false));
        jdbc.update("DELETE FROM backups WHERE day = '2027-01-04'");
        get(adminSession(), "/api/admin/overview").andExpect(jsonPath("$.backupLate").value(true));
    }

    private Person person(String role) throws Exception {
        String email = "staff-" + UUID.randomUUID() + "@test.example";
        // Written directly, because the first admin may only create a few accounts in ten minutes
        jdbc.update("INSERT INTO users (role_id, name, email, password_hash) SELECT (SELECT id FROM roles WHERE name = ?), "
                + "'Staff Member', ?, password_hash FROM users WHERE email = ?", role, email, ADMIN_EMAIL);
        return new Person(jdbc.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, email), email,
                login(email, ADMIN_PASSWORD).andExpect(status().isOk()).andReturn().getResponse().getCookie("mk_session"));
    }

    private ResultActions get(Cookie session, String path) throws Exception {
        return mvc.perform(request(HttpMethod.GET, path).cookie(session));
    }

    private ResultActions send(Cookie session, HttpMethod method, String path, String body) throws Exception {
        return mvc.perform(json(method, path, body).cookie(session));
    }

    private ResultActions role(long id, String role) throws Exception {
        return send(adminSession(), HttpMethod.PUT, "/api/admin/staff/" + id + "/role", "{\"role\":\"" + role + "\"}");
    }

    private ResultActions move(Cookie session, String number, String status) throws Exception {
        return send(session, HttpMethod.PATCH, "/api/admin/orders/" + number + "/status", "{\"status\":\"" + status + "\"}");
    }

    private ResultActions undo(Cookie session, String number, String status) throws Exception {
        return send(session, HttpMethod.POST, "/api/admin/orders/" + number + "/undo", "{\"status\":\"" + status + "\"}");
    }

    private String placed() throws Exception {
        return JsonPath.read(place(customer, key(), order(2, "near", null, 30000)).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.orderNumber");
    }
}
