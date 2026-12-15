package com.auditflow.reconciliation.infrastructure.persistence;

import com.auditflow.reconciliation.domain.AnomalySeverity;
import com.auditflow.reconciliation.domain.AnomalyStatus;
import com.auditflow.reconciliation.domain.ReconciliationAnomaly;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

/**
 * Spring Data JPA repository for transactional writes and paginated anomaly queries.
 */
public interface ReconciliationAnomalyJpaRepository extends JpaRepository<ReconciliationAnomaly, Long> {

    Optional<ReconciliationAnomaly> findByIdAndTenantIdAndDeletedAtIsNull(Long id, String tenantId);

    List<ReconciliationAnomaly> findByTenantIdAndDeletedAtIsNullOrderByIssueDateAscIdAsc(String tenantId);

    @Query("""
            SELECT COUNT(a) > 0
            FROM ReconciliationAnomaly a
            WHERE a.tenantId = :tenantId
              AND a.primaryRecordId = :primaryRecordId
              AND ((:secondaryRecordId IS NULL AND a.secondaryRecordId IS NULL)
                   OR a.secondaryRecordId = :secondaryRecordId)
              AND a.ruleCode = :ruleCode
              AND a.deletedAt IS NULL
            """)
    boolean existsAnomalyForFinding(
            @Param("tenantId") String tenantId,
            @Param("primaryRecordId") Long primaryRecordId,
            @Param("secondaryRecordId") Long secondaryRecordId,
            @Param("ruleCode") String ruleCode
    );

    @Query("""
            SELECT a
            FROM ReconciliationAnomaly a
            WHERE a.tenantId = :tenantId
              AND a.deletedAt IS NULL
              AND (:status IS NULL OR a.status = :status)
              AND (:severity IS NULL OR a.severity = :severity)
            """)
    Page<ReconciliationAnomaly> searchByTenant(
            @Param("tenantId") String tenantId,
            @Param("status") AnomalyStatus status,
            @Param("severity") AnomalySeverity severity,
            Pageable pageable
    );
}
