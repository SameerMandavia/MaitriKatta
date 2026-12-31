package com.maitrikatta.api.sms;

import com.maitrikatta.api.config.AppProperties;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/** MSG91, an Indian provider. The words of the messages are templates in its dashboard, as Indian rules (DLT) ask. */
@Component
@ConditionalOnProperty(name = "app.sms.provider", havingValue = "msg91")
class Msg91Sms implements SmsSender {

    private static final Logger log = LoggerFactory.getLogger(Msg91Sms.class);

    private final RestClient client;
    private final AppProperties.Sms config;

    @Autowired
    Msg91Sms(AppProperties properties) {
        this(properties.sms(), clientWithTimeouts());
    }

    Msg91Sms(AppProperties.Sms config, RestClient.Builder client) {
        if (config.msg91AuthKey().isBlank() || config.msg91CodeTemplate().isBlank()) {
            throw new IllegalStateException("SMS_PROVIDER is msg91, so set MSG91_AUTH_KEY and MSG91_CODE_TEMPLATE_ID too.");
        }
        this.config = config;
        this.client = client.baseUrl("https://control.msg91.com/api/v5").defaultHeader("authkey", config.msg91AuthKey())
                .build();
    }

    private static RestClient.Builder clientWithTimeouts() {
        var factory = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build());
        factory.setReadTimeout(Duration.ofSeconds(8));
        return RestClient.builder().requestFactory(factory);
    }

    @Override
    public boolean isOn() {
        return true;
    }

    @Override
    public void sendCode(String phone, String code) {
        send(client.post().uri(uri -> uri.path("/otp").queryParam("template_id", config.msg91CodeTemplate())
                .queryParam("mobile", digits(phone)).queryParam("otp", code).build())
                .contentType(MediaType.APPLICATION_JSON).body(Map.of()));
    }

    @Override
    public void sendOrderUpdate(String phone, String orderNumber, String news) {
        if (config.msg91OrderTemplate().isBlank()) {
            return;
        }
        send(client.post().uri("/flow").contentType(MediaType.APPLICATION_JSON).body(Map.of(
                "template_id", config.msg91OrderTemplate(), "short_url", "0",
                "recipients", List.of(Map.of("mobiles", digits(phone), "ORDER", orderNumber, "NEWS", news)))));
    }

    /** MSG91 can answer 200 with an error inside. The logs get no numbers and no codes. */
    private static void send(RestClient.RequestHeadersSpec<?> request) {
        try {
            Map<?, ?> answer = request.retrieve().body(Map.class);
            if (answer != null && "success".equals(answer.get("type"))) {
                return;
            }
            log.warn("MSG91 refused a text message. Its dashboard shows why.");
        } catch (RestClientException e) {
            log.warn("A text message could not be sent: {}", e.getClass().getSimpleName());
        }
        throw new SmsFailedException();
    }

    /** With the country code but without the plus. */
    private static String digits(String phone) {
        return phone.substring(1);
    }
}
