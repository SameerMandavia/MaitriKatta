package com.maitrikatta.api.content;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

/** A customer quote on the landing page, typed in by an admin or taken from an approved review. */
@Entity
@Table(name = "testimonials")
public class Testimonial {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Null when an admin typed the quote in. */
    private Long reviewId;

    private String authorName;
    private String content;
    private Integer rating;
    private boolean visible;
    private int displayOrder;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    protected Testimonial() {
    }

    Testimonial(Long reviewId, int displayOrder) {
        this.reviewId = reviewId;
        this.displayOrder = displayOrder;
    }

    void update(String authorName, String content, Integer rating, boolean visible) {
        this.authorName = authorName;
        this.content = content;
        this.rating = rating;
        this.visible = visible;
    }

    void setDisplayOrder(int displayOrder) {
        this.displayOrder = displayOrder;
    }

    Long getReviewId() {
        return reviewId;
    }

    boolean isVisible() {
        return visible;
    }

    Long getId() {
        return id;
    }

    String getAuthorName() {
        return authorName;
    }

    String getContent() {
        return content;
    }

    Integer getRating() {
        return rating;
    }
}
