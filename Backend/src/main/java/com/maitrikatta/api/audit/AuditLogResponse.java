package com.maitrikatta.api.audit;

import java.time.Instant;

public record AuditLogResponse(Long id, Long actorId, String actorName, AuditAction action, String entityType,
                               String entityId, String oldValue, String newValue, Instant createdAt) {
}
