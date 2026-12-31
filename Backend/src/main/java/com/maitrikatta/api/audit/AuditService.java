package com.maitrikatta.api.audit;

import com.maitrikatta.api.common.LikePattern;
import com.maitrikatta.api.common.PageResponse;
import com.maitrikatta.api.config.ClockConfig;
import com.maitrikatta.api.security.AuthUser;
import jakarta.persistence.criteria.Predicate;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuditService {

    private final AuditLogRepository logs;

    AuditService(AuditLogRepository logs) {
        this.logs = logs;
    }

    /**
     * Records a change made by the current user, or by the system when nobody is logged in.
     * It must run inside the transaction that makes the change, so neither is saved without the other.
     * Do not pass passwords, tokens, or customer phone numbers or addresses.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public void record(AuditAction action, String entityType, Object entityId, String oldValue, String newValue) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        AuthUser actor = authentication != null && authentication.getPrincipal() instanceof AuthUser user ? user : null;
        logs.save(new AuditLog(
                actor == null ? null : actor.id(),
                actor == null ? "System" : actor.name(),
                action, entityType, entityId.toString(), oldValue, newValue));
    }

    /** {@code from} and {@code to} are whole days in India, both included. */
    @Transactional(readOnly = true)
    public PageResponse<AuditLogResponse> search(String text, List<AuditAction> actions, Long actorId, LocalDate from,
                                                 LocalDate to, Pageable pageable) {
        Specification<AuditLog> filter = (root, query, cb) -> {
            List<Predicate> conditions = new ArrayList<>();
            if (text != null && !text.isBlank()) {
                String pattern = LikePattern.contains(text);
                conditions.add(cb.or(
                        cb.like(cb.lower(root.get("actorName")), pattern, LikePattern.ESCAPE),
                        cb.like(cb.lower(root.get("entityType")), pattern, LikePattern.ESCAPE),
                        cb.like(cb.lower(root.get("entityId")), pattern, LikePattern.ESCAPE),
                        cb.like(cb.lower(root.get("oldValue")), pattern, LikePattern.ESCAPE),
                        cb.like(cb.lower(root.get("newValue")), pattern, LikePattern.ESCAPE)));
            }
            if (actions != null && !actions.isEmpty()) {
                conditions.add(root.get("action").in(actions));
            }
            if (actorId != null) {
                conditions.add(cb.equal(root.get("actorId"), actorId));
            }
            if (from != null) {
                conditions.add(cb.greaterThanOrEqualTo(root.get("createdAt"),
                        from.atStartOfDay(ClockConfig.INDIA).toInstant()));
            }
            if (to != null) {
                conditions.add(cb.lessThan(root.get("createdAt"),
                        to.plusDays(1).atStartOfDay(ClockConfig.INDIA).toInstant()));
            }
            return cb.and(conditions.toArray(Predicate[]::new));
        };
        return PageResponse.of(logs.findAll(filter, pageable), AuditLogMapper::toResponse);
    }
}
