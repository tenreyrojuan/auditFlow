package com.auditflow.ingestion.domain;

import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Immutable Value Object validating and normalizing uploaded CSV filenames.
 * Extracts the basename from client-supplied paths, strips control characters,
 * preserves safe Unicode accounting characters, and enforces .csv extension and length bounds.
 */
public record CsvFilename(String value) {

    public static final int MAX_LENGTH = 255;
    private static final String CSV_EXTENSION = ".csv";
    private static final Pattern CONTROL_CHARS = Pattern.compile("[\\p{Cntrl}]");
    private static final Pattern DISALLOWED_CHARS = Pattern.compile("[^\\p{L}\\p{N}._\\- ]");

    public CsvFilename {
        value = normalizeAndValidate(value);
    }

    public static CsvFilename of(String rawFilename) {
        return new CsvFilename(rawFilename);
    }

    private static String normalizeAndValidate(String rawFilename) {
        if (rawFilename == null || rawFilename.isBlank()) {
            throw new InvalidIngestionFileException("El nombre del archivo CSV es obligatorio.");
        }

        String cleaned = CONTROL_CHARS.matcher(rawFilename).replaceAll("").trim();
        int lastSeparator = Math.max(cleaned.lastIndexOf('/'), cleaned.lastIndexOf('\\'));
        if (lastSeparator >= 0) {
            cleaned = cleaned.substring(lastSeparator + 1);
        }

        cleaned = DISALLOWED_CHARS.matcher(cleaned).replaceAll("_").trim();

        if (cleaned.length() <= CSV_EXTENSION.length()
                || !cleaned.toLowerCase(Locale.ROOT).endsWith(CSV_EXTENSION)
                || cleaned.startsWith(".")
                || cleaned.contains("..")) {
            throw new InvalidIngestionFileException("El archivo debe tener una extensión .csv válida.");
        }

        if (cleaned.length() > MAX_LENGTH) {
            throw new InvalidIngestionFileException(
                    "El nombre del archivo CSV supera el máximo permitido de " + MAX_LENGTH + " caracteres."
            );
        }

        return cleaned;
    }
}
