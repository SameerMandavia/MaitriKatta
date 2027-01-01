package com.maitrikatta.api.payment;

import com.maitrikatta.api.orders.CustomerOrder;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "payments")
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id")
    private CustomerOrder order;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private PaymentType type;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private PaymentMethod method;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private PaymentStatus status;

    private long amountPaise;

    private Instant collectedAt;
    private Long collectedBy;

    @Version
    private long version;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    protected Payment() {
    }

    public static Payment cashOnDelivery(CustomerOrder order, long amountPaise) {
        Payment payment = new Payment();
        payment.order = order;
        payment.type = PaymentType.FOOD_COD;
        payment.method = PaymentMethod.CASH;
        payment.status = PaymentStatus.PENDING;
        payment.amountPaise = amountPaise;
        return payment;
    }

    /** Returns whether this changed anything. */
    public boolean setCollected(boolean collected, Long adminId, Instant now) {
        PaymentStatus wanted = collected ? PaymentStatus.COLLECTED : PaymentStatus.PENDING;
        if (status == wanted) {
            return false;
        }
        status = wanted;
        collectedAt = collected ? now : null;
        collectedBy = collected ? adminId : null;
        return true;
    }

    public void setAmountPaise(long amountPaise) {
        this.amountPaise = amountPaise;
    }

    /** The money will never arrive, because the order was cancelled. */
    public void fail() {
        status = PaymentStatus.FAILED;
    }

    public Instant getCollectedAt() {
        return collectedAt;
    }

    public PaymentType getType() {
        return type;
    }

    public PaymentStatus getStatus() {
        return status;
    }
}
