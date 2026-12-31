package com.maitrikatta.api.stock;

import java.time.Instant;

public record StockMovementResponse(Long id, Long dishId, String dishName, int quantityChange, int quantityAfter,
                                    StockReason reason, String changedBy, String note, Long orderId,
                                    Instant createdAt) {
}
