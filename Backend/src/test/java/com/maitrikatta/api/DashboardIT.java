package com.maitrikatta.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.ResultActions;

/** The overview with sales, contact messages and customers. */
class DashboardIT extends OrderingTest {

    @Test
    void salesCountDeliveredOrdersOnTheirDayInIndia() throws Exception {
        travel("2027-03-01T06:30:00Z");
        String promo = createPromo("\"discountType\":\"PERCENT\",\"percentOff\":10", null);
        String first = placed(promo, 27000);
        String second = placed(null, 30000);
        String cancelled = placed(null, 30000);
        placed(null, 30000); // still open, so no sale yet
        travel("2027-03-01T18:29:59Z"); // one second before midnight in India
        deliver(first, true);
        travel("2027-03-01T18:30:00Z");
        deliver(second, false);
        mvc.perform(json(HttpMethod.POST, "/api/admin/orders/" + cancelled + "/cancel",
                "{\"reason\":\"Test\",\"returnToStock\":true}").cookie(adminSession())).andExpect(status().isOk());

        admin("/sales?from=2027-02-28&to=2027-03-02").andExpect(status().isOk())
                .andExpect(jsonPath("$.days[*].day", contains("2027-02-28", "2027-03-01", "2027-03-02")))
                .andExpect(jsonPath("$.days[*].orders", contains(0, 1, 1)))
                .andExpect(jsonPath("$.days[*].salesPaise", contains(0, 27000, 30000)))
                .andExpect(jsonPath("$.totals.orders").value(2))
                .andExpect(jsonPath("$.totals.salesPaise").value(57000))
                .andExpect(jsonPath("$.totals.dishesPaise").value(60000))
                .andExpect(jsonPath("$.totals.discountPaise").value(3000))
                .andExpect(jsonPath("$.totals.cashDuePaise").value(30000))
                .andExpect(jsonPath("$.cancelledOrders").value(1))
                .andExpect(jsonPath("$.topDishes", hasSize(1)))
                .andExpect(jsonPath("$.topDishes[0].dishId").value(dish))
                .andExpect(jsonPath("$.topDishes[0].quantity").value(4))
                .andExpect(jsonPath("$.topDishes[0].salesPaise").value(60000));
        admin("/sales").andExpect(jsonPath("$.from").value("2027-02-24"))
                .andExpect(jsonPath("$.to").value("2027-03-02")).andExpect(jsonPath("$.days", hasSize(7)));
        admin("/overview").andExpect(status().isOk()).andExpect(jsonPath("$.deliveredToday").value(1))
                .andExpect(jsonPath("$.salesTodayPaise").value(30000));

        String csv = admin("/sales/export?from=2027-03-01&to=2027-03-02").andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition",
                        "attachment; filename=\"sales-2027-03-01-to-2027-03-02.csv\""))
                .andExpect(content().contentTypeCompatibleWith("text/csv"))
                .andReturn().getResponse().getContentAsString();
        assertThat(csv.lines()).containsExactly(
                "Order,Delivered on,Dishes,Discount,Promo code,Delivery fee,GST percent,GST,Total,Cash collected",
                first + ",2027-03-01,300.00,30.00," + promo + ",0.00,0.00,0.00,270.00,Yes",
                second + ",2027-03-02,300.00,0.00,,0.00,0.00,0.00,300.00,No");
    }

    @Test
    void bestsellersHaveReallyBeenSoldLately() throws Exception {
        travel("2027-06-01T06:30:00Z");
        deliver(placed(null, 30000), true);
        deliver(placed(null, 30000), true);
        placed(null, 30000); // still open, so it does not count
        bestseller(false); // four portions are too few
        deliver(placed(null, 30000), true);
        bestseller(false); // remembered for ten minutes
        travel("2027-06-01T06:41:00Z");
        bestseller(true);
        mvc.perform(get("/api/dishes").param("size", "100"))
                .andExpect(jsonPath("$.items[?(@.bestseller == true)].id", contains((int) dish)));
        jdbc.update("UPDATE dishes SET active = FALSE WHERE id = ?", dish);
        travel("2027-06-01T07:00:00Z");
        mvc.perform(get("/api/dishes").param("size", "100"))
                .andExpect(jsonPath("$.items[?(@.bestseller == true)]", hasSize(0)));
        jdbc.update("UPDATE dishes SET active = TRUE WHERE id = ?", dish);
        travel("2027-07-02T06:30:00Z");
        bestseller(false); // a month later it has to be earned again
    }

    private void bestseller(boolean expected) throws Exception {
        mvc.perform(get("/api/dishes/" + dish)).andExpect(jsonPath("$.bestseller").value(expected));
    }

    @Test
    void salesNeedASensiblePeriod() throws Exception {
        for (String period : List.of("from=2027-01-02&to=2027-01-01", "from=2026-01-01&to=2027-01-02",
                "from=0001-01-01&to=0001-01-02", "from=yesterday")) {
            admin("/sales?" + period).andExpect(status().isBadRequest());
        }
        admin("/sales?from=2026-01-01&to=2027-01-01").andExpect(status().isOk());
        admin("/sales/export").andExpect(status().isBadRequest());
    }

    @Test
    void theOverviewCountsWhatIsWaiting() throws Exception {
        String before = admin("/overview").andReturn().getResponse().getContentAsString();
        createDish(1); // the warning starts at 5
        jdbc.update("INSERT INTO contact_messages (name, phone, message) VALUES ('Ravi', '+919800000009', 'Hello')");
        placed(null, 30000);
        deliver(placed(null, 30000), false);
        ResultActions after = admin("/overview");
        for (String one : List.of("lowStockDishes", "openMessages", "newOrders", "openOrders", "uncollectedOrders")) {
            after.andExpect(jsonPath("$." + one).value(JsonPath.<Integer>read(before, "$." + one) + 1));
        }
        after.andExpect(jsonPath("$.uncollectedPaise")
                .value(JsonPath.<Integer>read(before, "$.uncollectedPaise") + 30000));
    }

    @Test
    void messagesAreAnsweredReopenedAndDeleted() throws Exception {
        String name = "Ravi " + UUID.randomUUID();
        jdbc.update("INSERT INTO contact_messages (name, phone, message) VALUES (?, '+919800000009', 'Hello')", name);
        long id = jdbc.queryForObject("SELECT id FROM contact_messages WHERE name = ?", Long.class, name);
        messages(false, id).andExpect(jsonPath("$.items[0].name").value(name))
                .andExpect(jsonPath("$.items[0].phone").value("+919800000009"))
                .andExpect(jsonPath("$.items[0].handledAt").isEmpty());
        handled(id, true).andExpect(status().isNoContent());
        handled(id, true).andExpect(status().isNoContent()); // a double tap
        messages(true, id).andExpect(jsonPath("$.items[0].id").value(id))
                .andExpect(jsonPath("$.items[0].handledBy").isNotEmpty());
        handled(id, false).andExpect(status().isNoContent());
        mvc.perform(delete("/api/admin/contact-messages/" + id).cookie(adminSession()))
                .andExpect(status().isNoContent());
        handled(id, true).andExpect(status().isNotFound());
        assertThat(audited("ContactMessage", id)).containsExactly("CONTACT_MESSAGE_HANDLED",
                "CONTACT_MESSAGE_REOPENED", "CONTACT_MESSAGE_DELETED");
    }

    @Test
    void customersAreFoundWithMaskedNumbersAndEveryLookIsLogged() throws Exception {
        String phone = randomPhone();
        customer = register(phone).andReturn().getResponse().getCookie("mk_session");
        long id = jdbc.queryForObject("SELECT id FROM users WHERE phone = ?", Long.class, "+91" + phone);
        String name = "Zoya " + UUID.randomUUID();
        jdbc.update("UPDATE users SET name = ? WHERE id = ?", name, id);
        String number = placed(null, 30000);
        deliver(number, true);
        placed(null, 30000);
        String masked = "••••••" + phone.substring(6);

        for (String order : List.of("LATEST_ORDER", "MOST_SPENT", "NEWEST")) {
            admin("/customers?q=" + name.toUpperCase() + "&order=" + order).andExpect(status().isOk())
                    .andExpect(jsonPath("$.totalItems").value(1)).andExpect(jsonPath("$.items[0].id").value(id))
                    .andExpect(jsonPath("$.items[0].maskedPhone").value(masked))
                    .andExpect(jsonPath("$.items[0].orders").value(2))
                    .andExpect(jsonPath("$.items[0].spentPaise").value(30000))
                    .andExpect(jsonPath("$.items[0].lastOrderAt").value("2027-01-04T06:30:00Z"));
        }
        admin("/customers?size=100&q=" + phone.substring(5)).andExpect(jsonPath("$.items[?(@.id == " + id + ")]")
                .isNotEmpty());
        admin("/customers?q=" + phone.substring(7) + "&size=100").andExpect(jsonPath("$.items[?(@.id == " + id + ")]")
                .isEmpty());
        admin("/customers?order=phone").andExpect(status().isBadRequest());
        admin("/customers/" + id).andExpect(jsonPath("$.maskedPhone").value(masked));
        admin("/orders?customerId=" + id).andExpect(jsonPath("$.totalItems").value(2))
                .andExpect(content().string(org.hamcrest.Matchers.not(containsString("9812345678"))));
        admin("/orders/" + number).andExpect(jsonPath("$.customerId").value(id));

        assertThat(audited("Customer", id)).isEmpty();
        reveal(id).andExpect(status().isOk()).andExpect(jsonPath("$.phone").value("+91" + phone));
        assertThat(audited("Customer", id)).containsExactly("CUSTOMER_PHONE_REVEALED");
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM audit_logs WHERE CONCAT_WS(' ', old_value, new_value) "
                + "LIKE ?", Integer.class, "%" + phone + "%")).isZero();
    }

    @Test
    void adminsAndDeletedAccountsAreNotCustomers() throws Exception {
        long admin = jdbc.queryForObject("SELECT MIN(id) FROM users WHERE email IS NOT NULL", Long.class);
        admin("/customers/" + admin).andExpect(status().isNotFound());
        reveal(admin).andExpect(status().isNotFound());
        String phone = randomPhone();
        customer = register(phone).andReturn().getResponse().getCookie("mk_session");
        long id = jdbc.queryForObject("SELECT id FROM users WHERE phone = ?", Long.class, "+91" + phone);
        mvc.perform(json(HttpMethod.POST, "/api/account/delete", "{\"password\":\"" + PASSWORD + "\"}")
                .cookie(customer)).andExpect(status().isNoContent());
        admin("/customers/" + id).andExpect(status().isNotFound());
        reveal(id).andExpect(status().isNotFound());
        admin("/customers?size=100&order=NEWEST").andExpect(jsonPath("$.items[?(@.id == " + id + ")]").isEmpty());
    }

    @Test
    void customersSeeNoneOfThis() throws Exception {
        for (String path : List.of("overview", "sales", "sales/export?from=2027-01-01&to=2027-01-02",
                "contact-messages", "customers", "customers/1")) {
            mvc.perform(get("/api/admin/" + path).cookie(customer)).andExpect(status().isForbidden());
        }
        mvc.perform(post("/api/admin/customers/1/reveal-phone").cookie(customer)).andExpect(status().isForbidden());
    }

    /** Sessions end after a while, so the customer logs in again. */
    private void travel(String time) throws Exception {
        frozenTime = Instant.parse(time);
        customer = customerSession();
    }

    private String placed(String promo, long total) throws Exception {
        return JsonPath.read(place(customer, key(), order(2, "near", promo, total)).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.orderNumber");
    }

    private void deliver(String number, boolean paid) throws Exception {
        for (String step : List.of("PREPARING", "OUT_FOR_DELIVERY", "DELIVERED")) {
            mvc.perform(json(HttpMethod.PATCH, "/api/admin/orders/" + number + "/status",
                    "{\"status\":\"%s\",\"cashCollected\":%s}".formatted(step, paid && step.equals("DELIVERED")))
                    .cookie(adminSession())).andExpect(status().isOk());
        }
    }

    private ResultActions admin(String path) throws Exception {
        return mvc.perform(get("/api/admin" + path).cookie(adminSession()));
    }

    /** Newest first, so a message that was just written is on top. */
    private ResultActions messages(boolean handled, long id) throws Exception {
        return admin("/contact-messages?handled=" + handled).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].id").value(id));
    }

    private ResultActions handled(long id, boolean handled) throws Exception {
        return mvc.perform(json(HttpMethod.PUT, "/api/admin/contact-messages/" + id + "/handled",
                "{\"handled\":" + handled + "}").cookie(adminSession()));
    }

    private ResultActions reveal(long id) throws Exception {
        return mvc.perform(post("/api/admin/customers/" + id + "/reveal-phone").cookie(adminSession()));
    }

    private List<String> audited(String type, long id) {
        return jdbc.queryForList("SELECT action FROM audit_logs WHERE entity_type = ? AND entity_id = ? ORDER BY id",
                String.class, type, id);
    }
}
