package com.maitrikatta.api.orders;

import com.maitrikatta.api.common.PhoneNumbers;

final class OrderMapper {

    private OrderMapper() {
    }

    static OrderResponse toResponse(CustomerOrder order) {
        return toResponse(order, order.getCustomerPhone());
    }

    static OrderResponse toListResponse(CustomerOrder order) {
        return toResponse(order, PhoneNumbers.mask(order.getCustomerPhone()));
    }

    private static OrderResponse toResponse(CustomerOrder order, String phone) {
        return new OrderResponse(order.getOrderNumber(), order.getStatus(), order.getPlacedAt(),
                order.getScheduledFor(), order.getEstimatedMinutes(),
                order.getItems().stream().map(OrderItem::toLine).toList(),
                order.getSubtotalPaise(), order.getPromoCode(), order.getDiscountPaise(),
                order.getMoneyOffPaise(), order.getMoneyOffReason(), order.getDistanceKm(),
                order.getDeliveryFeePaise(), order.getGstRate(), order.getGstPaise(), order.getTotalPaise(),
                order.cashPayment().getStatus(), order.getChangeReason(), order.getCancelReason(), order.isCancelledByCustomer(),
                order.getCancellationFeePaise(),
                order.getCustomerName(), phone, order.getDeliveryAddress(), order.getNotes(),
                order.getStatusHistory().stream()
                        .map(h -> new OrderResponse.StatusChange(h.getToStatus(), h.getCreatedAt())).toList(),
                order.getReview().map(r -> new OrderResponse.ReviewResponse(r.getRating(), r.getComment()))
                        .orElse(null));
    }
}
