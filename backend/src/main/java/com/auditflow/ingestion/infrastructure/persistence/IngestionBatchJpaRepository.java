package com.auditflow.ingestion.infrastructure.persistence;

import com.auditflow.ingestion.domain.IngestionBatch;
import com.auditflow.ingestion.domain.IngestionStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

/**
 * Spring Data JPA repository for transactional writes and lookups on ingestion batches.
 */
public interface IngestionBatchJpaRepository extends JpaRepository<IngestionBatch, Long> {

    boolean existsByTenantIdAndFileHashAndStatusNotAndDeletedAtIsNull(
            String tenantId,
            String fileHash,
            IngestionStatus excludedStatus
    );

    Optional<IngestionBatch> findByIdAndDeletedAtIsNull(Long id);

    Optional<IngestionBatch> findByIdAndTenantIdAndDeletedAtIsNull(Long id, String tenantId);

    Page<IngestionBatch> findByTenantIdAndDeletedAtIsNullOrderByCreatedAtDesc(String tenantId, Pageable pageable);
}
