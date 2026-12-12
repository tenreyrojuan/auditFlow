package com.auditflow.ingestion.infrastructure.batch;

import org.springframework.batch.core.Job;
import org.springframework.batch.core.Step;
import org.springframework.batch.core.configuration.annotation.StepScope;
import org.springframework.batch.core.job.builder.JobBuilder;
import org.springframework.batch.core.repository.JobRepository;
import org.springframework.batch.core.step.builder.StepBuilder;
import org.springframework.batch.item.database.JdbcBatchItemWriter;
import org.springframework.batch.item.database.builder.JdbcBatchItemWriterBuilder;
import org.springframework.batch.item.file.FlatFileItemReader;
import org.springframework.batch.item.file.builder.FlatFileItemReaderBuilder;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.FileSystemResource;
import org.springframework.transaction.PlatformTransactionManager;

import javax.sql.DataSource;
import java.nio.charset.StandardCharsets;
import java.sql.Date;

/**
 * Spring Batch job and chunk-step definitions for high-volume financial CSV ingestion.
 */
@Configuration
public class IngestionBatchConfig {

    private static final int CHUNK_SIZE = 500;

    private static final String INSERT_FINANCIAL_RECORD_SQL = """
            INSERT INTO financial_records (
                tenant_id,
                batch_id,
                source_type,
                record_type,
                cuit,
                counterparty_name,
                document_number,
                issue_date,
                currency,
                net_amount,
                tax_amount,
                amount,
                external_reference,
                row_hash
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """;

    @Bean
    @StepScope
    public FlatFileItemReader<CsvFinancialRow> csvFinancialRowReader(
            @Value("#{jobParameters['filePath']}") String filePath
    ) {
        return new FlatFileItemReaderBuilder<CsvFinancialRow>()
                .name("csvFinancialRowReader")
                .resource(new FileSystemResource(filePath))
                .encoding(StandardCharsets.UTF_8.name())
                .linesToSkip(1)
                .delimited()
                .delimiter(",")
                .names("cuit", "issue_date", "amount", "currency", "reference_number", "description")
                .fieldSetMapper(fieldSet -> new CsvFinancialRow(
                        fieldSet.readString("cuit"),
                        fieldSet.readString("issue_date"),
                        fieldSet.readString("amount"),
                        fieldSet.readString("currency"),
                        fieldSet.readString("reference_number"),
                        fieldSet.readString("description")
                ))
                .build();
    }

    @Bean
    @StepScope
    public FinancialRecordItemProcessor financialRecordItemProcessor(
            @Value("#{jobParameters['batchId']}") Long batchId,
            @Value("#{jobParameters['tenantId']}") String tenantId,
            @Value("#{jobParameters['sourceType']}") String sourceType
    ) {
        return new FinancialRecordItemProcessor(batchId, tenantId, sourceType);
    }

    @Bean
    public JdbcBatchItemWriter<FinancialRecordBatchItem> financialRecordWriter(DataSource dataSource) {
        return new JdbcBatchItemWriterBuilder<FinancialRecordBatchItem>()
                .dataSource(dataSource)
                .sql(INSERT_FINANCIAL_RECORD_SQL)
                .itemPreparedStatementSetter((item, ps) -> {
                    ps.setString(1, item.tenantId());
                    ps.setLong(2, item.batchId());
                    ps.setString(3, item.sourceType());
                    ps.setString(4, item.recordType());
                    ps.setString(5, item.cuit());
                    ps.setString(6, item.counterpartyName());
                    ps.setString(7, item.documentNumber());
                    ps.setDate(8, Date.valueOf(item.issueDate()));
                    ps.setString(9, item.currency());
                    ps.setBigDecimal(10, item.netAmount());
                    ps.setBigDecimal(11, item.taxAmount());
                    ps.setBigDecimal(12, item.amount());
                    ps.setString(13, item.externalReference());
                    ps.setString(14, item.rowHash());
                })
                .build();
    }

    @Bean
    public Step ingestionChunkStep(
            JobRepository jobRepository,
            PlatformTransactionManager transactionManager,
            FlatFileItemReader<CsvFinancialRow> csvFinancialRowReader,
            FinancialRecordItemProcessor financialRecordItemProcessor,
            JdbcBatchItemWriter<FinancialRecordBatchItem> financialRecordWriter
    ) {
        return new StepBuilder("ingestionChunkStep", jobRepository)
                .<CsvFinancialRow, FinancialRecordBatchItem>chunk(CHUNK_SIZE, transactionManager)
                .reader(csvFinancialRowReader)
                .processor(financialRecordItemProcessor)
                .writer(financialRecordWriter)
                .build();
    }

    @Bean
    public Job ingestionJob(
            JobRepository jobRepository,
            Step ingestionChunkStep,
            IngestionJobCompletionListener listener
    ) {
        return new JobBuilder("ingestionJob", jobRepository)
                .listener(listener)
                .start(ingestionChunkStep)
                .build();
    }
}
