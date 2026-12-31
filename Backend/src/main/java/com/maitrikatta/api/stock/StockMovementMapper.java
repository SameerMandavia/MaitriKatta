package com.maitrikatta.api.stock;

final class StockMovementMapper {

    private StockMovementMapper() {
    }

    static StockMovementResponse toResponse(StockMovement movement) {
        return new StockMovementResponse(movement.getId(), movement.getDish().getId(), movement.getDish().getName(),
                movement.getQuantityChange(), movement.getQuantityAfter(), movement.getReason(),
                movement.getChangedBy() == null ? null : movement.getChangedBy().getName(),
                movement.getNote(), movement.getOrderId(), movement.getCreatedAt());
    }
}
