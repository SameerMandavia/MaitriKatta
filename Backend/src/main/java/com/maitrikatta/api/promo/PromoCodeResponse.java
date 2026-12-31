package com.maitrikatta.api.promo;

import java.math.BigDecimal;
import java.time.Instant;

public record PromoCodeResponse(Long id, String code, DiscountType discountType, BigDecimal percentOff,
                                Long flatOffPaise, long minOrderPaise, Integer usageLimit, int usedCount,
                                Instant expiresAt, boolean active) {
}
