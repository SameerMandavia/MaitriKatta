package com.maitrikatta.api.twostep;

import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.config.AppProperties;
import com.maitrikatta.api.security.RateLimiter;
import com.maitrikatta.api.security.RateLimiter.Limit;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Arrays;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.OptionalLong;
import java.util.Set;
import java.util.stream.Stream;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The second step of an admin's login: a code from an authenticator app, or one of the recovery codes. The secrets are
 * stored encrypted with a key made from JWT_SECRET, so after a change of that only recovery codes still work.
 */
@Service
public class TwoStepService {

    private static final Logger log = LoggerFactory.getLogger(TwoStepService.class);
    private static final int SECRET_BYTES = 20;
    private static final int IV_BYTES = 12;
    private static final int RECOVERY_CODES = 8;
    /** Without letters and digits that look alike. */
    private static final String LETTERS = "ABCDEFGHJKMNPQRSTVWXYZ23456789";

    private final JdbcClient jdbc;
    private final RateLimiter rateLimiter;
    private final Clock clock;
    private final SecretKeySpec key;
    private final SecureRandom random = new SecureRandom();

    TwoStepService(JdbcClient jdbc, RateLimiter rateLimiter, Clock clock, AppProperties properties) {
        this.jdbc = jdbc;
        this.rateLimiter = rateLimiter;
        this.clock = clock;
        this.key = new SecretKeySpec(sha256("two-step:" + properties.jwt().secret()), "AES");
    }

    public boolean isOn(Long userId) {
        return usersWithIt().contains(userId);
    }

    public Set<Long> usersWithIt() {
        return Set.copyOf(jdbc.sql("SELECT user_id FROM two_step WHERE enabled_at IS NOT NULL").query(Long.class).list());
    }

    /** Checks the second step of a login whose password was right. Does nothing when this person has none. */
    public void check(Long userId, String code) {
        if (!isOn(userId)) {
            return;
        }
        if (code == null || code.isBlank()) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "CODE_NEEDED", "Enter the code from your authenticator app.");
        }
        rateLimiter.check(Limit.TWO_STEP_PER_USER, userId.toString());
        if (!useAppCode(userId, code, true) && !useRecoveryCode(userId, code)) {
            throw wrongCode();
        }
    }

    /** Starts over with a new secret, in the form that apps take. The login stays as it is until {@link #confirm}. */
    @Transactional
    public String prepare(Long userId) {
        if (isOn(userId)) {
            throw new ApiException(HttpStatus.CONFLICT, "TWO_STEP_ON", "Your account already has a second step.");
        }
        byte[] secret = new byte[SECRET_BYTES];
        random.nextBytes(secret);
        jdbc.sql("INSERT INTO two_step (user_id, secret) VALUES (:user, :secret) "
                        + "ON DUPLICATE KEY UPDATE secret = :secret, last_step = 0")
                .param("user", userId).param("secret", encrypt(secret)).update();
        return Totp.base32(secret);
    }

    /** Switches it on once the app gives the right code. Returns the recovery codes, which cannot be read again. */
    @Transactional
    public List<String> confirm(Long userId, String code) {
        rateLimiter.check(Limit.TWO_STEP_PER_USER, userId.toString());
        if (!useAppCode(userId, code, false)) {
            throw wrongCode();
        }
        jdbc.sql("UPDATE two_step SET enabled_at = :now WHERE user_id = :user").param("user", userId)
                .param("now", LocalDateTime.ofInstant(clock.instant(), ZoneOffset.UTC)).update();
        jdbc.sql("DELETE FROM recovery_codes WHERE user_id = :user").param("user", userId).update();
        List<String> codes = Stream.generate(this::newRecoveryCode).distinct().limit(RECOVERY_CODES).toList();
        codes.forEach(one -> jdbc.sql("INSERT INTO recovery_codes (user_id, code_hash) VALUES (:user, :hash)")
                .param("user", userId).param("hash", recoveryHash(one)).update());
        return codes;
    }

    /** Returns whether it was on. */
    @Transactional
    public boolean switchOff(Long userId) {
        boolean wasOn = isOn(userId);
        jdbc.sql("DELETE FROM recovery_codes WHERE user_id = :user").param("user", userId).update();
        jdbc.sql("DELETE FROM two_step WHERE user_id = :user").param("user", userId).update();
        return wasOn;
    }

    private boolean useAppCode(Long userId, String entered, boolean enabled) {
        String code = entered.replaceAll("\\s", "");
        Optional<byte[]> secret = jdbc.sql("SELECT secret FROM two_step WHERE user_id = :user AND (enabled_at IS NOT NULL) = :enabled")
                .param("user", userId).param("enabled", enabled).query(byte[].class).optional().flatMap(this::decrypt);
        OptionalLong step = secret.isEmpty() ? OptionalLong.empty() : Totp.stepOf(secret.get(), code, clock.instant());
        // Whoever looked over the shoulder cannot use the same code again
        return step.isPresent() && jdbc.sql("UPDATE two_step SET last_step = :step WHERE user_id = :user AND last_step < :step")
                .param("user", userId).param("step", step.getAsLong()).update() == 1;
    }

    private boolean useRecoveryCode(Long userId, String code) {
        return jdbc.sql("DELETE FROM recovery_codes WHERE user_id = :user AND code_hash = :hash")
                .param("user", userId).param("hash", recoveryHash(code)).update() == 1;
    }

    private String newRecoveryCode() {
        StringBuilder code = new StringBuilder();
        for (int i = 0; i < 12; i++) {
            code.append(i > 0 && i % 4 == 0 ? "-" : "").append(LETTERS.charAt(random.nextInt(LETTERS.length())));
        }
        return code.toString();
    }

    /** These codes are long and random, so a fast hash is enough. */
    private static String recoveryHash(String code) {
        return HexFormat.of().formatHex(sha256(code.toUpperCase(Locale.ROOT).replaceAll("[^A-Z0-9]", "")));
    }

    private byte[] encrypt(byte[] secret) {
        try {
            byte[] iv = new byte[IV_BYTES];
            random.nextBytes(iv);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, key, new GCMParameterSpec(128, iv));
            byte[] encrypted = cipher.doFinal(secret);
            byte[] all = Arrays.copyOf(iv, IV_BYTES + encrypted.length);
            System.arraycopy(encrypted, 0, all, IV_BYTES, encrypted.length);
            return all;
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    private Optional<byte[]> decrypt(byte[] all) {
        try {
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, all, 0, IV_BYTES));
            return Optional.of(cipher.doFinal(all, IV_BYTES, all.length - IV_BYTES));
        } catch (GeneralSecurityException e) {
            log.warn("A two-step secret cannot be read. Has JWT_SECRET changed? Recovery codes still work.");
            return Optional.empty();
        }
    }

    private static byte[] sha256(String text) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    private static ApiException wrongCode() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "WRONG_CODE",
                "This code is not right, or it was used before. Wait for the next one and try again.");
    }
}
