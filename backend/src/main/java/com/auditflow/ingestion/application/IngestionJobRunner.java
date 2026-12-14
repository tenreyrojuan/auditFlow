package com.auditflow.ingestion.application;

import com.auditflow.ingestion.domain.IngestionBatch;

/**
 * Application port decoupling IngestionService from batch execution frameworks,
 * checked exceptions, and temporary staging file lifecycle.
 */
public interface IngestionJobRunner {

    void run(IngestionBatch batch, byte[] fileContent);
}
