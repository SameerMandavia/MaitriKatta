package com.maitrikatta.api.policy;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "policy_pages")
public class PolicyPage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String slug;
    private String title;

    @Column(columnDefinition = "mediumtext")
    private String content;

    private boolean needsReview;

    @UpdateTimestamp
    private Instant updatedAt;

    protected PolicyPage() {
    }

    void update(String title, String content, boolean needsReview) {
        this.title = title;
        this.content = content;
        this.needsReview = needsReview;
    }

    public String getSlug() {
        return slug;
    }

    public String getTitle() {
        return title;
    }

    public String getContent() {
        return content;
    }

    public boolean isNeedsReview() {
        return needsReview;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
