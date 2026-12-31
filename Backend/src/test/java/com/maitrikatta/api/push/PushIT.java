package com.maitrikatta.api.push;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.after;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.maitrikatta.api.OrderingTest;
import jakarta.servlet.http.Cookie;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.ResultActions;

/** Staff are alerted about what customers do. No push service is called here. */
class PushIT extends OrderingTest {

    @MockitoBean
    private PushSender sender;

    @MockitoBean
    private PushKeys keys;

    private String device;

    @BeforeEach
    void oneDevice() throws Exception {
        jdbc.update("DELETE FROM push_subscriptions");
        when(keys.isOn()).thenReturn(true);
        when(keys.publicKey()).thenReturn("public-key");
        when(sender.wake(anyString())).thenReturn(true);
        device = "https://fcm.googleapis.com/fcm/send/" + UUID.randomUUID();
        subscribe(adminSession(), device).andExpect(status().isNoContent());
    }

    @Test
    void aNewOrderAndItsCancellationReachTheDevice() throws Exception {
        String number = placed();
        verify(sender, timeout(5000)).wake(device);
        mvc.perform(get("/api/admin/push/news").cookie(adminSession())).andExpect(status().isOk())
                .andExpect(jsonPath("$.latest.kind").value("PLACED"))
                .andExpect(jsonPath("$.latest.orderNumber").value(number))
                .andExpect(jsonPath("$.latest.totalPaise").value(30000))
                .andExpect(jsonPath("$.latest.dishes").value(2))
                .andExpect(jsonPath("$.waiting").isNumber());

        again();
        cancel(number);
        verify(sender, timeout(5000)).wake(device);
        mvc.perform(get("/api/admin/push/news").cookie(adminSession()))
                .andExpect(jsonPath("$.latest.kind").value("CANCELLED"));

        again();
        cancel(number); // a repeated tap is no news
        verify(sender, after(500).never()).wake(anyString());
    }

    @Test
    void aRefusedOrderAlertsNobody() throws Exception {
        refused("TOTAL_CHANGED", order(2, "near", null, 1));
        verify(sender, after(500).never()).wake(anyString());
    }

    @Test
    void endedSubscriptionsAreForgotten() throws Exception {
        when(sender.wake(device)).thenReturn(false);
        placed();
        verify(sender, timeout(5000)).wake(device);
        for (int i = 0; i < 50 && devices() > 0; i++) {
            Thread.sleep(50);
        }
        assertThat(devices()).isZero();
    }

    @Test
    void staffWhoseAccountIsOffGetNoAlerts() throws Exception {
        String email = UUID.randomUUID() + "@test.example";
        mvc.perform(json(HttpMethod.POST, "/api/admin/staff", """
                        {"name":"Ravi","email":"%s","password":"staff-test-password","yourPassword":"%s"}"""
                        .formatted(email, ADMIN_PASSWORD)).cookie(adminSession())).andExpect(status().isCreated());
        Cookie ravi = login(email, "staff-test-password").andReturn().getResponse().getCookie("mk_session");
        subscribe(ravi, device).andExpect(status().isNoContent()); // the same device, now Ravi's
        assertThat(devices()).isOne();
        jdbc.update("UPDATE users SET enabled = FALSE WHERE email = ?", email);
        placed();
        verify(sender, after(700).never()).wake(anyString());
    }

    @Test
    void onlyAdminsSubscribeAndOnlyToPushServices() throws Exception {
        subscribe(customer, device).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/push/news").cookie(customer)).andExpect(status().isForbidden());
        subscribe(adminSession(), "https://localhost/steal").andExpect(status().isBadRequest());
        subscribe(adminSession(), "").andExpect(status().isBadRequest());
        assertThat(devices()).isOne();
        mvc.perform(get("/api/admin/push").cookie(adminSession()))
                .andExpect(jsonPath("$.publicKey").value("public-key"));
    }

    @Test
    void withoutKeysAlertsAreOff() throws Exception {
        when(keys.isOn()).thenReturn(false);
        when(keys.publicKey()).thenReturn(null);
        mvc.perform(get("/api/admin/push").cookie(adminSession())).andExpect(status().isOk())
                .andExpect(jsonPath("$.publicKey").isEmpty());
        subscribe(adminSession(), device).andExpect(status().isConflict());
        placed();
        verify(sender, after(500).never()).wake(anyString());
    }

    private void again() {
        reset(sender);
        when(sender.wake(anyString())).thenReturn(true);
    }

    private int devices() {
        return jdbc.queryForObject("SELECT COUNT(*) FROM push_subscriptions", Integer.class);
    }

    private ResultActions subscribe(Cookie session, String endpoint) throws Exception {
        return mvc.perform(json(HttpMethod.POST, "/api/admin/push", "{\"endpoint\":\"" + endpoint + "\"}")
                .cookie(session));
    }

    private String placed() throws Exception {
        return JsonPath.read(place(customer, key(), order(2, "near", null, 30000)).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.orderNumber");
    }

    private void cancel(String number) throws Exception {
        mvc.perform(json(HttpMethod.POST, "/api/orders/" + number + "/cancel", "").cookie(customer))
                .andExpect(status().isOk());
    }
}
