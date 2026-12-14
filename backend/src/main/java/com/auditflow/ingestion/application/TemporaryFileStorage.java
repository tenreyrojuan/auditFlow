package com.auditflow.ingestion.application;

import java.nio.file.Path;

/**
 * Pure Fabrication port encapsulating temporary CSV staging file lifecycle for batch ingestion.
 */
public interface TemporaryFileStorage {

    Path storeCsv(byte[] content);

    void deleteQuietly(Path path);

    default void deleteQuietly(String filePath) {
        if (filePath == null || filePath.isBlank()) {
            return;
        }
        deleteQuietly(Path.of(filePath));
    }
}
