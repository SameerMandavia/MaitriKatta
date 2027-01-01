package com.maitrikatta.api.sms;

import com.maitrikatta.api.common.ApiException;
import com.maitrikatta.api.config.AppProperties;
import com.maitrikatta.api.security.RateLimiter;
import com.maitrikatta.api.security.RateLimiter.Limit;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.HexFormat;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

/** One-time codes that prove that somebody has the phone with a number. Numbers are given as +91XXXXXXXXXX. */
@Service
public class PhoneCodes {

    private static final Duration VALID = Duration.ofMinutes(10);
    private static final int MOST_ATTEMPTS = 5;

    public enum Purpose {
        SIGN_UP, PASSWORD_RESET
    }

    private final JdbcClient jdbc;
    private final SmsSender sms;
    private final RateLimiter rateLimiter;
    private final Clock clock;
    private final SecretKeySpec key;
    private final SecureRandom random = new SecureRandom();

    PhoneCodes(JdbcClient jdbc, SmsSender sms, RateLimiter rateLimiter, Clock clock, AppProperties properties) {
        this.jdbc = jdbc;
        this.sms = sms;
        this.rateLimiter = rateLimiter;
        this.clock = clock;
        this.key = new SecretKeySpec(properties.jwt().secret().getBytes(StandardCharsets.UTF_8), "HmacSHA256");
    }

    public boolean isOn() {
        return sms.isOn();
    }

    /** Asked before it is known whether the number has an account, so that the answer does not tell. */
    public void checkLimits(String phone) {
        rateLimiter.check(Limit.CODE_AGAIN_PER_PHONE, phone);
        rateLimiter.check(Limit.CODE_PER_PHONE, phone);
    }

    /** Replaces an earlier code. Every message costs money, so there is a limit for everybody together too. */
    public void send(String phone, Purpose purpose) {
        rateLimiter.check(Limit.CODE_TOTAL, purpose.name());
        sms.sendCode(phone, create(phone, purpose));
    }

    /** Replaces an earlier code, without sending it. Whoever gets it must have proven the number in another way. */
    public String create(String phone, Purpose purpose) {
        String code = "%06d".formatted(random.nextInt(1_000_000));
        jdbc.sql("""
                        INSERT INTO phone_codes (phone, purpose, code_hash, expires_at)
                        VALUES (:phone, :purpose, :hash, :expires)
                        ON DUPLICATE KEY UPDATE code_hash = :hash, expires_at = :expires, attempts = 0
                        """)
                .param("phone", phone).param("purpose", purpose.name()).param("hash", hash(phone, purpose, code))
                .param("expires", now().plus(VALID)).update();
        jdbc.sql("DELETE FROM phone_codes WHERE expires_at < :now").param("now", now()).update();
        return code;
    }

    /**
     * Uses up the code, or fails. An attempt is counted before the code is compared, so guesses at the same moment
     * cannot get around the limit. Do not call this in a transaction, whose rollback would forget the attempt.
     */
    public void use(String phone, Purpose purpose, String code) {
        String entered = code == null ? "" : code.replaceAll("\\s", "");
        if (entered.isEmpty()) {
            throw wrong("Enter the 6-digit code.");
        }
        int allowed = jdbc.sql("UPDATE phone_codes SET attempts = attempts + 1 WHERE phone = :phone AND purpose = :purpose "
                        + "AND attempts < :most AND expires_at > :now")
                .param("phone", phone).param("purpose", purpose.name()).param("most", MOST_ATTEMPTS).param("now", now())
                .update();
        if (allowed == 0) {
            throw wrong("This code no longer works. Ask for a new one.");
        }
        int right = jdbc.sql("DELETE FROM phone_codes WHERE phone = :phone AND purpose = :purpose AND code_hash = :hash")
                .param("phone", phone).param("purpose", purpose.name()).param("hash", hash(phone, purpose, entered))
                .update();
        if (right == 0) {
            throw wrong("This code is not right. Check it and try again.");
        }
    }

    public void forget(String phone) {
        jdbc.sql("DELETE FROM phone_codes WHERE phone = :phone").param("phone", phone).update();
    }

    /** With a key, as anybody could try a million codes against a plain hash. */
    private String hash(String phone, Purpose purpose, String code) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(key);
            return HexFormat.of().formatHex(mac.doFinal((phone + purpose + code).getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    private LocalDateTime now() {
        return LocalDateTime.ofInstant(clock.instant(), ZoneOffset.UTC);
    }

    private static ApiException wrong(String message) {
        return ApiException.validation(Map.of("code", message));
    }
}
