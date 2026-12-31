package com.maitrikatta.api.promo;

import com.maitrikatta.api.common.Money;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Optional;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "promo_codes")
public class PromoCode {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String code;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private DiscountType discountType;

    private BigDecimal percentOff;
    private Long flatOffPaise;
    private long minOrderPaise;
    private Integer usageLimit;
    private int usedCount;
    private Instant expiresAt;
    private boolean active;

    @Version
    private long version;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    protected PromoCode() {
    }

    /** The code itself never changes, because past orders refer to it. */
    PromoCode(String code) {
        this.code = code;
    }

    void update(PromoCodeRequest request) {
        discountType = request.discountType();
        percentOff = request.percentOff();
        flatOffPaise = request.flatOffPaise();
        minOrderPaise = request.minOrderPaise();
        usageLimit = request.usageLimit();
        expiresAt = request.expiresAt();
        active = request.active();
    }

    void setActive(boolean active) {
        this.active = active;
    }

    /** Why this code cannot be used on an order now, as a message for the customer. Empty when it can. */
    public Optional<String> problemFor(long subtotalPaise, Instant now) {
        if (!active) {
            return Optional.of("This promo code is not valid.");
        }
        if (expiresAt != null && !now.isBefore(expiresAt)) {
            return Optional.of("This promo code has expired.");
        }
        if (usageLimit != null && usedCount >= usageLimit) {
            return Optional.of("This promo code has been fully used.");
        }
        if (subtotalPaise < minOrderPaise) {
            return Optional.of("This promo code needs dishes worth at least " + Money.format(minOrderPaise) + ".");
        }
        return Optional.empty();
    }

    /** Never more than the subtotal, so a promo code cannot pay for delivery. */
    public long discountFor(long subtotalPaise) {
        long discount = discountType == DiscountType.PERCENT
                ? Money.percentOf(subtotalPaise, percentOff) : flatOffPaise;
        return Math.min(discount, subtotalPaise);
    }

    void countUse() {
        usedCount++;
    }

    void giveBackUse() {
        usedCount--;
    }

    public Long getId() {
        return id;
    }

    public String getCode() {
        return code;
    }

    DiscountType getDiscountType() {
        return discountType;
    }

    BigDecimal getPercentOff() {
        return percentOff;
    }

    Long getFlatOffPaise() {
        return flatOffPaise;
    }

    long getMinOrderPaise() {
        return minOrderPaise;
    }

    Integer getUsageLimit() {
        return usageLimit;
    }

    int getUsedCount() {
        return usedCount;
    }

    Instant getExpiresAt() {
        return expiresAt;
    }

    boolean isActive() {
        return active;
    }
}
