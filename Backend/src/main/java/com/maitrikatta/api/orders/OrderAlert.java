package com.maitrikatta.api.orders;

/** Something a customer did that the kitchen should hear about. Published within the transaction that does it. */
public record OrderAlert(Kind kind, String orderNumber, long totalPaise, int dishes) {

    public enum Kind {
        PLACED, CANCELLED
    }

    static OrderAlert of(Kind kind, OrderResponse order) {
        return new OrderAlert(kind, order.orderNumber(), order.totalPaise(),
                order.items().stream().mapToInt(QuoteResponse.Line::quantity).sum());
    }
}
