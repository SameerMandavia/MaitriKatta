package com.maitrikatta.api.menu;

import com.maitrikatta.api.common.LikePattern;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

/** Query parameters shared by the public and admin dish lists. All are optional. */
public record DishFilter(String q, String category, Boolean veg, Boolean popular, Long minPricePaise,
                         Long maxPricePaise) {

    Specification<Dish> toSpecification() {
        return (root, query, cb) -> {
            List<Predicate> conditions = new ArrayList<>();
            conditions.add(cb.isNull(root.get("deletedAt")));
            if (q != null && !q.isBlank()) {
                conditions.add(cb.like(cb.lower(root.get("name")), LikePattern.contains(q), LikePattern.ESCAPE));
            }
            if (category != null && !category.isBlank()) {
                conditions.add(cb.equal(root.get("category").get("slug"), category));
            }
            if (veg != null) {
                conditions.add(cb.equal(root.get("veg"), veg));
            }
            if (popular != null) {
                conditions.add(cb.equal(root.get("popular"), popular));
            }
            if (minPricePaise != null) {
                conditions.add(cb.greaterThanOrEqualTo(root.get("pricePaise"), minPricePaise));
            }
            if (maxPricePaise != null) {
                conditions.add(cb.lessThanOrEqualTo(root.get("pricePaise"), maxPricePaise));
            }
            return cb.and(conditions.toArray(Predicate[]::new));
        };
    }

    /** What customers may see: active dishes in active categories, including those out of stock. */
    static Specification<Dish> onPublicMenu() {
        return (root, query, cb) -> cb.and(cb.isNull(root.get("deletedAt")), cb.isTrue(root.get("active")),
                cb.isTrue(root.get("category").get("active")));
    }

    static Specification<Dish> isActive(boolean active) {
        return (root, query, cb) -> cb.equal(root.get("active"), active);
    }

    static Specification<Dish> isLowStock(boolean low) {
        return (root, query, cb) -> low
                ? cb.lessThanOrEqualTo(root.<Integer>get("stockQuantity"), root.<Integer>get("lowStockThreshold"))
                : cb.greaterThan(root.<Integer>get("stockQuantity"), root.<Integer>get("lowStockThreshold"));
    }
}
