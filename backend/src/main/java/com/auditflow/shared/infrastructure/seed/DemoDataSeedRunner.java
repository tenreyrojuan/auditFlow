package com.auditflow.shared.infrastructure.seed;

import com.auditflow.audit.application.AuditTrailRecorder;
import com.auditflow.identity.application.AuthenticatedUser;
import com.auditflow.identity.domain.User;
import com.auditflow.identity.domain.UserRole;
import com.auditflow.identity.infrastructure.persistence.JpaUserRepository;
import com.auditflow.ingestion.application.IngestionBatchResponse;
import com.auditflow.ingestion.application.IngestionUseCase;
import com.auditflow.ingestion.domain.CsvFilename;
import com.auditflow.ingestion.domain.DuplicateIngestionFileException;
import com.auditflow.ingestion.domain.IngestionStatus;
import com.auditflow.ingestion.domain.SourceType;
import com.auditflow.ingestion.infrastructure.persistence.IngestionBatchJpaRepository;
import com.auditflow.reconciliation.application.AmountMismatchRuleStrategy;
import com.auditflow.reconciliation.application.AnomalyWorkflowService;
import com.auditflow.reconciliation.application.DuplicateRecordRuleStrategy;
import com.auditflow.reconciliation.application.ReconciliationEngine;
import com.auditflow.reconciliation.application.ReconciliationRunResponse;
import com.auditflow.reconciliation.application.TransitionAnomalyRequest;
import com.auditflow.reconciliation.application.UnmatchedCounterpartRuleStrategy;
import com.auditflow.reconciliation.domain.AnomalySeverity;
import com.auditflow.reconciliation.domain.AnomalyStatus;
import com.auditflow.reconciliation.domain.ReconciliationAnomaly;
import com.auditflow.reconciliation.infrastructure.persistence.ReconciliationAnomalyJpaRepository;
import com.auditflow.shared.application.HashUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.io.IOException;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.util.Calendar;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TimeZone;
import java.util.function.Supplier;

/**
 * Optional, strictly idempotent demo dataset seeder activated exclusively when
 * APP_SEED_DEMO_ENABLED=true. Runs after ProductionAdminBootstrapRunner and
 * IdentityDataSeeder (@Order(100)) so initial administrators are provisioned first.
 *
 * Processes 10 realistic CSV files (5 consecutive months of corporate operations)
 * through the real Spring Batch ingestion pipeline, ReconciliationEngine,
 * AnomalyWorkflowService state machine, and append-only AuditTrailRecorder.
 */
