package com.maitrikatta.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.util.Collections;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.ResultActions;

/** An admin stops new orders for a while, and customers cancel before the kitchen starts. */
class PauseAndCancelIT extends OrderingTest {

    private static final String CLOSING = "2027-01-04T17:30:00Z"; // 23:00 in India
    private static final String TUESDAY_OPENING = "2027-01-05T05:30:00Z";

    // ------------------------------------------------------------------ Pausing

    @Test
    void aPauseStopsNewOrdersForHalfAnHourAndEndsByItself() throws Exception {
        String until = "2027-01-04T07:00:00Z";
        frozenTime = MONDAY_NOON.plusSeconds(20); // ends on a full minute
        pause("HALF_HOUR").andExpect(status().isOk()).andExpect(jsonPath("$.open").value(false))
                .andExpect(jsonPath("$.pausedUntil").value(until)).andExpect(jsonPath("$.nextOpening").value(until));
        refused("PAUSED", order(2, "near", null, 30000));
        quote(2, "near", null).andExpect(jsonPath("$.problems[0].code").value("PAUSED"))
                .andExpect(jsonPath("$.problems[0].message").value("We are not taking new orders right now. "
                        + "You can order again from Mon 4 Jan, 12:30 PM."));

        frozenTime = Instant.parse(until);
        mvc.perform(get("/api/restaurant/status")).andExpect(jsonPath("$.open").value(true))
                .andExpect(jsonPath("$.pausedUntil").isEmpty());
        place(customer, key(), order(2, "near", null, 30000)).andExpect(status().isCreated());
    }

    @Test
    void closingForTodayLastsUntilTheNextOpening() throws Exception {
        pause("TODAY").andExpect(jsonPath("$.pausedUntil").value(CLOSING))
                .andExpect(jsonPath("$.nextOpening").value(TUESDAY_OPENING));
        refused("PAUSED", order(2, "near", null, 30000));
        frozenTime = Instant.parse(CLOSING); // the pause is over, but so is the day
        refused("CLOSED", order(2, "near", null, 30000));
        pause("TODAY").andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("ALREADY_CLOSED"));
        frozenTime = Instant.parse(TUESDAY_OPENING);
        place(customer, key(), order(2, "near", null, 30000)).andExpect(status().isCreated());
    }

    @Test
    void aPauseCanBeEndedEarlyAndIsAudited() throws Exception {
        pause("TODAY");
        mvc.perform(json(HttpMethod.DELETE, "/api/admin/ordering-pause", "").cookie(adminSession()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.open").value(true));
        place(customer, key(), order(2, "near", null, 30000)).andExpect(status().isCreated());
        assertThat(jdbc.queryForList("SELECT new_value FROM audit_logs WHERE entity_id = 'ordersPausedUntil' "
                + "ORDER BY id DESC LIMIT 2", String.class)).containsExactly("", CLOSING);
    }

    @Test
    void ordersForLaterAreOnlyOfferedAfterThePause() throws Exception {
        setting("scheduledOrdersEnabled", "true");
        pause("HALF_HOUR");
        mvc.perform(get("/api/restaurant/delivery-slots"))
                .andExpect(jsonPath("$[0]").value("2027-01-04T08:00:00Z")); // 12:30 and 35 minutes to deliver
        pause("TODAY");
        mvc.perform(get("/api/restaurant/delivery-slots")).andExpect(jsonPath("$[0]").value("2027-01-05T06:30:00Z"));
    }

    @Test
    void onlyAdminsCanPause() throws Exception {
        mvc.perform(json(HttpMethod.PUT, "/api/admin/ordering-pause", "{\"length\":\"TODAY\"}").cookie(customer))
                .andExpect(status().isForbidden());
        mvc.perform(json(HttpMethod.PUT, "/api/admin/ordering-pause", "{}").cookie(adminSession()))
                .andExpect(status().isBadRequest());
    }

    // ------------------------------------------------------------------ Cancelling

    @Test
    void customersCancelForFreeUntilTheKitchenStarts() throws Exception {
        String code = createPromo("\"discountType\":\"PERCENT\",\"percentOff\":10", 1);
        String number = placed(code, 27000);
        for (int i = 0; i < 2; i++) { // a repeated tap changes nothing
            cancel(customer, number).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CANCELLED"))
                    .andExpect(jsonPath("$.cancelledByCustomer").value(true))
                    .andExpect(jsonPath("$.cancellationFeePaise").value(0))
                    .andExpect(jsonPath("$.codPaymentStatus").value("FAILED"));
        }
        assertThat(stock()).isEqualTo(20);
        assertThat(used(code)).isZero();
        start(number).andExpect(status().isConflict());

        String cooking = placed(null, 30000);
        start(cooking).andExpect(status().isOk());
        cancel(customer, cooking).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ORDER_IN_PROGRESS"));
        assertThat(stock()).isEqualTo(18);
    }

    @Test
    void anOrderCancelledByAnAdminIsNotShownAsTheCustomersDoing() throws Exception {
        String number = placed(null, 30000);
        mvc.perform(json(HttpMethod.POST, "/api/admin/orders/" + number + "/cancel",
                        "{\"reason\":\"Gas ran out\",\"returnToStock\":true}").cookie(adminSession()))
                .andExpect(jsonPath("$.order.cancelledByCustomer").value(false));
        cancel(customer, number).andExpect(status().isOk())
                .andExpect(jsonPath("$.cancelledByCustomer").value(false))
                .andExpect(jsonPath("$.cancelReason").value("Gas ran out"));
        assertThat(stock()).isEqualTo(20);
    }

    @Test
    void nobodyCancelsTheOrderOfSomebodyElse() throws Exception {
        String number = placed(null, 30000);
        cancel(customerSession(), number).andExpect(status().isNotFound());
        mvc.perform(json(HttpMethod.POST, "/api/orders/" + number + "/cancel", ""))
                .andExpect(status().isUnauthorized());
        assertThat(stock()).isEqualTo(18);
    }

    @Test
    void cancellingAndStartingAtTheSameMomentHasOneWinner() throws Exception {
        adminSession();
        for (int round = 0; round < 5; round++) {
            int before = stock();
            String number = placed(null, 30000);
            var results = inParallel(4, i -> String.valueOf((i % 2 == 0 ? cancel(customer, number) : start(number))
                    .andReturn().getResponse().getStatus()));
            assertThat(Collections.frequency(results, "200")).isEqualTo(2); // both taps of the winner
            assertThat(Collections.frequency(results, "409")).isEqualTo(2);
            assertThat(stock()).isEqualTo("200".equals(results.get(0)) ? before : before - 2);
        }
    }

    private String placed(String promo, long total) throws Exception {
        return JsonPath.read(place(customer, key(), order(2, "near", promo, total)).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.orderNumber");
    }

    private ResultActions cancel(Cookie session, String number) throws Exception {
        return mvc.perform(json(HttpMethod.POST, "/api/orders/" + number + "/cancel", "").cookie(session));
    }

    private ResultActions start(String number) throws Exception {
        return mvc.perform(json(HttpMethod.PATCH, "/api/admin/orders/" + number + "/status",
                "{\"status\":\"PREPARING\"}").cookie(adminSession()));
    }

    private ResultActions pause(String length) throws Exception {
        return mvc.perform(json(HttpMethod.PUT, "/api/admin/ordering-pause", "{\"length\":\"" + length + "\"}")
                .cookie(adminSession()));
    }
}
