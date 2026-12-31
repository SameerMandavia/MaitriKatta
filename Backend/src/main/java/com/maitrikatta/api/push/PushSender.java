package com.maitrikatta.api.push;

import java.net.URI;
import java.net.URISyntaxException;
import java.net.http.HttpClient;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/** Wakes up a browser. The message is empty: the dashboard asks us what happened, so push services learn nothing. */
@Component
class PushSender {

    private static final Logger log = LoggerFactory.getLogger(PushSender.class);

    /** The push services of Chrome, Firefox, Safari and Edge. Staff must not make this server call other addresses. */
    private static final List<String> SERVICES = List.of("fcm.googleapis.com", ".push.services.mozilla.com",
            ".push.apple.com", ".notify.windows.com");
    private static final Duration WORTH_KNOWING = Duration.ofHours(1);

    private final RestClient client;
    private final PushKeys keys;

    @Autowired
    PushSender(PushKeys keys) {
        this(keys, clientWithTimeouts());
    }

    PushSender(PushKeys keys, RestClient.Builder client) {
        this.keys = keys;
        this.client = client.build();
    }

    private static RestClient.Builder clientWithTimeouts() {
        var factory = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build());
        factory.setReadTimeout(Duration.ofSeconds(5));
        return RestClient.builder().requestFactory(factory);
    }

    static boolean isPushService(String endpoint) {
        try {
            URI uri = new URI(endpoint);
            String host = uri.getHost();
            return "https".equals(uri.getScheme()) && host != null && uri.getPort() == -1 && uri.getUserInfo() == null
                    && SERVICES.stream().anyMatch(name -> name.startsWith(".") ? host.endsWith(name) : host.equals(name));
        } catch (URISyntaxException e) {
            return false;
        }
    }

    /** Returns false when the browser has ended this subscription, so that it can be forgotten. */
    boolean wake(String endpoint) {
        try {
            URI uri = URI.create(endpoint);
            int status = client.post().uri(uri)
                    .header(HttpHeaders.AUTHORIZATION, keys.authorization(uri, Instant.now()))
                    .header("TTL", String.valueOf(WORTH_KNOWING.toSeconds()))
                    .header("Urgency", "high")
                    .header("Topic", "orders") // a phone that was off gets one message, not twenty
                    .contentLength(0)
                    .exchange((request, response) -> response.getStatusCode().value());
            if (status == 404 || status == 410) {
                return false;
            }
            if (status >= 300) {
                log.warn("A push service refused an alert with status {}", status);
            }
        } catch (RestClientException e) {
            // The address identifies a person's browser, so only the type is logged
            log.warn("An alert could not be sent: {}", e.getClass().getSimpleName());
        }
        return true;
    }
}