@Component
@Order(100)
public class DemoDataSeedRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataSeedRunner.class);

    public static final String MANAGER_EMAIL = "gerente.auditoria@auditflow.demo";
    public static final String SENIOR_AUDITOR_EMAIL = "auditor.senior@auditflow.demo";
    public static final String ANALYST_EMAIL = "analista.contable@auditflow.demo";
    public static final String DEMO_ANALYST_EMAIL = "demo.analista@auditflow.demo";

    private static final int ADVISORY_LOCK_TIMEOUT_SECONDS = 30;
    private static final String SEED_CLASSPATH_PREFIX = "seed/";

    private static final List<DemoUserSpec> DEMO_USERS = List.of(
            new DemoUserSpec(
                    MANAGER_EMAIL,
                    "Valeria Quiroga",
                    UserRole.ADMIN,
                    Instant.parse("2026-08-01T12:00:00Z")
            ),
            new DemoUserSpec(
                    SENIOR_AUDITOR_EMAIL,
                    "Martín Etcheverry",
                    UserRole.SUPERVISOR,
                    Instant.parse("2026-08-01T12:05:00Z")
            ),
            new DemoUserSpec(
                    ANALYST_EMAIL,
                    "Camila Benítez",
                    UserRole.ANALYST,
                    Instant.parse("2026-08-01T12:10:00Z")
            ),
            new DemoUserSpec(
                    DEMO_ANALYST_EMAIL,
                    "Lucas Pereyra (Demo)",
                    UserRole.ANALYST,
                    Instant.parse("2026-08-01T12:15:00Z")
            )
    );

    private static final List<MonthlySeedPlan> MONTHLY_PLANS = List.of(
            new MonthlySeedPlan(
                    YearMonth.of(2026, 8),
                    new CsvSeedSpec("comprobantes_2026_08.csv", SourceType.AFIP_PURCHASES,
                            ANALYST_EMAIL, Instant.parse("2026-09-02T13:15:00Z")),
                    new CsvSeedSpec("extracto_bancario_2026_08.csv", SourceType.BANK_STATEMENT,
                            ANALYST_EMAIL, Instant.parse("2026-09-02T13:22:00Z")),
                    SENIOR_AUDITOR_EMAIL,
                    Instant.parse("2026-09-02T13:35:00Z")
            ),
            new MonthlySeedPlan(
                    YearMonth.of(2026, 9),
                    new CsvSeedSpec("comprobantes_2026_09.csv", SourceType.AFIP_SALES,
                            DEMO_ANALYST_EMAIL, Instant.parse("2026-10-02T14:05:00Z")),
                    new CsvSeedSpec("extracto_bancario_2026_09.csv", SourceType.BANK_STATEMENT,
                            ANALYST_EMAIL, Instant.parse("2026-10-02T14:12:00Z")),
                    SENIOR_AUDITOR_EMAIL,
                    Instant.parse("2026-10-02T14:25:00Z")
            ),
            new MonthlySeedPlan(
                    YearMonth.of(2026, 10),
                    new CsvSeedSpec("comprobantes_2026_10.csv", SourceType.AFIP_PURCHASES,
                            ANALYST_EMAIL, Instant.parse("2026-11-03T12:40:00Z")),
                    new CsvSeedSpec("extracto_bancario_2026_10.csv", SourceType.BANK_STATEMENT,
                            DEMO_ANALYST_EMAIL, Instant.parse("2026-11-03T12:48:00Z")),
                    MANAGER_EMAIL,
                    Instant.parse("2026-11-03T13:05:00Z")
            ),
            new MonthlySeedPlan(
                    YearMonth.of(2026, 11),
                    new CsvSeedSpec("comprobantes_2026_11.csv", SourceType.AFIP_SALES,
                            ANALYST_EMAIL, Instant.parse("2026-12-02T13:10:00Z")),
                    new CsvSeedSpec("extracto_bancario_2026_11.csv", SourceType.BANK_STATEMENT,
                            ANALYST_EMAIL, Instant.parse("2026-12-02T13:18:00Z")),
                    SENIOR_AUDITOR_EMAIL,
                    Instant.parse("2026-12-02T13:30:00Z")
            ),
            new MonthlySeedPlan(
                    YearMonth.of(2026, 12),
                    new CsvSeedSpec("comprobantes_2026_12.csv", SourceType.AFIP_PURCHASES,
                            ANALYST_EMAIL, Instant.parse("2026-12-14T16:10:00Z")),
                    new CsvSeedSpec("extracto_bancario_2026_12.csv", SourceType.BANK_STATEMENT,
                            DEMO_ANALYST_EMAIL, Instant.parse("2026-12-14T16:18:00Z")),
                    SENIOR_AUDITOR_EMAIL,
                    Instant.parse("2026-12-14T16:30:00Z")
            )
    );

    private final DemoSeedProperties properties;
    private final DataSource dataSource;
    private final JdbcTemplate jdbcTemplate;
    private final JpaUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final IngestionUseCase ingestionUseCase;
    private final IngestionBatchJpaRepository batchRepository;
    private final ReconciliationEngine reconciliationEngine;
    private final ReconciliationAnomalyJpaRepository anomalyRepository;
    private final AnomalyWorkflowService anomalyWorkflowService;
    private final AuditTrailRecorder auditTrailRecorder;

    public DemoDataSeedRunner(
            DemoSeedProperties properties,
            DataSource dataSource,
            JdbcTemplate jdbcTemplate,
            JpaUserRepository userRepository,
            PasswordEncoder passwordEncoder,
            IngestionUseCase ingestionUseCase,
            IngestionBatchJpaRepository batchRepository,
            ReconciliationEngine reconciliationEngine,
            ReconciliationAnomalyJpaRepository anomalyRepository,
            AnomalyWorkflowService anomalyWorkflowService,
            AuditTrailRecorder auditTrailRecorder
    ) {
        this.properties = properties;
        this.dataSource = dataSource;
        this.jdbcTemplate = jdbcTemplate;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.ingestionUseCase = ingestionUseCase;
        this.batchRepository = batchRepository;
        this.reconciliationEngine = reconciliationEngine;
        this.anomalyRepository = anomalyRepository;
        this.anomalyWorkflowService = anomalyWorkflowService;
        this.auditTrailRecorder = auditTrailRecorder;
    }

    @Override
    public void run(ApplicationArguments args) {
        executeIfEnabled();
    }

    /**
     * Entry point guarded by APP_SEED_DEMO_ENABLED; safe to invoke multiple times.
     */
    public SeedExecutionSummary executeIfEnabled() {
        if (!properties.enabled()) {
            log.info("Demo data seed is disabled (APP_SEED_DEMO_ENABLED=false); skipping.");
            return SeedExecutionSummary.disabled(properties.tenantId());
        }
        return seedTenant(properties.tenantId());
    }

    /**
     * Idempotently seeds the demo dataset for a specific tenant under a DB-level advisory lock.
     */
    public SeedExecutionSummary seedTenant(String rawTenantId) {
        String tenantId = (rawTenantId == null || rawTenantId.isBlank())
                ? DemoSeedProperties.DEFAULT_TENANT_ID
                : rawTenantId.trim();

        Map<String, LoadedCsv> loadedCsvs = loadAllSeedCsvs();

        if (isAlreadySeeded(tenantId, loadedCsvs)) {
            log.info(
                    "Demo data seed skipped for tenant '{}': all {} seed users and {} CSV batches already exist.",
                    tenantId,
                    DEMO_USERS.size(),
                    loadedCsvs.size()
            );
            return SeedExecutionSummary.alreadySeeded(tenantId);
        }

        String lockName = buildLockName(tenantId);
        try (Connection lockConnection = dataSource.getConnection()) {
            if (!acquireAdvisoryLock(lockConnection, lockName)) {
                log.warn(
                        "Demo data seed skipped for tenant '{}': advisory lock '{}' could not be acquired within {}s.",
                        tenantId,
                        lockName,
                        ADVISORY_LOCK_TIMEOUT_SECONDS
                );
                return SeedExecutionSummary.alreadySeeded(tenantId);
            }

            try {
                // Re-check inside the lock to prevent concurrent startup races (e.g. Azure Container Apps replicas).
                if (isAlreadySeeded(tenantId, loadedCsvs)) {
                    log.info(
                            "Demo data seed skipped for tenant '{}' after acquiring lock: dataset already initialized.",
                            tenantId
                    );
                    return SeedExecutionSummary.alreadySeeded(tenantId);
                }

                return performSeed(tenantId, loadedCsvs);
            } finally {
                releaseAdvisoryLock(lockConnection, lockName);
            }
        } catch (SQLException ex) {
            throw new IllegalStateException("Failed to coordinate demo data seed advisory lock for tenant " + tenantId, ex);
        }
    }

    private SeedExecutionSummary performSeed(String tenantId, Map<String, LoadedCsv> loadedCsvs) {
        log.info("Starting idempotent demo data seed for tenant '{}'...", tenantId);

        int auditEventsCreated = 0;

        // 1. Seed corporate users across ADMIN, SUPERVISOR, and ANALYST roles
        UserSeedResult userSeedResult = seedUsers(tenantId);
        Map<String, User> usersByEmail = userSeedResult.usersByEmail();
        auditEventsCreated += userSeedResult.auditEventsRecorded();

        // 2. Process all 10 CSV files month-by-month through the real ingestion & reconciliation engines
        int batchesCreated = 0;
        int recordsProcessed = 0;
        int anomaliesCreated = 0;
        Set<Long> seenAnomalyIds = collectExistingAnomalyIds(tenantId);

        for (MonthlySeedPlan monthPlan : MONTHLY_PLANS) {
            BatchSeedOutcome ledgerOutcome = ingestSeedCsv(tenantId, monthPlan.comprobantes(), loadedCsvs, usersByEmail);
            if (ledgerOutcome.created()) {
                batchesCreated++;
                recordsProcessed += ledgerOutcome.processedRows();
                auditEventsCreated++;
            }

            BatchSeedOutcome bankOutcome = ingestSeedCsv(tenantId, monthPlan.bankStatement(), loadedCsvs, usersByEmail);
            if (bankOutcome.created()) {
                batchesCreated++;
                recordsProcessed += bankOutcome.processedRows();
                auditEventsCreated++;
            }

            User reconciler = usersByEmail.get(monthPlan.reconciledByEmail());
            ReconciliationRunResponse runResult = runAs(reconciler, () -> reconciliationEngine.run(tenantId));
            anomaliesCreated += runResult.newAnomaliesCreated();

            // Align newly created anomaly detection timestamps to the monthly reconciliation window
            List<ReconciliationAnomaly> newlyCreatedAnomalies = anomalyRepository
                    .findByTenantIdAndDeletedAtIsNullOrderByIssueDateAscIdAsc(tenantId)
                    .stream()
                    .filter(anomaly -> seenAnomalyIds.add(anomaly.getId()))
                    .toList();

            alignAnomalyCreatedAt(newlyCreatedAnomalies, monthPlan.reconciledAt());

            if (runResult.newAnomaliesCreated() > 0 || ledgerOutcome.created() || bankOutcome.created()) {
                auditTrailRecorder.record(new AuditTrailRecorder.AuditEntryCommand(
                        tenantId,
                        "RECONCILIATION_RESULT",
                        ledgerOutcome.batchId() != null ? ledgerOutcome.batchId() : 0L,
                        "RECONCILIATION_RUN",
                        null,
                        "COMPLETED",
                        reconciler.getId(),
                        reconciler.getRole().name(),
                        "Conciliación mensual período " + monthPlan.period()
                                + " (" + runResult.newAnomaliesCreated() + " desvíos nuevos detectados).",
                        buildReconciliationMetadataJson(monthPlan.period(), runResult)
                ), monthPlan.reconciledAt());
                auditEventsCreated++;
            }
        }

        // 3. Apply realistic anomaly lifecycle workflows across the 5-month timeline
        TransitionSummary transitionSummary = applyAnomalyLifecycles(tenantId, usersByEmail);
        auditEventsCreated += transitionSummary.auditEventsRecorded();

        Map<AnomalyStatus, Integer> statusBreakdown = countAnomaliesByStatus(tenantId);
        int totalFinancialRecords = countFinancialRecords(tenantId);
        int totalAuditLogs = countAuditLogs(tenantId);

        log.info(
                "Completed demo data seed for tenant '{}': usersCreated={}, csvBatchesCreated={}, "
                        + "recordsProcessed={} (totalRecords={}), anomaliesCreated={}, anomaliesTransitioned={}, "
                        + "auditEventsCreated={} (totalAuditLogs={}), anomalyStatusBreakdown={}",
                tenantId,
                userSeedResult.createdCount(),
                batchesCreated,
                recordsProcessed,
                totalFinancialRecords,
                anomaliesCreated,
                transitionSummary.anomaliesTransitioned(),
                auditEventsCreated,
                totalAuditLogs,
                statusBreakdown
        );

        return new SeedExecutionSummary(
                tenantId,
                SeedOutcomeStatus.EXECUTED,
                userSeedResult.createdCount(),
                batchesCreated,
                recordsProcessed,
                anomaliesCreated,
                transitionSummary.anomaliesTransitioned(),
                auditEventsCreated
        );
    }

    private boolean isAlreadySeeded(String tenantId, Map<String, LoadedCsv> loadedCsvs) {
        for (DemoUserSpec spec : DEMO_USERS) {
            if (!userRepository.existsByTenantIdAndEmail(tenantId, spec.email())) {
                return false;
            }
        }
        for (LoadedCsv csv : loadedCsvs.values()) {
            boolean batchExists = batchRepository.existsByTenantIdAndFileHashAndStatusNotAndDeletedAtIsNull(
                    tenantId,
                    csv.sha256(),
                    IngestionStatus.FAILED
            );
            if (!batchExists) {
                return false;
            }
        }
        return true;
    }

    private UserSeedResult seedUsers(String tenantId) {
        Map<String, User> usersByEmail = new HashMap<>();
        int createdCount = 0;
        int auditEvents = 0;

        // First ensure the manager user exists so we always have an ADMIN actor for USER_CREATED audit entries
        User primaryAdmin = resolveOrCreatePrimaryAdmin(tenantId);

        for (DemoUserSpec spec : DEMO_USERS) {
            String normalizedEmail = spec.email().trim().toLowerCase(Locale.ROOT);
            User user = userRepository.findByTenantIdAndEmailAndDeletedAtIsNull(tenantId, normalizedEmail)
                    .orElse(null);

            if (user == null) {
                User created = userRepository.save(new User(
                        tenantId,
                        normalizedEmail,
                        passwordEncoder.encode(properties.defaultPassword()),
                        spec.fullName(),
                        spec.role()
                ));
                alignUserCreatedAt(created.getId(), spec.createdAt());
                User actor = primaryAdmin != null ? primaryAdmin : created;
                auditTrailRecorder.record(new AuditTrailRecorder.AuditEntryCommand(
                        tenantId,
                        "USER",
                        created.getId(),
                        "USER_CREATED",
                        null,
                        created.getRole().name(),
                        actor.getId(),
                        actor.getRole().name(),
                        "Alta de usuario corporativo " + created.getEmail() + " (" + created.getRole() + ").",
                        null
                ), spec.createdAt());
                user = created;
                createdCount++;
                auditEvents++;
            }
            usersByEmail.put(normalizedEmail, user);
        }

        return new UserSeedResult(usersByEmail, createdCount, auditEvents);
    }

    private User resolveOrCreatePrimaryAdmin(String tenantId) {
        return userRepository.findByTenantIdAndEmailAndDeletedAtIsNull(tenantId, MANAGER_EMAIL)
                .orElseGet(() -> userRepository.findByTenantIdAndDeletedAtIsNullOrderByCreatedAtDesc(
                                tenantId,
                                org.springframework.data.domain.PageRequest.of(0, 20)
                        ).stream()
                        .filter(user -> user.getRole() == UserRole.ADMIN && user.isActive())
                        .findFirst()
                        .orElse(null));
    }

    private BatchSeedOutcome ingestSeedCsv(
            String tenantId,
            CsvSeedSpec spec,
            Map<String, LoadedCsv> loadedCsvs,
            Map<String, User> usersByEmail
    ) {
        LoadedCsv csv = loadedCsvs.get(spec.filename());
        if (batchRepository.existsByTenantIdAndFileHashAndStatusNotAndDeletedAtIsNull(
                tenantId,
                csv.sha256(),
                IngestionStatus.FAILED
        )) {
            return new BatchSeedOutcome(null, false, 0);
        }

        User uploader = usersByEmail.get(spec.uploadedByEmail());
        try {
            IngestionBatchResponse response = runAs(uploader, () -> ingestionUseCase.uploadAndProcess(
                    new IngestionUseCase.UploadCsvCommand(
                            tenantId,
                            spec.sourceType(),
                            CsvFilename.of(spec.filename()),
                            csv.bytes(),
                            uploader.getId()
                    )
            ));

            alignBatchCreatedAt(response.id(), spec.uploadedAt());

            auditTrailRecorder.record(new AuditTrailRecorder.AuditEntryCommand(
                    tenantId,
                    "INGESTION_BATCH",
                    response.id(),
                    "BATCH_UPLOADED",
                    IngestionStatus.PENDING.name(),
                    response.status().name(),
                    uploader.getId(),
                    uploader.getRole().name(),
                    "Importación de archivo " + spec.filename() + " (" + response.processedRows() + " registros procesados).",
                    "{\"filename\":\"" + spec.filename() + "\",\"sourceType\":\"" + spec.sourceType().name()
                            + "\",\"processedRows\":" + response.processedRows() + "}"
            ), spec.uploadedAt());

            return new BatchSeedOutcome(response.id(), true, response.processedRows());
        } catch (DuplicateIngestionFileException ex) {
            log.debug("Seed CSV '{}' already present for tenant '{}'; skipping.", spec.filename(), tenantId);
            return new BatchSeedOutcome(null, false, 0);
        }
    }

    private TransitionSummary applyAnomalyLifecycles(String tenantId, Map<String, User> usersByEmail) {
        User analyst = usersByEmail.get(ANALYST_EMAIL);
        User demoAnalyst = usersByEmail.get(DEMO_ANALYST_EMAIL);
        User seniorAuditor = usersByEmail.get(SENIOR_AUDITOR_EMAIL);
        User manager = usersByEmail.get(MANAGER_EMAIL);

        List<ReconciliationAnomaly> anomalies = anomalyRepository
                .findByTenantIdAndDeletedAtIsNullOrderByIssueDateAscIdAsc(tenantId);

        int transitionedCount = 0;
        int auditEvents = 0;

        for (ReconciliationAnomaly anomaly : anomalies) {
            if (anomaly.getStatus() != AnomalyStatus.DETECTED) {
                continue;
            }

            YearMonth period = YearMonth.from(anomaly.getIssueDate());
            Instant detectedAt = anomaly.getCreatedAt();
            LifecyclePlan plan = buildLifecyclePlan(anomaly, period, detectedAt, analyst, demoAnalyst, seniorAuditor, manager);
            if (plan.steps().isEmpty()) {
                continue;
            }

            boolean transitionedThisAnomaly = false;
            for (TransitionStep step : plan.steps()) {
                runAs(step.actor(), () -> anomalyWorkflowService.transitionStatus(
                        anomaly.getId(),
                        new TransitionAnomalyRequest(step.targetStatus(), step.note()),
                        toAuthenticatedUser(step.actor()),
                        step.occurredAt()
                ));
                transitionedThisAnomaly = true;
                auditEvents++;
            }
            if (transitionedThisAnomaly) {
                transitionedCount++;
            }
        }

        return new TransitionSummary(transitionedCount, auditEvents);
    }

    private LifecyclePlan buildLifecyclePlan(
            ReconciliationAnomaly anomaly,
            YearMonth period,
            Instant detectedAt,
            User analyst,
            User demoAnalyst,
            User seniorAuditor,
            User manager
    ) {
        String ruleCode = anomaly.getRuleCode();
        AnomalySeverity severity = anomaly.getSeverity();

        // August & September 2026: historical closed months -> 100% CLOSED with full audit trail
        if (period.equals(YearMonth.of(2026, 8))) {
            if (DuplicateRecordRuleStrategy.RULE_CODE.equals(ruleCode)) {
                return closedWorkflow(
                        demoAnalyst,
                        seniorAuditor,
                        detectedAt,
                        "Se inicia verificación del comprobante duplicado contra el libro IVA Compras.",
                        AnomalyStatus.OBSERVED,
                        "Confirmado comprobante cargado dos veces en lote de compras; se solicitó reversa del asiento duplicado en ERP.",
                        "Anulación validada por supervisión. Asiento contable regularizado y desvío cerrado."
                );
            }
            if (severity == AnomalySeverity.LOW) {
                return closedWorkflow(
                        analyst,
                        seniorAuditor,
                        detectedAt,
                        "Revisión de diferencia menor en débito de Banco Galicia.",
                        AnomalyStatus.RECONCILED,
                        "Diferencia de $1.850,00 correspondiente a comisión bancaria de transferencia; imputada en cuenta Gastos Bancarios.",
                        "Imputación verificada con extracto bancario. Cierre aprobado."
                );
            }
            return closedWorkflow(
                    analyst,
                    manager,
                    detectedAt,
                    "Análisis de desvío medio entre factura de proveedor y transferencia bancaria.",
                    AnomalyStatus.RECONCILED,
                    "Desvío originado por retención de IIBB CABA aplicada al momento del pago y omitida en el comprobante original; certificado adjunto.",
                    "Certificado de retención IIBB validado por gerencia. Caso cerrado."
            );
        }

        if (period.equals(YearMonth.of(2026, 9))) {
            if (UnmatchedCounterpartRuleStrategy.RULE_CODE.equals(ruleCode)) {
                return closedWorkflow(
                        analyst,
                        seniorAuditor,
                        detectedAt,
                        "Seguimiento de cobranza de cliente sin acreditación dentro de la ventana de ±3 días.",
                        AnomalyStatus.RECONCILED,
                        "Transferencia del cliente acreditada el 02/10 por clearing interbancario; comprobante de depósito verificado con Tesorería.",
                        "Acreditación confirmada en extracto de octubre. Cierre definitivo."
                );
            }
            if (severity == AnomalySeverity.HIGH) {
                return closedWorkflow(
                        analyst,
                        manager,
                        detectedAt,
                        "Revisión prioritaria por diferencia significativa en acreditación de cobranza.",
                        AnomalyStatus.RECONCILED,
                        "Corresponde a retención de Impuesto a las Ganancias RG 830 practicada por el cliente; registrada en cuenta Retenciones Sufridas.",
                        "Conciliación fiscal validada contra certificado SICORE. Cierre aprobado."
                );
            }
            return closedWorkflow(
                    demoAnalyst,
                    seniorAuditor,
                    detectedAt,
                    "Verificación de diferencia menor en cobranza acreditada en Banco Santander.",
                    AnomalyStatus.RECONCILED,
                    "Gasto de gestión bancaria de $2.400,00 descontado automáticamente en acreditación; contabilizado en gastos financieros.",
                    "Ajuste contable conforme a política de tesorería. Caso cerrado."
            );
        }

        // October 2026: mostly CLOSED, 1 RECONCILED pending final supervisor closure
        if (period.equals(YearMonth.of(2026, 10))) {
            if (UnmatchedCounterpartRuleStrategy.RULE_CODE.equals(ruleCode)) {
                return new LifecyclePlan(List.of(
                        new TransitionStep(
                                AnomalyStatus.IN_REVIEW,
                                analyst,
                                detectedAt.plusSeconds(24L * 3600 + 1800),
                                "Verificación de factura de fin de mes sin débito bancario asociado."
                        ),
                        new TransitionStep(
                                AnomalyStatus.RECONCILED,
                                analyst,
                                detectedAt.plusSeconds(72L * 3600 + 3600),
                                "Pago cursado mediante e-cheq diferido con acreditación confirmada en noviembre; pendiente de cierre por supervisión."
                        )
                ));
            }
            if (DuplicateRecordRuleStrategy.RULE_CODE.equals(ruleCode)) {
                return closedWorkflow(
                        demoAnalyst,
                        seniorAuditor,
                        detectedAt,
                        "Revisión de posible factura duplicada de combustible corporativo.",
                        AnomalyStatus.OBSERVED,
                        "Se verificó duplicación del comprobante en el archivo de compras; el débito bancario fue único y correcto.",
                        "Depuración contable confirmada en mayor auxiliar de proveedores. Cerrado."
                );
            }
            if (severity == AnomalySeverity.CRITICAL) {
                return closedWorkflow(
                        analyst,
                        manager,
                        detectedAt,
                        "Escalamiento inmediato por desvío crítico de importe en proveedor tecnológico.",
                        AnomalyStatus.RECONCILED,
                        "El proveedor emitió nota de crédito parcial por equipamiento entregado en segunda etapa; saldo pendiente reprogramado en presupuesto.",
                        "Documentación respaldatoria y nota de crédito auditadas por Gerencia de Auditoría. Cerrado."
                );
            }
            if (severity == AnomalySeverity.MEDIUM) {
                return closedWorkflow(
                        analyst,
                        seniorAuditor,
                        detectedAt,
                        "Revisión de diferencia media por percepción impositiva en orden de pago.",
                        AnomalyStatus.RECONCILED,
                        "Percepción de IVA no incluida en la orden de pago original; se emitió pago complementario y se ajustó el mayor.",
                        "Regularización confirmada. Anomalía cerrada."
                );
            }
            return closedWorkflow(
                    demoAnalyst,
                    seniorAuditor,
                    detectedAt,
                    "Control de comisión bancaria en transferencia de Banco Nación.",
                    AnomalyStatus.RECONCILED,
                    "Comisión interbancaria de $3.150,00 conciliada contra resumen mensual del banco.",
                    "Aprobado y cerrado por auditoría."
            );
        }

        // November 2026: realistic mix of CLOSED, OBSERVED, and IN_REVIEW
        if (period.equals(YearMonth.of(2026, 11))) {
            if (AmountMismatchRuleStrategy.RULE_CODE.equals(ruleCode) && severity == AnomalySeverity.HIGH) {
                return closedWorkflow(
                        analyst,
                        seniorAuditor,
                        detectedAt,
                        "Análisis de retención impositiva en acreditación de cobranza.",
                        AnomalyStatus.RECONCILED,
                        "Retención IIBB Provincia de Buenos Aires (ARBA) registrada en asiento de ajuste con comprobante respaldo.",
                        "Certificado ARBA verificado. Desvío cerrado."
                );
            }
            if (AmountMismatchRuleStrategy.RULE_CODE.equals(ruleCode) && severity == AnomalySeverity.CRITICAL) {
                return new LifecyclePlan(List.of(
                        new TransitionStep(
                                AnomalyStatus.IN_REVIEW,
                                analyst,
                                detectedAt.plusSeconds(36L * 3600),
                                "En revisión prioritaria con Tesorería y Comercial por acreditación parcial de cobranza mayorista."
                        )
                ));
            }
            if (DuplicateRecordRuleStrategy.RULE_CODE.equals(ruleCode)) {
                return new LifecyclePlan(List.of(
                        new TransitionStep(
                                AnomalyStatus.IN_REVIEW,
                                demoAnalyst,
                                detectedAt.plusSeconds(28L * 3600),
                                "Control de doble registro de acreditación en extracto bancario."
                        ),
                        new TransitionStep(
                                AnomalyStatus.OBSERVED,
                                demoAnalyst,
                                detectedAt.plusSeconds(80L * 3600),
                                "Confirmada duplicación en el extracto bancario; se elevó reclamo formal al ejecutivo de cuentas para regularización."
                        )
                ));
            }
            return new LifecyclePlan(List.of(
                    new TransitionStep(
                            AnomalyStatus.IN_REVIEW,
                            demoAnalyst,
                            detectedAt.plusSeconds(48L * 3600),
                            "En seguimiento con el cliente por transferencia correspondiente a facturación del 30/11."
                    )
            ));
        }

        // December 2026 (open current month): 1 IN_REVIEW, all remaining 5 stay DETECTED (actionable inbox!)
        if (period.equals(YearMonth.of(2026, 12)) && DuplicateRecordRuleStrategy.RULE_CODE.equals(ruleCode)) {
            return new LifecyclePlan(List.of(
                    new TransitionStep(
                            AnomalyStatus.IN_REVIEW,
                            analyst,
                            Instant.parse("2026-12-14T18:10:00Z"),
                            "Tomado para verificación urgente antes del cierre de pagos semanal de proveedores."
                    )
            ));
        }

        return new LifecyclePlan(List.of());
    }

    private LifecyclePlan closedWorkflow(
            User analyst,
            User closer,
            Instant detectedAt,
            String reviewNote,
            AnomalyStatus intermediateStatus,
            String resolutionNote,
            String closureNote
    ) {
        return new LifecyclePlan(List.of(
                new TransitionStep(
                        AnomalyStatus.IN_REVIEW,
                        analyst,
                        detectedAt.plusSeconds(22L * 3600 + 900),
                        reviewNote
                ),
                new TransitionStep(
                        intermediateStatus,
                        analyst,
                        detectedAt.plusSeconds(68L * 3600 + 2700),
                        resolutionNote
                ),
                new TransitionStep(
                        AnomalyStatus.CLOSED,
                        closer,
                        detectedAt.plusSeconds(118L * 3600 + 1800),
                        closureNote
                )
        ));
    }

    private Map<String, LoadedCsv> loadAllSeedCsvs() {
        Map<String, LoadedCsv> loaded = new HashMap<>();
        for (MonthlySeedPlan plan : MONTHLY_PLANS) {
            loadCsv(loaded, plan.comprobantes().filename());
            loadCsv(loaded, plan.bankStatement().filename());
        }
        return loaded;
    }

    private void loadCsv(Map<String, LoadedCsv> target, String filename) {
        ClassPathResource resource = new ClassPathResource(SEED_CLASSPATH_PREFIX + filename);
        if (!resource.exists()) {
            throw new IllegalStateException("Required demo seed CSV resource not found on classpath: "
                    + SEED_CLASSPATH_PREFIX + filename);
        }
        try {
            byte[] bytes = resource.getContentAsByteArray();
            target.put(filename, new LoadedCsv(filename, bytes, HashUtils.sha256Hex(bytes)));
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to read demo seed CSV resource: " + filename, ex);
        }
    }

    private Set<Long> collectExistingAnomalyIds(String tenantId) {
        Set<Long> ids = new HashSet<>();
        for (ReconciliationAnomaly anomaly : anomalyRepository
                .findByTenantIdAndDeletedAtIsNullOrderByIssueDateAscIdAsc(tenantId)) {
            ids.add(anomaly.getId());
        }
        return ids;
    }

    private void alignUserCreatedAt(Long userId, Instant createdAt) {
        updateTimestampsUtc("UPDATE users SET created_at = ?, updated_at = ? WHERE id = ?", createdAt, userId);
    }

    private void alignBatchCreatedAt(Long batchId, Instant createdAt) {
        updateTimestampsUtc("UPDATE ingestion_batches SET created_at = ?, updated_at = ? WHERE id = ?", createdAt, batchId);
    }

    private void alignAnomalyCreatedAt(List<ReconciliationAnomaly> anomalies, Instant baseTimestamp) {
        int offsetMinutes = 0;
        for (ReconciliationAnomaly anomaly : anomalies) {
            Instant detectedAt = baseTimestamp.plusSeconds(offsetMinutes * 60L);
            updateTimestampsUtc(
                    "UPDATE reconciliation_anomalies SET created_at = ?, updated_at = ? WHERE id = ?",
                    detectedAt,
                    anomaly.getId()
            );
            offsetMinutes += 2;
        }
    }

    private void updateTimestampsUtc(String sql, Instant timestamp, Long id) {
        Timestamp ts = Timestamp.from(timestamp);
        jdbcTemplate.update(sql, ps -> {
            Calendar utc = Calendar.getInstance(TimeZone.getTimeZone(ZoneOffset.UTC));
            ps.setTimestamp(1, ts, utc);
            ps.setTimestamp(2, ts, utc);
            ps.setLong(3, id);
        });
    }

    private Map<AnomalyStatus, Integer> countAnomaliesByStatus(String tenantId) {
        Map<AnomalyStatus, Integer> counts = new EnumMap<>(AnomalyStatus.class);
        for (ReconciliationAnomaly anomaly : anomalyRepository
                .findByTenantIdAndDeletedAtIsNullOrderByIssueDateAscIdAsc(tenantId)) {
            counts.merge(anomaly.getStatus(), 1, Integer::sum);
        }
        return counts;
    }

    private int countFinancialRecords(String tenantId) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM financial_records WHERE tenant_id = ? AND deleted_at IS NULL",
                Integer.class,
                tenantId
        );
        return count != null ? count : 0;
    }

    private int countAuditLogs(String tenantId) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM audit_logs WHERE tenant_id = ?",
                Integer.class,
                tenantId
        );
        return count != null ? count : 0;
    }

    private static String buildReconciliationMetadataJson(YearMonth period, ReconciliationRunResponse response) {
        return "{\"period\":\"" + period
                + "\",\"totalFindings\":" + response.totalFindings()
                + ",\"newAnomaliesCreated\":" + response.newAnomaliesCreated()
                + ",\"skippedExisting\":" + response.skippedExisting() + "}";
    }

    private static String buildLockName(String tenantId) {
        String raw = "auditflow_demo_seed_" + tenantId;
        return raw.length() <= 64 ? raw : raw.substring(0, 64);
    }

    private static boolean acquireAdvisoryLock(Connection connection, String lockName) throws SQLException {
        try (PreparedStatement ps = connection.prepareStatement("SELECT GET_LOCK(?, ?)")) {
            ps.setString(1, lockName);
            ps.setInt(2, ADVISORY_LOCK_TIMEOUT_SECONDS);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() && rs.getInt(1) == 1;
            }
        }
    }

    private static void releaseAdvisoryLock(Connection connection, String lockName) {
        try (PreparedStatement ps = connection.prepareStatement("SELECT RELEASE_LOCK(?)")) {
            ps.setString(1, lockName);
            ps.executeQuery();
        } catch (SQLException ex) {
            log.warn("Failed to release demo seed advisory lock '{}': {}", lockName, ex.getMessage());
        }
    }

    private static AuthenticatedUser toAuthenticatedUser(User user) {
        return new AuthenticatedUser(user.getId(), user.getTenantId(), user.getEmail(), user.getRole());
    }

    private static <T> T runAs(User user, Supplier<T> action) {
        SecurityContext previous = SecurityContextHolder.getContext();
        try {
            SecurityContext tempContext = SecurityContextHolder.createEmptyContext();
            AuthenticatedUser principal = toAuthenticatedUser(user);
            UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                    principal,
                    null,
                    List.of(new SimpleGrantedAuthority(user.getRole().asAuthority()))
            );
            tempContext.setAuthentication(auth);
            SecurityContextHolder.setContext(tempContext);
            return action.get();
        } finally {
            SecurityContextHolder.setContext(previous);
        }
    }

    private static void runAs(User user, Runnable action) {
        runAs(user, () -> {
            action.run();
            return null;
        });
    }

    public enum SeedOutcomeStatus {
        DISABLED,
        SKIPPED_ALREADY_SEEDED,
        EXECUTED
    }

    public record SeedExecutionSummary(
            String tenantId,
            SeedOutcomeStatus status,
            int usersCreated,
            int csvBatchesCreated,
            int recordsProcessed,
            int anomaliesCreated,
            int anomaliesTransitioned,
            int auditEventsCreated
    ) {
        static SeedExecutionSummary disabled(String tenantId) {
            return new SeedExecutionSummary(tenantId, SeedOutcomeStatus.DISABLED, 0, 0, 0, 0, 0, 0);
        }

        static SeedExecutionSummary alreadySeeded(String tenantId) {
            return new SeedExecutionSummary(tenantId, SeedOutcomeStatus.SKIPPED_ALREADY_SEEDED, 0, 0, 0, 0, 0, 0);
        }
    }

    private record DemoUserSpec(String email, String fullName, UserRole role, Instant createdAt) {
    }

    private record CsvSeedSpec(String filename, SourceType sourceType, String uploadedByEmail, Instant uploadedAt) {
    }

    private record MonthlySeedPlan(
            YearMonth period,
            CsvSeedSpec comprobantes,
            CsvSeedSpec bankStatement,
            String reconciledByEmail,
            Instant reconciledAt
    ) {
    }

    private record LoadedCsv(String filename, byte[] bytes, String sha256) {
    }

    private record UserSeedResult(Map<String, User> usersByEmail, int createdCount, int auditEventsRecorded) {
    }

    private record BatchSeedOutcome(Long batchId, boolean created, int processedRows) {
    }

    private record TransitionStep(AnomalyStatus targetStatus, User actor, Instant occurredAt, String note) {
    }

    private record LifecyclePlan(List<TransitionStep> steps) {
    }

    private record TransitionSummary(int anomaliesTransitioned, int auditEventsRecorded) {
    }
}
