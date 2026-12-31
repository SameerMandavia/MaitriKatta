package com.maitrikatta.api.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.endsWith;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import com.maitrikatta.api.config.AppProperties;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

class RobotCheckTest {

    private final RestClient.Builder client = RestClient.builder();
    private final MockRestServiceServer cloudflare = MockRestServiceServer.bindTo(client).build();
    private final RobotCheck robots = new RobotCheck(new AppProperties.Robots("site", "secret"), client);

    @Test
    void asksCloudflareAboutTheToken() {
        cloudflare.expect(requestTo("https://challenges.cloudflare.com/turnstile/v0/siteverify"))
                .andExpect(content().json("{\"secret\":\"secret\",\"response\":\"token\"}"))
                .andRespond(withSuccess("{\"success\":true}", MediaType.APPLICATION_JSON));
        robots.check("token");
        cloudflare.verify();
        assertThat(robots.siteKey()).isEqualTo("site");
    }

    @Test
    void refusesABadTokenAndNoToken() {
        cloudflare.expect(requestTo(endsWith("/siteverify"))).andRespond(withSuccess(
                "{\"success\":false,\"error-codes\":[\"timeout-or-duplicate\"]}", MediaType.APPLICATION_JSON));
        assertThatThrownBy(() -> robots.check("used")).hasMessageContaining("not a robot");
        assertThatThrownBy(() -> robots.check(null)).hasMessageContaining("not a robot");
    }

    @Test
    void doesNotStopCustomersWhenCloudflareIsDown() {
        cloudflare.expect(requestTo(endsWith("/siteverify"))).andRespond(withServerError());
        assertThatCode(() -> robots.check("token")).doesNotThrowAnyException();
    }

    @Test
    void isOffWithoutKeysAndNeedsBoth() {
        RobotCheck off = new RobotCheck(new AppProperties.Robots("", ""), RestClient.builder());
        off.check(null);
        assertThat(off.siteKey()).isNull();
        assertThatThrownBy(() -> new RobotCheck(new AppProperties.Robots("site", ""), RestClient.builder()))
                .hasMessageContaining("TURNSTILE_SECRET_KEY");
    }
}
