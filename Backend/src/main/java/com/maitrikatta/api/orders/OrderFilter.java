package com.maitrikatta.api.orders;

import com.maitrikatta.api.common.LikePattern;
import com.maitrikatta.api.config.ClockConfig;
import com.maitrikatta.api.payment.Payment;
import com.maitrikatta.api.payment.PaymentStatus;
import com.maitrikatta.api.payment.PaymentType;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

/**
 * Query parameters of the admin order list. All are optional. {@code q} matches part of the order number or
 * customer name, or the last digits (at least 4) of the phone number. {@code from} and {@code to} are the days
 * in India on which the order was placed, both included. {@code customerId} is the account that placed it.
 */
public record OrderFilter(String q, List<OrderStatus> status, PaymentStatus cash, LocalDate from, LocalDate to,
                          Long customerId) {

    Specification<CustomerOrder> toSpecification() {
        return (root, query, cb) -> {
            List<Predicate> conditions = new ArrayList<>();
            if (q != null && !q.isBlank()) {
                String pattern = LikePattern.contains(q);
                List<Predicate> matches = new ArrayList<>(List.of(
                        cb.like(cb.lower(root.get("orderNumber")), pattern, LikePattern.ESCAPE),
                        cb.like(cb.lower(root.get("customerName")), pattern, LikePattern.ESCAPE)));
                if (q.strip().matches("\\d{4,}")) {
                    matches.add(cb.like(root.get("customerPhone"), "%" + q.strip()));
                }
                conditions.add(cb.or(matches.toArray(Predicate[]::new)));
            }
            if (status != null && !status.isEmpty()) {
                conditions.add(root.get("status").in(status));
            }
            if (cash != null) {
                Subquery<Integer> payments = query.subquery(Integer.class);
                Root<Payment> payment = payments.from(Payment.class);
                payments.select(cb.literal(1)).where(cb.equal(payment.get("order"), root),
                        cb.equal(payment.get("type"), PaymentType.FOOD_COD), cb.equal(payment.get("status"), cash));
                conditions.add(cb.exists(payments));
            }
            if (from != null) {
                conditions.add(cb.greaterThanOrEqualTo(root.get("placedAt"),
                        from.atStartOfDay(ClockConfig.INDIA).toInstant()));
            }
            if (to != null) {
                conditions.add(cb.lessThan(root.get("placedAt"),
                        to.plusDays(1).atStartOfDay(ClockConfig.INDIA).toInstant()));
            }
            if (customerId != null) {
                conditions.add(cb.equal(root.get("userId"), customerId));
            }
            return cb.and(conditions.toArray(Predicate[]::new));
        };
    }
}
