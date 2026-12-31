package com.maitrikatta.api.orders;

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
import java.time.Instant;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "order_status_history")
public class OrderStatusHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id")
    private CustomerOrder order;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private OrderStatus fromStatus;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private OrderStatus toStatus;

    private Long changedBy;
    private Instant createdAt;

    protected OrderStatusHistory() {
    }

    OrderStatusHistory(CustomerOrder order, OrderStatus from, OrderStatus to, Long changedBy, Instant createdAt) {
        this.order = order;
        this.fromStatus = from;
        this.toStatus = to;
        this.changedBy = changedBy;
        this.createdAt = createdAt;
    }

    OrderStatus getToStatus() {
        return toStatus;
    }

    Long getChangedBy() {
        return changedBy;
    }

    Instant getCreatedAt() {
        return createdAt;
    }
}
