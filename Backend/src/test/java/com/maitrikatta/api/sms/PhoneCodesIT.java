package com.maitrikatta.api.sms;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.after;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.maitrikatta.api.OrderingTest;
import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.common.RateLimitedException;
import com.maitrikatta.api.security.RateLimiter;
import com.maitrikatta.api.security.RateLimiter.Limit;
import com.maitrikatta.api.security.RobotCheck;
import jakarta.servlet.http.Cookie;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.ResultActions;

/** Sign-up and password reset with codes, and messages about orders. No message is sent here. */
class PhoneCodesIT extends OrderingTest {

    private static final String NEW_PASSWORD = "another-test-password";

    @MockitoBean
    private SmsSender sms;

    @MockitoBean
    private RobotCheck robots;

    @Autowired
    private RateLimiter rateLimiter;

    @BeforeEach
    void messagesAreOn() {
        when(sms.isOn()).thenReturn(true);
    }

    @Test
    void signingUpNeedsTheCodeFromTheMessage() throws Exception {
        String phone = randomPhone();
        mvc.perform(get("/api/settings")).andExpect(jsonPath("$.phoneCodes").value(true));
        signUp(phone, null).andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.code").exists());
        ask(phone, "SIGN_UP").andExpect(status().isNoContent());
        String code = lastCode(phone);
        assertThat(code).matches("\\d{6}");
        assertThat(jdbc.queryForObject("SELECT code_hash FROM phone_codes WHERE phone = ?", String.class, "+91" + phone))
                .doesNotContain(code);
        signUp(phone, wrong(code)).andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.code").exists());
        signUp(phone, code.substring(0, 3) + " " + code.substring(3)).andExpect(status().isCreated());
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM phone_codes WHERE phone = ?", Integer.class, "+91" + phone)).isZero();
        ask(phone, "SIGN_UP").andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("PHONE_TAKEN"));
    }

    @Test
    void aCodeStopsWorkingAfterFiveGuessesOrTenMinutes() throws Exception {
        String guessed = randomPhone();
        ask(guessed, "SIGN_UP");
        String code = lastCode(guessed);
        for (int i = 0; i < 5; i++) {
            signUp(guessed, wrong(code)).andExpect(status().isBadRequest());
        }
        signUp(guessed, code).andExpect(status().isBadRequest());

        String late = randomPhone();
        ask(late, "SIGN_UP");
        frozenTime = frozenTime.plusSeconds(601);
        signUp(late, lastCode(late)).andExpect(status().isBadRequest());
    }

    @Test
    void guessesAtTheSameMomentDoNotGetMoreAttempts() throws Exception {
        String phone = randomPhone();
        ask(phone, "SIGN_UP");
        String code = lastCode(phone);
        List<String> statuses = inParallel(8, i -> String.valueOf(signUp(phone, wrong(code)).andReturn().getResponse().getStatus()));
        assertThat(statuses).containsOnly("400");
        assertThat(jdbc.queryForObject("SELECT attempts FROM phone_codes WHERE phone = ?", Integer.class, "+91" + phone)).isEqualTo(5);
    }

    @Test
    void messagesAreLimitedPerNumber() throws Exception {
        String phone = randomPhone();
        ask(phone, "SIGN_UP").andExpect(status().isNoContent());
        ask(phone, "SIGN_UP").andExpect(status().isTooManyRequests());
    }

    @Test
    void robotsGetNoMessages() throws Exception {
        when(robots.siteKey()).thenReturn("site-key");
        mvc.perform(get("/api/settings")).andExpect(jsonPath("$.robotCheckKey").value("site-key"));
        doThrow(new ApiException(HttpStatus.FORBIDDEN, "ROBOT_CHECK", "Robot.")).when(robots).check("bad");
        String phone = randomPhone();
        String body = "{\"phone\":\"%s\",\"purpose\":\"SIGN_UP\",\"robotToken\":\"%s\"}";
        mvc.perform(fromNewClient(json(HttpMethod.POST, "/api/auth/codes", body.formatted(phone, "bad"))))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("ROBOT_CHECK"));
        verify(sms, never()).sendCode(eq("+91" + phone), anyString());
        mvc.perform(fromNewClient(json(HttpMethod.POST, "/api/auth/codes", body.formatted(phone, "good"))))
                .andExpect(status().isNoContent());
        verify(sms).sendCode(eq("+91" + phone), anyString());
    }

    /** Uses up a limit that the other tests share, so they get a new application. */
    @Test
    @DirtiesContext
    void tooManySignUpsDoNotBlockResets() throws Exception {
        String phone = randomPhone();
        newCustomer(phone);
        assertThatThrownBy(() -> {
            for (int i = 0; i < 1000; i++) {
                rateLimiter.check(Limit.CODE_TOTAL, "SIGN_UP");
            }
        }).isInstanceOf(RateLimitedException.class);
        ask(randomPhone(), "SIGN_UP").andExpect(status().isTooManyRequests());
        ask(phone, "PASSWORD_RESET").andExpect(status().isNoContent());
        verify(sms).sendCode(eq("+91" + phone), anyString());
    }

    @Test
    void aFailedMessageIsReported() throws Exception {
        doThrow(new SmsFailedException()).when(sms).sendCode(anyString(), anyString());
        ask(randomPhone(), "SIGN_UP").andExpect(status().isServiceUnavailable()).andExpect(jsonPath("$.code").value("SMS_FAILED"));
    }

    @Test
    void aForgottenPasswordIsReplacedAndOldSessionsEnd() throws Exception {
        String phone = randomPhone();
        Cookie old = newCustomer(phone);
        ask("+91 " + phone, "PASSWORD_RESET").andExpect(status().isNoContent());
        String code = lastCode(phone);
        reset(phone, wrong(code)).andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.code").exists());
        Cookie fresh = reset(phone, code).andExpect(status().isOk()).andExpect(jsonPath("$.name").value("Asha"))
                .andReturn().getResponse().getCookie("mk_session");
        mvc.perform(get("/api/auth/me").cookie(old)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/me").cookie(fresh)).andExpect(status().isOk());
        login(phone, PASSWORD).andExpect(status().isUnauthorized());
        login(phone, NEW_PASSWORD).andExpect(status().isOk());
        reset(phone, code).andExpect(status().isBadRequest());
    }

    @Test
    void aResetTellsNothingAboutNumbersWithoutAnAccount() throws Exception {
        String phone = randomPhone();
        ask(phone, "PASSWORD_RESET").andExpect(status().isNoContent());
        verify(sms, never()).sendCode(eq("+91" + phone), anyString());
        reset(phone, "123456").andExpect(status().isBadRequest());
    }

    @Test
    void aSignUpCodeCannotResetAPassword() throws Exception {
        String phone = randomPhone();
        ask(phone, "SIGN_UP");
        reset(phone, lastCode(phone)).andExpect(status().isBadRequest());
    }

    @Test
    void staffSendACodeWithoutSeeingIt() throws Exception {
        String phone = randomPhone();
        newCustomer(phone);
        long id = jdbc.queryForObject("SELECT id FROM users WHERE phone = ?", Long.class, "+91" + phone);
        mvc.perform(json(HttpMethod.POST, "/api/admin/customers/" + id + "/login-code", "").cookie(adminSession()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.code").isEmpty());
        reset(phone, lastCode(phone)).andExpect(status().isOk());
    }

    @Test
    void withoutAProviderEverythingWorksAsBefore() throws Exception {
        when(sms.isOn()).thenReturn(false);
        signUp(randomPhone(), null).andExpect(status().isCreated());
        ask(randomPhone(), "SIGN_UP").andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("SMS_OFF"));
    }

    @Test
    void customersHearThatTheFoodLeftOrTheOrderWasCancelled() throws Exception {
        when(sms.isOn()).thenReturn(false); // customers of the other tests sign up without a code
        String first = placed();
        String second = placed();
        when(sms.isOn()).thenReturn(true);
        move(first, "PREPARING");
        verify(sms, after(300).never()).sendOrderUpdate(anyString(), anyString(), anyString());
        move(first, "OUT_FOR_DELIVERY");
        verify(sms, timeout(3000)).sendOrderUpdate(any(), eq(first), eq("is on its way"));
        mvc.perform(json(HttpMethod.POST, "/api/admin/orders/" + second + "/cancel",
                "{\"reason\":\"No gas\",\"returnToStock\":true}").cookie(adminSession())).andExpect(status().isOk());
        verify(sms, timeout(3000)).sendOrderUpdate(any(), eq(second), eq("was cancelled"));
    }

    private String placed() throws Exception {
        return JsonPath.read(place(customer, key(), order(2, "near", null, 30000)).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(), "$.orderNumber");
    }

    private void move(String number, String to) throws Exception {
        mvc.perform(json(HttpMethod.PATCH, "/api/admin/orders/" + number + "/status", "{\"status\":\"" + to + "\"}")
                .cookie(adminSession())).andExpect(status().isOk());
    }

    private Cookie newCustomer(String phone) throws Exception {
        when(sms.isOn()).thenReturn(false);
        Cookie session = register(phone).andReturn().getResponse().getCookie("mk_session");
        when(sms.isOn()).thenReturn(true);
        return session;
    }

    private String lastCode(String phone) {
        ArgumentCaptor<String> code = ArgumentCaptor.forClass(String.class);
        verify(sms, atLeastOnce()).sendCode(eq("+91" + phone), code.capture());
        return code.getValue();
    }

    private static String wrong(String code) {
        return (code.charAt(0) == '9' ? "1" : "9") + code.substring(1);
    }

    private ResultActions ask(String phone, String purpose) throws Exception {
        return mvc.perform(fromNewClient(json(HttpMethod.POST, "/api/auth/codes",
                "{\"phone\":\"%s\",\"purpose\":\"%s\"}".formatted(phone, purpose))));
    }

    private ResultActions signUp(String phone, String code) throws Exception {
        return mvc.perform(fromNewClient(json(HttpMethod.POST, "/api/auth/register", """
                {"name":"Asha","phone":"%s","password":"%s","consent":true,"code":%s}"""
                .formatted(phone, PASSWORD, code == null ? "null" : "\"" + code + "\""))));
    }

    private ResultActions reset(String phone, String code) throws Exception {
        return mvc.perform(fromNewClient(json(HttpMethod.POST, "/api/auth/password-reset", """
                {"phone":"%s","code":"%s","password":"%s"}""".formatted(phone, code, NEW_PASSWORD))));
    }
}
