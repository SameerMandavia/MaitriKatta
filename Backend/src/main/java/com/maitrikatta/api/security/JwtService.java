package com.maitrikatta.api.security;

import com.maitrikatta.api.config.AppProperties;
import com.maitrikatta.api.user.User;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Optional;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

    private static final String TOKEN_VERSION = "ver";

    private final AppProperties.Jwt config;
    private final JwtEncoder encoder;
    private final JwtDecoder decoder;

    public JwtService(AppProperties properties) {
        this.config = properties.jwt();
        SecretKey key = new SecretKeySpec(config.secret().getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        this.encoder = new NimbusJwtEncoder(new ImmutableSecret<>(key));
        this.decoder = NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
    }

    /** What a valid token says. The role is deliberately absent: it is read from the database. */
    public record TokenClaims(Long userId, int tokenVersion) {
    }

    public String issue(User user) {
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(user.getId().toString())
                .claim(TOKEN_VERSION, user.getTokenVersion())
                .issuedAt(now)
                .expiresAt(now.plus(config.ttl()))
                .build();
        return encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
                .getTokenValue();
    }

    /** Empty when the token is malformed, expired or not signed by us. */
    public Optional<TokenClaims> verify(String token) {
        try {
            Jwt jwt = decoder.decode(token);
            Number version = jwt.getClaim(TOKEN_VERSION);
            return Optional.of(new TokenClaims(Long.valueOf(jwt.getSubject()), version.intValue()));
        } catch (JwtException e) {
            return Optional.empty();
        }
    }
}
