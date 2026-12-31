package com.maitrikatta.api.push;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withException;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;

import com.maitrikatta.api.config.AppProperties;
import com.nimbusds.jose.crypto.ECDSAVerifier;
import com.nimbusds.jose.jwk.Curve;
import com.nimbusds.jose.jwk.ECKey;
import com.nimbusds.jose.jwk.gen.ECKeyGenerator;
import com.nimbusds.jose.util.Base64URL;
import com.nimbusds.jwt.SignedJWT;
import java.io.IOException;
import java.net.URI;
import java.time.Instant;
import java.util.Date;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

class PushSenderTest {

    private static final String ENDPOINT = "https://fcm.googleapis.com/fcm/send/device-1";

    private final ECKey key = newKey();
    private final PushKeys keys = new PushKeys(config(key, key, "mailto:owner@example.com"));
    private final RestClient.Builder builder = RestClient.builder();
    private final MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
    private final PushSender sender = new PushSender(keys, builder);

    @Test
    void theSignatureNamesTheServiceTheContactAndAnEnd() throws Exception {
        Instant now = Instant.parse("2027-01-04T06:30:00Z");
        String header = keys.authorization(URI.create(ENDPOINT), now);
        assertThat(header).startsWith("vapid t=").endsWith(", k=" + publicKey(key));
        SignedJWT jwt = SignedJWT.parse(header.substring(8, header.indexOf(',')));
        assertThat(jwt.verify(new ECDSAVerifier(key.toPublicJWK()))).isTrue();
        assertThat(jwt.getHeader().getAlgorithm().getName()).isEqualTo("ES256");
        assertThat(jwt.getJWTClaimsSet().getAudience()).containsExactly("https://fcm.googleapis.com");
        assertThat(jwt.getJWTClaimsSet().getSubject()).isEqualTo("mailto:owner@example.com");
        assertThat(jwt.getJWTClaimsSet().getExpirationTime())
                .isAfter(Date.from(now)).isBefore(Date.from(now.plusSeconds(24 * 3600)));
    }

    @Test
    void wrongKeysStopTheStartWithoutShowingThem() {
        assertThatThrownBy(() -> new PushKeys(config(key, newKey(), "mailto:owner@example.com")))
                .isInstanceOf(IllegalStateException.class).hasNoCause()
                .hasMessageNotContaining(publicKey(key));
        assertThatThrownBy(() -> new PushKeys(new AppProperties.Push("nonsense", "", "mailto:owner@example.com")))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> new PushKeys(config(key, key, "owner@example.com")))
                .hasMessageContaining("PUSH_CONTACT");
        assertThat(new PushKeys(new AppProperties.Push("", "", "")).isOn()).isFalse();
    }

    @ParameterizedTest
    @CsvSource({"201,true", "404,false", "410,false", "429,true", "500,true"})
    void onlyAnEndedSubscriptionIsForgotten(int status, boolean kept) {
        server.expect(requestTo(ENDPOINT)).andExpect(method(HttpMethod.POST)).andExpect(header("TTL", "3600"))
                .andExpect(header("Urgency", "high")).andExpect(header("Topic", "orders"))
                .andExpect(header("Content-Length", "0"))
                .andRespond(withStatus(HttpStatus.valueOf(status)));
        assertThat(sender.wake(ENDPOINT)).isEqualTo(kept);
        server.verify();
    }

    @Test
    void aServiceThatCannotBeReachedIsTriedAgainNextTime() {
        server.expect(requestTo(ENDPOINT)).andRespond(withException(new IOException("down")));
        assertThat(sender.wake(ENDPOINT)).isTrue();
    }

    @ParameterizedTest
    @CsvSource({"https://fcm.googleapis.com/fcm/send/a,true",
            "https://updates.push.services.mozilla.com/wpush/v2/a,true",
            "https://web.push.apple.com/a,true",
            "https://wns2-pn1p.notify.windows.com/w/?token=a,true",
            "http://fcm.googleapis.com/a,false",
            "https://fcm.googleapis.com:8080/a,false",
            "https://fcm.googleapis.com@localhost/a,false",
            "https://fcm.googleapis.com.example.com/a,false",
            "https://localhost/a,false",
            "https://169.254.169.254/latest,false",
            "not an address,false"})
    void onlyPushServicesAreCalled(String endpoint, boolean allowed) {
        assertThat(PushSender.isPushService(endpoint)).isEqualTo(allowed);
    }

    private static ECKey newKey() {
        try {
            return new ECKeyGenerator(Curve.P_256).generate();
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private static AppProperties.Push config(ECKey publicOne, ECKey privateOne, String contact) {
        return new AppProperties.Push(publicKey(publicOne), privateOne.getD().toString(), contact);
    }

    static String publicKey(ECKey key) {
        byte[] point = new byte[65];
        point[0] = 4;
        System.arraycopy(key.getX().decode(), 0, point, 1, 32);
        System.arraycopy(key.getY().decode(), 0, point, 33, 32);
        return Base64URL.encode(point).toString();
    }
}
