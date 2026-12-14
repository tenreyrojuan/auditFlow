package com.auditflow.ingestion.infrastructure.batch;

import com.auditflow.ingestion.application.TemporaryFileStorage;
import com.auditflow.ingestion.domain.IngestionBatch;
import com.auditflow.ingestion.domain.IngestionStatus;
import com.auditflow.ingestion.domain.SourceType;
import com.auditflow.ingestion.infrastructure.persistence.IngestionBatchJpaRepository;
import com.auditflow.shared.domain.DomainException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.batch.core.Job;
import org.springframework.batch.core.JobParameters;
import org.springframework.batch.core.launch.JobLauncher;
import org.springframework.batch.core.repository.JobRestartException;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.charset.StandardCharsets;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SpringBatchIngestionJobRunnerTest {

    @Mock
    private JobLauncher jobLauncher;

    @Mock
    private Job ingestionJob;

    @Mock
    private TemporaryFileStorage temporaryFileStorage;

    @Mock
    private IngestionBatchJpaRepository batchRepository;

    private SpringBatchIngestionJobRunner runner;

    @BeforeEach
    void setUp() {
        runner = new SpringBatchIngestionJobRunner(
                jobLauncher,
                ingestionJob,
                temporaryFileStorage,
                batchRepository
        );
    }

    @Test
    void stagesCsvAndLaunchesSpringBatchJobWithExpectedParameters() throws Exception {
        IngestionBatch batch = newProcessingBatch();
        byte[] content = "cuit,issue_date,amount\n".getBytes(StandardCharsets.UTF_8);
        Path stagedPath = Path.of("/tmp/auditflow-ingestion-test.csv");
        when(temporaryFileStorage.storeCsv(content)).thenReturn(stagedPath);

        runner.run(batch, content);

        ArgumentCaptor<JobParameters> paramsCaptor = ArgumentCaptor.forClass(JobParameters.class);
        verify(jobLauncher).run(eq(ingestionJob), paramsCaptor.capture());

        JobParameters params = paramsCaptor.getValue();
        assertThat(params.getLong("batchId")).isEqualTo(42L);
        assertThat(params.getString("tenantId")).isEqualTo("tenant-1");
        assertThat(params.getString("sourceType")).isEqualTo("AFIP_PURCHASES");
        assertThat(params.getString("filePath")).isEqualTo(stagedPath.toAbsolutePath().toString());
        assertThat(params.getString("fileHash")).isEqualTo("a".repeat(64));
    }

    @Test
    void cleansTempFileAndMarksBatchFailedWhenJobLauncherThrows() throws Exception {
        IngestionBatch batch = newProcessingBatch();
        byte[] content = "csv".getBytes(StandardCharsets.UTF_8);
        Path stagedPath = Path.of("/tmp/auditflow-ingestion-fail.csv");
        when(temporaryFileStorage.storeCsv(content)).thenReturn(stagedPath);
        when(jobLauncher.run(eq(ingestionJob), any(JobParameters.class)))
                .thenThrow(new JobRestartException("Cannot restart"));

        assertThatThrownBy(() -> runner.run(batch, content))
                .isInstanceOf(DomainException.class)
                .extracting("code", "status")
                .containsExactly("INGESTION_JOB_ERROR", HttpStatus.INTERNAL_SERVER_ERROR);

        verify(temporaryFileStorage).deleteQuietly(stagedPath);
        verify(batchRepository).save(batch);
        assertThat(batch.getStatus()).isEqualTo(IngestionStatus.FAILED);
    }

    @Test
    void marksBatchFailedWhenStagingTempFileThrowsDomainException() {
        IngestionBatch batch = newProcessingBatch();
        byte[] content = "csv".getBytes(StandardCharsets.UTF_8);
        DomainException stagingFailure = new DomainException(
                "TEMP_FILE_ERROR",
                "No se pudo almacenar temporalmente el archivo CSV.",
                HttpStatus.INTERNAL_SERVER_ERROR
        );
        when(temporaryFileStorage.storeCsv(content)).thenThrow(stagingFailure);

        assertThatThrownBy(() -> runner.run(batch, content))
                .isSameAs(stagingFailure);

        verify(temporaryFileStorage).deleteQuietly((Path) null);
        verify(batchRepository).save(batch);
        assertThat(batch.getStatus()).isEqualTo(IngestionStatus.FAILED);
    }

    private static IngestionBatch newProcessingBatch() {
        IngestionBatch batch = new IngestionBatch(
                "tenant-1",
                SourceType.AFIP_PURCHASES,
                "compras.csv",
                "a".repeat(64),
                7L
        );
        ReflectionTestUtils.setField(batch, "id", 42L);
        batch.markProcessing();
        return batch;
    }
}
