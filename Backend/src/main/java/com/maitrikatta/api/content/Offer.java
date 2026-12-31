package com.maitrikatta.api.content;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

/** An advert on the landing page. It does not change any price; promo codes do that. */
@Entity
@Table(name = "offers")
public class Offer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String title;
    private String description;
    private String discountText;
    private Long pricePaise;
    private String imageUrl;
    private Instant startsAt;
    private Instant endsAt;
    private boolean active;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    protected Offer() {
    }

    /** {@code title} and the other texts have been cleaned by the caller. */
    void update(String title, String description, String discountText, OfferRequest request) {
        this.title = title;
        this.description = description;
        this.discountText = discountText;
        this.pricePaise = request.pricePaise();
        this.startsAt = request.startsAt();
        this.endsAt = request.endsAt();
        this.active = request.active();
    }

    void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    Long getId() {
        return id;
    }

    String getTitle() {
        return title;
    }

    String getDescription() {
        return description;
    }

    String getDiscountText() {
        return discountText;
    }

    Long getPricePaise() {
        return pricePaise;
    }

    String getImageUrl() {
        return imageUrl;
    }

    Instant getStartsAt() {
        return startsAt;
    }

    Instant getEndsAt() {
        return endsAt;
    }

    boolean isActive() {
        return active;
    }
}
