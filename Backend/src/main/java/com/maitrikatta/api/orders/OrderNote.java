package com.maitrikatta.api.orders;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;

/** What staff want each other to know about an order. The customer never sees it. */
@Entity
@Table(name = "order_notes")
public class OrderNote {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id")
    private CustomerOrder order;

    private Long authorId;
    private String body;
    private Instant createdAt;

    protected OrderNote() {
    }

    OrderNote(CustomerOrder order, Long authorId, String body, Instant createdAt) {
        this.order = order;
        this.authorId = authorId;
        this.body = body;
        this.createdAt = createdAt;
    }

    Long getId() {
        return id;
    }

    Long getAuthorId() {
        return authorId;
    }

    String getBody() {
        return body;
    }

    Instant getCreatedAt() {
        return createdAt;
    }
}
