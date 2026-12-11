package com.auditflow.audit.infrastructure.persistence;

import com.auditflow.audit.domain.AuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.repository.Repository;

/**
 * Append-only Spring Data repository (intentionally omits delete methods).
 */
public interface JpaAuditLogRepository extends Repository<AuditLog, Long> {

    AuditLog save(AuditLog auditLog);

    Page<AuditLog> findByTenantIdOrderByOccurredAtDesc(String tenantId, Pageable pageable);
}
