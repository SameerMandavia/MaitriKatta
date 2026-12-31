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
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

/** What a customer thought of a delivered order. There is at most one for each order. */
@Entity
@Table(name = "reviews")
public class Review {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id")
    private CustomerOrder order;

    private Long userId;
    private int rating;
    private String comment;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private ReviewStatus status;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    protected Review() {
    }

    Review(CustomerOrder order, Long userId) {
        this.order = order;
        this.userId = userId;
    }

    /** New words need a new approval. */
    void write(int rating, String comment) {
        this.rating = rating;
        this.comment = comment;
        this.status = ReviewStatus.PENDING;
    }

    void setStatus(ReviewStatus status) {
        this.status = status;
    }

    Long getId() {
        return id;
    }

    CustomerOrder getOrder() {
        return order;
    }

    ReviewStatus getStatus() {
        return status;
    }

    Instant getUpdatedAt() {
        return updatedAt;
    }

    int getRating() {
        return rating;
    }

    String getComment() {
        return comment;
    }
}
