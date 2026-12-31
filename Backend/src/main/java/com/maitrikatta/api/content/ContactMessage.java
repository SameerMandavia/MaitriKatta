package com.maitrikatta.api.content;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import org.hibernate.annotations.CreationTimestamp;

@Entity
@Table(name = "contact_messages")
public class ContactMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;
    private String phone;
    private String message;

    @CreationTimestamp
    private Instant createdAt;

    /** Null until an admin has dealt with it. */
    private Instant handledAt;
    private Long handledBy;

    protected ContactMessage() {
    }

    ContactMessage(String name, String phone, String message) {
        this.name = name;
        this.phone = phone;
        this.message = message;
    }

    /** Returns whether this changed anything. */
    boolean setHandled(boolean handled, Long adminId, Instant now) {
        if (handled == (handledAt != null)) {
            return false;
        }
        handledAt = handled ? now : null;
        handledBy = handled ? adminId : null;
        return true;
    }

    Long getId() {
        return id;
    }

    String getName() {
        return name;
    }

    String getPhone() {
        return phone;
    }

    String getMessage() {
        return message;
    }

    Instant getCreatedAt() {
        return createdAt;
    }

    Instant getHandledAt() {
        return handledAt;
    }

    Long getHandledBy() {
        return handledBy;
    }
}
