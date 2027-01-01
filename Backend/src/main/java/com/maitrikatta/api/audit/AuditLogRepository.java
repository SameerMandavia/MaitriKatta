package com.maitrikatta.api.audit;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

interface AuditLogRepository extends JpaRepository<AuditLog, Long>, JpaSpecificationExecutor<AuditLog> {

    Optional<AuditLog> findByIdAndAction(Long id, AuditAction action);

    Optional<AuditLog> findFirstByActionAndEntityIdAndIdGreaterThanOrderById(AuditAction action, String entityId,
                                                                             Long id);
}
