package com.auditflow.ingestion.infrastructure.persistence;

import com.auditflow.ingestion.domain.IngestionBatch;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface JpaIngestionBatchRepository extends JpaRepository<IngestionBatch, Long> {

    boolean existsByFileHash(String fileHash);

    Optional<IngestionBatch> findByFileHash(String fileHash);
}
