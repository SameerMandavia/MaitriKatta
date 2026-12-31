package com.maitrikatta.api.orders;

import com.maitrikatta.api.delivery.GeoPoint;
import com.maitrikatta.api.payment.Payment;
import com.maitrikatta.api.payment.PaymentType;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

/** A placed order. Names, prices and fees are snapshots, so later menu or settings changes do not affect it. */
@Entity
@Table(name = "orders")
public class CustomerOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String orderNumber;
    private Long userId;
    private String idempotencyKey;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private OrderStatus status;

    private String customerName;
    private String customerPhone;
    private String deliveryAddress;
    private BigDecimal deliveryLatitude;
    private BigDecimal deliveryLongitude;
    private BigDecimal distanceKm;
    private String notes;
    private long subtotalPaise;
    private long discountPaise;
    private long deliveryFeePaise;
    private BigDecimal gstRate;
    private long gstPaise;
    private long totalPaise;
    private String promoCode;
    private int estimatedMinutes;
    private Instant scheduledFor;
    private Instant placedAt;
    private Instant deliveredAt;
    private Instant cancelledAt;
    private Long cancelledBy;
    private String cancelReason;
    private long cancellationFeePaise;

    @Version
    private long version;

    @UpdateTimestamp
    private Instant updatedAt;

    @OneToMany(mappedBy = "order", cascade = CascadeType.PERSIST)
    @OrderBy("id")
    private List<OrderItem> items = new ArrayList<>();

    @OneToMany(mappedBy = "order", cascade = CascadeType.PERSIST)
    @OrderBy("id")
    private List<Payment> payments = new ArrayList<>();

    @OneToMany(mappedBy = "order", cascade = CascadeType.PERSIST)
    @OrderBy("id")
    private List<OrderStatusHistory> statusHistory = new ArrayList<>();

    /** Empty until the customer has written one. */
    @OneToMany(mappedBy = "order", cascade = CascadeType.PERSIST)
    @OrderBy("id")
    private List<Review> reviews = new ArrayList<>();

    protected CustomerOrder() {
    }

    /** Creates the order with its items, first status entry and pending cash payment. */
    static CustomerOrder place(String orderNumber, Long userId, String idempotencyKey, Contact contact,
                               GeoPoint location, QuoteResponse quote, Instant scheduledFor, Instant now) {
        CustomerOrder order = new CustomerOrder();
        order.orderNumber = orderNumber;
        order.userId = userId;
        order.idempotencyKey = idempotencyKey;
        order.status = OrderStatus.PLACED;
        order.customerName = contact.name();
        order.customerPhone = contact.phone();
        order.deliveryAddress = contact.address();
        order.notes = contact.notes();
        order.deliveryLatitude = location.latitude();
        order.deliveryLongitude = location.longitude();
        order.distanceKm = quote.distanceKm();
        order.subtotalPaise = quote.subtotalPaise();
        order.discountPaise = quote.discountPaise();
        order.deliveryFeePaise = quote.deliveryFeePaise();
        order.gstRate = quote.gstRatePercent();
        order.gstPaise = quote.gstPaise();
        order.totalPaise = quote.totalPaise();
        order.promoCode = quote.promoCode();
        order.estimatedMinutes = quote.estimatedDeliveryMinutes();
        order.scheduledFor = scheduledFor;
        order.placedAt = now;
        quote.items().forEach(line -> order.items.add(new OrderItem(order, line)));
        order.payments.add(Payment.cashOnDelivery(order, quote.totalPaise()));
        order.statusHistory.add(new OrderStatusHistory(order, null, OrderStatus.PLACED, userId, now));
        return order;
    }

    /** The caller has checked that this is the next status. */
    void moveTo(OrderStatus to, Long adminId, Instant now) {
        statusHistory.add(new OrderStatusHistory(this, status, to, adminId, now));
        status = to;
        if (to == OrderStatus.DELIVERED) {
            deliveredAt = now;
        }
    }

    void cancel(String reason, Long userId, Instant now) {
        moveTo(OrderStatus.CANCELLED, userId, now);
        cancelledAt = now;
        cancelledBy = userId;
        cancelReason = reason;
        cashPayment().fail();
    }

    /** Writes the review of this order, or changes it. */
    void review(int rating, String comment) {
        if (reviews.isEmpty()) {
            reviews.add(new Review(this, userId));
        }
        reviews.get(0).write(rating, comment);
    }

    Optional<Review> getReview() {
        return reviews.stream().findFirst();
    }

    /** The cash due on delivery. Every order has it. */
    Payment cashPayment() {
        return payments.stream().filter(payment -> payment.getType() == PaymentType.FOOD_COD).findFirst()
                .orElseThrow();
    }

    record Contact(String name, String phone, String address, String notes) {
    }

    boolean belongsTo(Long customerId) {
        return userId.equals(customerId);
    }

    public Long getId() {
        return id;
    }

    String getOrderNumber() {
        return orderNumber;
    }

    Long getUserId() {
        return userId;
    }

    OrderStatus getStatus() {
        return status;
    }

    String getCustomerName() {
        return customerName;
    }

    String getCustomerPhone() {
        return customerPhone;
    }

    String getDeliveryAddress() {
        return deliveryAddress;
    }

    BigDecimal getDistanceKm() {
        return distanceKm;
    }

    String getNotes() {
        return notes;
    }

    long getSubtotalPaise() {
        return subtotalPaise;
    }

    long getDiscountPaise() {
        return discountPaise;
    }

    long getDeliveryFeePaise() {
        return deliveryFeePaise;
    }

    BigDecimal getGstRate() {
        return gstRate;
    }

    long getGstPaise() {
        return gstPaise;
    }

    long getTotalPaise() {
        return totalPaise;
    }

    String getPromoCode() {
        return promoCode;
    }

    int getEstimatedMinutes() {
        return estimatedMinutes;
    }

    Instant getScheduledFor() {
        return scheduledFor;
    }

    Instant getPlacedAt() {
        return placedAt;
    }

    String getCancelReason() {
        return cancelReason;
    }

    boolean isCancelledByCustomer() {
        return userId.equals(cancelledBy);
    }

    long getCancellationFeePaise() {
        return cancellationFeePaise;
    }

    List<OrderItem> getItems() {
        return items;
    }

    List<OrderStatusHistory> getStatusHistory() {
        return statusHistory;
    }
}
