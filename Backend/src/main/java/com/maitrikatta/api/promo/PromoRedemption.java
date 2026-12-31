package com.maitrikatta.api.promo;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import org.hibernate.annotations.CreationTimestamp;

@Entity
@Table(name = "promo_redemptions")
public class PromoRedemption {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long promoCodeId;
    private Long orderId;
    private Long userId;
    private long discountPaise;

    @CreationTimestamp
    private Instant createdAt;

    protected PromoRedemption() {
    }

    PromoRedemption(Long promoCodeId, Long orderId, Long userId, long discountPaise) {
        this.promoCodeId = promoCodeId;
        this.orderId = orderId;
        this.userId = userId;
        this.discountPaise = discountPaise;
    }
}
