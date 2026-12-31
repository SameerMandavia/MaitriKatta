package com.maitrikatta.api.account;

import com.maitrikatta.api.delivery.DeliveryAddress;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

/** An address that a customer saved. Orders keep their own copy, so changing it never affects them. */
@Entity
@Table(name = "addresses")
public class Address {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long userId;
    private String label;
    private String line1;
    private String line2;
    private String landmark;
    private String city;

    @JdbcTypeCode(SqlTypes.CHAR)
    private String pincode;

    @Column(name = "is_default")
    private boolean preferred;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    protected Address() {
    }

    Address(Long userId) {
        this.userId = userId;
    }

    void write(String label, DeliveryAddress address) {
        this.label = label;
        line1 = address.line1();
        line2 = address.line2();
        landmark = address.hasLandmark() ? address.landmark() : null;
        city = address.city();
        pincode = address.pincode();
    }

    void setPreferred(boolean preferred) {
        this.preferred = preferred;
    }

    boolean isPreferred() {
        return preferred;
    }

    Long getId() {
        return id;
    }

    AddressResponse toResponse() {
        return new AddressResponse(id, label, new DeliveryAddress(line1, line2, landmark, city, pincode), preferred);
    }
}
