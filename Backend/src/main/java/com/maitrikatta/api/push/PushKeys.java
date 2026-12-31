package com.maitrikatta.api.push;

import com.maitrikatta.api.config.AppProperties;
import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JOSEObjectType;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.ECDSASigner;
import com.nimbusds.jose.crypto.ECDSAVerifier;
import com.nimbusds.jose.jwk.Curve;
import com.nimbusds.jose.jwk.ECKey;
import com.nimbusds.jose.util.Base64URL;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import java.net.URI;
import java.time.Duration;
import java.time.Instant;
import java.util.Arrays;
import java.util.Date;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

/** Signs messages to the push services, which only take them from the holder of the key a browser subscribed with. */
@Component
class PushKeys {

    private static final Duration VALID_FOR = Duration.ofHours(12); // the services allow at most 24

    private final String publicKey;
    private final String contact;
    private final ECKey key;

    @Autowired
    PushKeys(AppProperties properties) {
        this(properties.push());
    }

    PushKeys(AppProperties.Push config) {
        this.publicKey = config.publicKey();
        this.contact = config.contact();
        if (!config.isOn()) {
            this.key = null;
            return;
        }
        if (!contact.startsWith("mailto:") && !contact.startsWith("https://")) {
            throw new IllegalStateException("PUSH_CONTACT must start with mailto: or https://");
        }
        try {
            byte[] point = new Base64URL(publicKey).decode(); // 4, then 32 bytes for x and 32 for y
            if (point.length != 65 || point[0] != 4) {
                throw new IllegalArgumentException("not a P-256 key");
            }
            this.key = new ECKey.Builder(Curve.P_256, Base64URL.encode(Arrays.copyOfRange(point, 1, 33)),
                    Base64URL.encode(Arrays.copyOfRange(point, 33, 65)))
                    .d(new Base64URL(config.privateKey())).build();
            if (!sign("https://example.com", Instant.now()).verify(new ECDSAVerifier(key.toPublicJWK()))) {
                throw new IllegalArgumentException("the keys do not belong together");
            }
        } catch (JOSEException | RuntimeException e) {
            // Without the cause, because its message could contain the private key
            throw new IllegalStateException("PUSH_PUBLIC_KEY and PUSH_PRIVATE_KEY are not a pair of VAPID keys");
        }
    }

    boolean isOn() {
        return key != null;
    }

    /** What browsers need to subscribe, or null when alerts are off. */
    String publicKey() {
        return isOn() ? publicKey : null;
    }

    String authorization(URI endpoint, Instant now) {
        try {
            String service = endpoint.getScheme() + "://" + endpoint.getRawAuthority();
            return "vapid t=" + sign(service, now).serialize() + ", k=" + publicKey;
        } catch (JOSEException e) {
            throw new IllegalStateException("Signing failed", e);
        }
    }

    private SignedJWT sign(String audience, Instant now) throws JOSEException {
        SignedJWT jwt = new SignedJWT(new JWSHeader.Builder(JWSAlgorithm.ES256).type(JOSEObjectType.JWT).build(),
                new JWTClaimsSet.Builder().audience(audience).subject(contact)
                        .expirationTime(Date.from(now.plus(VALID_FOR))).build());
        jwt.sign(new ECDSASigner(key));
        return jwt;
    }
}
