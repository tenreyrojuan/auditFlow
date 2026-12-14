package com.auditflow.ingestion.infrastructure.storage;

import com.auditflow.ingestion.application.TemporaryFileStorage;
import com.auditflow.shared.domain.DomainException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.UUID;

/**
 * Local filesystem implementation of TemporaryFileStorage writing UUID-named staging files
 * inside java.io.tmpdir with directory-escape protection.
 */
@Component
public class LocalTemporaryFileStorage implements TemporaryFileStorage {

    private static final Logger log = LoggerFactory.getLogger(LocalTemporaryFileStorage.class);
    private static final String FILE_PREFIX = "auditflow-ingestion-";
    private static final String CSV_SUFFIX = ".csv";

    private final Path tempDirectory;

    public LocalTemporaryFileStorage() {
        this(Path.of(System.getProperty("java.io.tmpdir")));
    }

    public LocalTemporaryFileStorage(Path tempDirectory) {
        this.tempDirectory = tempDirectory.toAbsolutePath().normalize();
    }

    @Override
    public Path storeCsv(byte[] content) {
        try {
            Path tempFile = tempDirectory.resolve(FILE_PREFIX + UUID.randomUUID() + CSV_SUFFIX).normalize();
            if (!tempFile.startsWith(tempDirectory)) {
                throw new IOException("Resolved temporary file escaped temporary directory.");
            }
            Files.write(tempFile, content, StandardOpenOption.CREATE_NEW, StandardOpenOption.WRITE);
            return tempFile;
        } catch (IOException ex) {
            log.error("Failed to create temporary ingestion CSV file", ex);
            throw new DomainException(
                    "TEMP_FILE_ERROR",
                    "No se pudo almacenar temporalmente el archivo CSV para su procesamiento.",
                    HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    @Override
    public void deleteQuietly(Path path) {
        if (path == null) {
            return;
        }
        try {
            Files.deleteIfExists(path);
        } catch (IOException ex) {
            log.warn("Could not delete temporary ingestion file {}", path, ex);
        }
    }
}
