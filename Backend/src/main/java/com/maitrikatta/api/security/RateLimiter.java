package com.maitrikatta.api.security;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.maitrikatta.api.common.RateLimitedException;
import io.github.bucket4j.Bucket;
import io.github.bucket4j.ConsumptionProbe;
import java.time.Duration;
import java.util.concurrent.TimeUnit;
import org.springframework.stereotype.Component;

/** In-memory limits. Correct for one backend instance; several instances would need a shared store. */
@Component
public class RateLimiter {

    public enum Limit {
        LOGIN_PER_IP(20, Duration.ofMinutes(5)),
        /** Slows password guessing against one account, even from many addresses. */
        LOGIN_PER_ACCOUNT(10, Duration.ofMinutes(5)),
        SIGNUP_PER_IP(10, Duration.ofHours(1)),
        CONTACT_PER_IP(5, Duration.ofHours(1)),
        QUOTE_PER_USER(60, Duration.ofMinutes(10)),
        /** Stops people from guessing promo codes. */
        PROMO_PER_USER(20, Duration.ofMinutes(10)),
        ORDER_PER_USER(10, Duration.ofMinutes(10)),
        /** Deleting an account asks for the password, so this slows guessing too. */
        DELETE_PER_USER(5, Duration.ofMinutes(10)),
        /** Changes to staff accounts ask for the admin's own password. */
        STAFF_PASSWORD_PER_USER(10, Duration.ofMinutes(10)),
        /** Whoever gets here knows the password already, so guessing the code must take years. */
        TWO_STEP_PER_USER(10, Duration.ofHours(1)),
        CODE_AGAIN_PER_PHONE(1, Duration.ofSeconds(30)),
        CODE_PER_PHONE(5, Duration.ofHours(1)),
        CODE_PER_IP(20, Duration.ofHours(1)),
        /** The most codes that somebody can make the restaurant pay for. Counted apart, so that sign-ups never block resets. */
        CODE_TOTAL(200, Duration.ofHours(1)),
        RESET_PER_IP(20, Duration.ofHours(1)),
        PROBLEM_PER_IP(20, Duration.ofHours(1));

        private final int attempts;
        private final Duration window;

        Limit(int attempts, Duration window) {
            this.attempts = attempts;
            this.window = window;
        }
    }

    private record Key(Limit limit, String subject) {
    }

    // Entries outlive the longest window, so eviction never resets a limit early.
    private final Cache<Key, Bucket> buckets = Caffeine.newBuilder()
            .maximumSize(100_000)
            .expireAfterAccess(Duration.ofHours(1))
            .build();

    /** Uses one attempt, or throws {@link RateLimitedException} when none are left. */
    public void check(Limit limit, String subject) {
        ConsumptionProbe probe = buckets.get(new Key(limit, subject), key -> newBucket(limit))
                .tryConsumeAndReturnRemaining(1);
        if (!probe.isConsumed()) {
            throw new RateLimitedException(TimeUnit.NANOSECONDS.toSeconds(probe.getNanosToWaitForRefill()) + 1);
        }
    }

    private static Bucket newBucket(Limit limit) {
        return Bucket.builder()
                .addLimit(bandwidth -> bandwidth.capacity(limit.attempts).refillGreedy(limit.attempts, limit.window))
                .build();
    }
}
