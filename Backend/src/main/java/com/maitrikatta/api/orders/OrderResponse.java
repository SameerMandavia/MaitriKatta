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

    public record StatusChange(OrderStatus status, Instant at) {
    }

    /** Null on the order until the customer has rated it. */
    public record ReviewResponse(int rating, String comment) {
    }
}
