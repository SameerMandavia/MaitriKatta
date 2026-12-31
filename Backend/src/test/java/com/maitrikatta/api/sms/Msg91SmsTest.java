package com.maitrikatta.api.sms;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import com.maitrikatta.api.config.AppProperties;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

/** The requests as docs.msg91.com describes them. */
class Msg91SmsTest {

    private final RestClient.Builder client = RestClient.builder();
    private final MockRestServiceServer server = MockRestServiceServer.bindTo(client).build();
    private final Msg91Sms sms = new Msg91Sms(new AppProperties.Sms("msg91", "the-key", "code-template", "order-template"),
            client);

    @Test
    void sendsACode() {
        server.expect(requestTo("https://control.msg91.com/api/v5/otp?template_id=code-template&mobile=919000000001&otp=012345"))
                .andExpect(method(HttpMethod.POST)).andExpect(header("authkey", "the-key"))
                .andRespond(withSuccess("{\"type\":\"success\"}", MediaType.APPLICATION_JSON));
        sms.sendCode("+919000000001", "012345");
        server.verify();
    }

    @Test
    void sendsNewsAboutAnOrder() {
        server.expect(requestTo("https://control.msg91.com/api/v5/flow")).andExpect(method(HttpMethod.POST))
                .andExpect(content().json("""
                        {"template_id":"order-template","recipients":[
                          {"mobiles":"919000000001","ORDER":"MK-1","NEWS":"is on its way"}]}"""))
                .andRespond(withSuccess("{\"type\":\"success\"}", MediaType.APPLICATION_JSON));
        sms.sendOrderUpdate("+919000000001", "MK-1", "is on its way");
        server.verify();
    }

    @Test
    void noticesAnErrorEvenWhenTheStatusIsFine() {
        server.expect(requestTo(org.hamcrest.Matchers.containsString("/otp")))
                .andRespond(withSuccess("{\"type\":\"error\",\"message\":\"no\"}", MediaType.APPLICATION_JSON));
        assertThatThrownBy(() -> sms.sendCode("+919000000001", "012345")).isInstanceOf(SmsFailedException.class);
        server.reset();
        server.expect(requestTo(org.hamcrest.Matchers.containsString("/otp"))).andRespond(withStatus(HttpStatus.UNAUTHORIZED));
        assertThatThrownBy(() -> sms.sendCode("+919000000001", "012345")).isInstanceOf(SmsFailedException.class);
    }

    @Test
    void refusesToStartWithoutItsKeys() {
        assertThatThrownBy(() -> new Msg91Sms(new AppProperties.Sms("msg91", "", "", ""), RestClient.builder()))
                .hasMessageContaining("MSG91_AUTH_KEY");
    }
}
