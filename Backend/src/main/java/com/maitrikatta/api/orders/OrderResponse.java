package com.maitrikatta.api.orders;

import com.maitrikatta.api.payment.PaymentStatus;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OrderResponse(
        String orderNumber,
        OrderStatus status,
        Instant placedAt,
        Instant scheduledFor,
        int estimatedMinutes,
        List<QuoteResponse.Line> items,
        long subtotalPaise,
        String promoCode,
        long discountPaise,
        long moneyOffPaise,
        String moneyOffReason,
        BigDecimal distanceKm,
        long deliveryFeePaise,
        BigDecimal gstRatePercent,
        long gstPaise,
        long totalPaise,
        PaymentStatus codPaymentStatus,
        String changeReason,
        String cancelReason,
        boolean cancelledByCustomer,
        long cancellationFeePaise,
        String customerName,
        String customerPhone,
        String deliveryAddress,
        String notes,
        List<StatusChange> statusHistory,
        ReviewResponse review) {

    /** For the kitchen, which has no need to know where the customer lives. */
    OrderResponse withoutContact() {
        return new OrderResponse(orderNumber, status, placedAt, scheduledFor, estimatedMinutes, items, subtotalPaise,
                promoCode, discountPaise, moneyOffPaise, moneyOffReason, null, deliveryFeePaise, gstRatePercent,
                gstPaise, totalPaise, codPaymentStatus, changeReason, cancelReason, cancelledByCustomer,
                cancellationFeePaise, customerName, "", "", notes, statusHistory, review);
    }

    public record StatusChange(OrderStatus status, Instant at) {
    }

    /** Null on the order until the customer has rated it. */
    public record ReviewResponse(int rating, String comment) {
    }
}
