package com.auditflow.audit.infrastructure.persistence;

import com.auditflow.audit.domain.AuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

/**
 * Append-only Spring Data repository (intentionally omits delete methods).
 */
public interface JpaAuditLogRepository extends Repository<AuditLog, Long> {

    AuditLog save(AuditLog auditLog);

    Optional<AuditLog> findByIdAndTenantId(Long id, String tenantId);

    Page<AuditLog> findByTenantIdOrderByOccurredAtDesc(String tenantId, Pageable pageable);

    @Query("""
            SELECT a FROM AuditLog a
            WHERE a.tenantId = :tenantId
              AND (:entityType IS NULL OR a.entityType = :entityType)
              AND (:entityId IS NULL OR a.entityId = :entityId)
            ORDER BY a.occurredAt DESC, a.id DESC
            """)
    Page<AuditLog> findFiltered(
            @Param("tenantId") String tenantId,
            @Param("entityType") String entityType,
            @Param("entityId") Long entityId,
            Pageable pageable
    );
}
