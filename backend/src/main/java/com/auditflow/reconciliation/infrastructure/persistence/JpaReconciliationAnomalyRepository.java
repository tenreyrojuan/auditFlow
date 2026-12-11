package com.auditflow.reconciliation.infrastructure.persistence;

import com.auditflow.reconciliation.domain.ReconciliationAnomaly;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface JpaReconciliationAnomalyRepository extends JpaRepository<ReconciliationAnomaly, Long> {

    Optional<ReconciliationAnomaly> findByIdAndTenantIdAndDeletedAtIsNull(Long id, String tenantId);
}
