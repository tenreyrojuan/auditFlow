package com.auditflow.ingestion.domain;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CsvFilenameTest {

    @Test
    void extractsBasenameFromUnixAndWindowsPaths() {
        assertThat(CsvFilename.of("../../etc/passwd.csv").value()).isEqualTo("passwd.csv");
        assertThat(CsvFilename.of("C:\\fakepath\\ventas_abril.csv").value()).isEqualTo("ventas_abril.csv");
    }

    @Test
    void preservesSpanishAccountingUnicodeCharactersAndStripsControlChars() {
        assertThat(CsvFilename.of("facturación_año_2026.csv").value()).isEqualTo("facturación_año_2026.csv");
        assertThat(CsvFilename.of("extracto\r\n_bancario.csv").value()).isEqualTo("extracto_bancario.csv");
    }

    @Test
    void rejectsOversizedNonCsvAndOversizedCsvFilenames() {
        String longExecutable = "a".repeat(300) + ".exe";
        assertThatThrownBy(() -> CsvFilename.of(longExecutable))
                .isInstanceOf(InvalidIngestionFileException.class);

        String longCsv = "a".repeat(CsvFilename.MAX_LENGTH) + ".csv";
        assertThatThrownBy(() -> CsvFilename.of(longCsv))
                .isInstanceOf(InvalidIngestionFileException.class);
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "   ", ".csv", "   .csv", "../../etc/passwd", "foo..csv", ".hidden.csv", "dir/sub/"})
    void rejectsInvalidFilenames(String rawFilename) {
        assertThatThrownBy(() -> CsvFilename.of(rawFilename))
                .isInstanceOf(InvalidIngestionFileException.class);
    }

    @Test
    void rejectsNullFilename() {
        assertThatThrownBy(() -> CsvFilename.of(null))
                .isInstanceOf(InvalidIngestionFileException.class);
    }
}
