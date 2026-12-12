package com.auditflow.ingestion.infrastructure.persistence;

import com.auditflow.ingestion.domain.IngestionBatch;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

/**
 * Spring Data JPA repository for transactional writes and lookups on ingestion batches.
 */
public interface IngestionBatchJpaRepository extends JpaRepository<IngestionBatch, Long> {

    boolean existsByFileHash(String fileHash);

    Optional<IngestionBatch> findByIdAndDeletedAtIsNull(Long id);

    Optional<IngestionBatch> findByIdAndTenantIdAndDeletedAtIsNull(Long id, String tenantId);

    Page<IngestionBatch> findByDeletedAtIsNullOrderByCreatedAtDesc(Pageable pageable);

    Page<IngestionBatch> findByTenantIdAndDeletedAtIsNullOrderByCreatedAtDesc(String tenantId, Pageable pageable);
}
