package com.maitrikatta.api.menu;

import jakarta.persistence.Entity;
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
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "dishes")
public class Dish {

    private static final int MAX_SHOWN_LEFT = 10;
    private static final int NO_POSITION = 1000;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Null only once the dish is deleted. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id")
    private Category category;

    private String name;
    private String description;
    private long pricePaise;
    private boolean veg;
    private String imageUrl;
    private int stockQuantity;
    private int lowStockThreshold;
    private boolean popular;
    /** Popular dishes with a smaller number come first. */
    private int popularPosition = NO_POSITION;
    private boolean active;
    private Instant deletedAt;

    @Version
    private long version;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    protected Dish() {
    }

    Dish(Category category, DishRequest details, String name, String description) {
        update(category, details, name, description);
    }

    void update(Category category, DishRequest details, String name, String description) {
        this.category = category;
        this.name = name;
        this.description = description;
        this.pricePaise = details.pricePaise();
        this.veg = details.veg();
        this.lowStockThreshold = details.lowStockThreshold();
        if (popular != details.popular()) {
            setPopular(details.popular() ? NO_POSITION : null);
        }
        this.active = details.active();
    }

    /** Null takes it off the popular dishes. */
    void setPopular(Integer position) {
        popular = position != null;
        popularPosition = position == null ? NO_POSITION : position;
    }

    void setActive(boolean active) {
        this.active = active;
    }

    void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    void delete() {
        deletedAt = Instant.now();
        category = null;
        active = false;
        imageUrl = null;
    }

    /** Only StockService may call this, because every change needs a stock movement. */
    public void setStockQuantity(int stockQuantity) {
        this.stockQuantity = stockQuantity;
    }

    public boolean isLowStock() {
        return stockQuantity <= lowStockThreshold;
    }

    /** How many portions customers are told are left: only when it runs low, and never a large number. */
    Integer portionsLeft() {
        return stockQuantity > 0 && stockQuantity <= MAX_SHOWN_LEFT && isLowStock() ? stockQuantity : null;
    }

    /** Whether customers can see it. It may still be out of stock. */
    public boolean isOnMenu() {
        return deletedAt == null && active && category.isActive();
    }

    public boolean isDeleted() {
        return deletedAt != null;
    }

    public Long getId() {
        return id;
    }

    public Category getCategory() {
        return category;
    }

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }

    public long getPricePaise() {
        return pricePaise;
    }

    public boolean isVeg() {
        return veg;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public int getStockQuantity() {
        return stockQuantity;
    }

    public int getLowStockThreshold() {
        return lowStockThreshold;
    }

    public boolean isPopular() {
        return popular;
    }

    public boolean isActive() {
        return active;
    }
}
