package com.maitrikatta.api.audit;

final class AuditLogMapper {

    private AuditLogMapper() {
    }

    static AuditLogResponse toResponse(AuditLog log) {
        return new AuditLogResponse(log.getId(), log.getActorId(), log.getActorName(), log.getAction(),
                log.getEntityType(), log.getEntityId(), log.getOldValue(), log.getNewValue(), log.getCreatedAt());
    }
}
