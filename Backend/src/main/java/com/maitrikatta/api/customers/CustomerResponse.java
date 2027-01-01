package com.maitrikatta.api.customers;

import java.time.Instant;

/** {@code orders} counts all but cancelled ones; {@code spentPaise} adds up the delivered ones. */
public record CustomerResponse(Long id, String name, String maskedPhone, Instant joinedAt, long orders,
                               long cancelledOrders, long spentPaise, Instant lastOrderAt, boolean blocked,
                               String blockedReason) {
}
