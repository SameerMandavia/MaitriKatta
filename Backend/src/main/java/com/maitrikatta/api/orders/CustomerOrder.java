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
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;
import java.util.stream.Collectors;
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
    /** Null when staff took the order by phone, for somebody without an account. */
    private Long userId;
    /** The admin who took the order by phone. Null when the customer placed it. */
    private Long takenBy;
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
    private long moneyOffPaise;
    private String moneyOffReason;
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
    private String changeReason;
    private Instant changedAt;

    @Version
    private long version;

    @UpdateTimestamp
    private Instant updatedAt;

    @OneToMany(mappedBy = "order", cascade = CascadeType.PERSIST, orphanRemoval = true)
    @OrderBy("id")
    private List<OrderItem> items = new ArrayList<>();

    @OneToMany(mappedBy = "order", cascade = CascadeType.PERSIST)
    @OrderBy("id")
    private List<Payment> payments = new ArrayList<>();

    @OneToMany(mappedBy = "order", cascade = CascadeType.PERSIST, orphanRemoval = true)
    @OrderBy("id")
    private List<OrderStatusHistory> statusHistory = new ArrayList<>();

    @OneToMany(mappedBy = "order", cascade = CascadeType.PERSIST)
    @OrderBy("id")
    private List<OrderNote> staffNotes = new ArrayList<>();

    /** Empty until the customer has written one. */
    @OneToMany(mappedBy = "order", cascade = CascadeType.PERSIST)
    @OrderBy("id")
    private List<Review> reviews = new ArrayList<>();

    protected CustomerOrder() {
    }

    /** Creates the order with its items, first status entry and pending cash payment. */
    static CustomerOrder place(String orderNumber, Long userId, Long takenBy, String idempotencyKey,
                               Contact contact, GeoPoint location, QuoteResponse quote, Instant scheduledFor,
                               Instant now) {
        CustomerOrder order = new CustomerOrder();
        order.orderNumber = orderNumber;
        order.userId = userId;
        order.takenBy = takenBy;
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
        order.statusHistory.add(new OrderStatusHistory(order, null, OrderStatus.PLACED,
                takenBy == null ? userId : takenBy, now));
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

    /** The caller has checked that {@code to} is the status before this one, and that no cash was collected. */
    void undoLastStep(OrderStatus to) {
        statusHistory.remove(statusHistory.size() - 1);
        status = to;
        deliveredAt = null;
    }

    /** {@code lines} are all dishes of the order from now on. */
    void changeDishes(List<QuoteResponse.Line> lines, OrderPrices prices, String reason, Instant now) {
        Map<Long, QuoteResponse.Line> wanted = new LinkedHashMap<>();
        lines.forEach(line -> wanted.put(line.dishId(), line));
        items.removeIf(item -> !wanted.containsKey(item.getDishId()));
        items.forEach(item -> item.setQuantity(wanted.remove(item.getDishId()).quantity()));
        wanted.values().forEach(line -> items.add(new OrderItem(this, line)));
        setPrices(prices);
        changeReason = reason;
        changedAt = now;
    }

    void changeContact(String name, String phone, String address) {
        customerName = name;
        customerPhone = phone;
        deliveryAddress = address;
    }

    void moveTo(GeoPoint location, OrderPrices prices) {
        deliveryLatitude = location.latitude();
        deliveryLongitude = location.longitude();
        setPrices(prices);
    }

    void giveMoneyOff(long paise, String reason) {
        moneyOffReason = reason;
        setPrices(OrderPrices.of(subtotalPaise, discountPaise, paise, distanceKm, deliveryFeePaise, gstRate));
    }

    void addNote(String text, Long authorId, Instant now) {
        staffNotes.add(new OrderNote(this, authorId, text, now));
    }

    private void setPrices(OrderPrices prices) {
        subtotalPaise = prices.subtotalPaise();
        discountPaise = prices.discountPaise();
        moneyOffPaise = prices.moneyOffPaise();
        distanceKm = prices.distanceKm();
        deliveryFeePaise = prices.deliveryFeePaise();
        gstPaise = prices.gstPaise();
        totalPaise = prices.totalPaise();
        cashPayment().setAmountPaise(totalPaise);
    }

    /** Dish id to quantity. */
    Map<Long, Integer> quantities() {
        return items.stream().map(OrderItem::toLine).collect(Collectors.toMap(QuoteResponse.Line::dishId,
                QuoteResponse.Line::quantity, Integer::sum, TreeMap::new));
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
        return customerId.equals(userId);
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

    boolean isTakenByPhone() {
        return takenBy != null;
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

    long getMoneyOffPaise() {
        return moneyOffPaise;
    }

    String getMoneyOffReason() {
        return moneyOffReason;
    }

    String getChangeReason() {
        return changeReason;
    }

    long getVersion() {
        return version;
    }

    List<OrderNote> getStaffNotes() {
        return staffNotes;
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
        return userId != null && userId.equals(cancelledBy);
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
