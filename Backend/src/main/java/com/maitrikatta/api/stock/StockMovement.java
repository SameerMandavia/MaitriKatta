package com.maitrikatta.api.stock;

import com.maitrikatta.api.menu.Dish;
import com.maitrikatta.api.user.User;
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
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.Immutable;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Immutable
@Table(name = "stock_movements")
public class StockMovement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "dish_id")
    private Dish dish;

    private int quantityChange;
    private int quantityAfter;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private StockReason reason;

    /** Set when an order caused the change. */
    private Long orderId;

    /** The admin who made the change. Null for seed data and customer orders. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "changed_by")
    private User changedBy;

    private String note;

    @CreationTimestamp
    private Instant createdAt;

    protected StockMovement() {
    }

    StockMovement(Dish dish, int quantityChange, StockReason reason, User changedBy, String note,
                  Long orderId) {
        this.dish = dish;
        this.quantityChange = quantityChange;
        this.quantityAfter = dish.getStockQuantity();
        this.reason = reason;
        this.changedBy = changedBy;
        this.note = note;
        this.orderId = orderId;
    }

    Long getId() {
        return id;
    }

    Dish getDish() {
        return dish;
    }

    int getQuantityChange() {
        return quantityChange;
    }

    int getQuantityAfter() {
        return quantityAfter;
    }

    StockReason getReason() {
        return reason;
    }

    User getChangedBy() {
        return changedBy;
    }

    String getNote() {
        return note;
    }

    Long getOrderId() {
        return orderId;
    }

    Instant getCreatedAt() {
        return createdAt;
    }
}
