-- =============================================================================
-- V1__init_schema.sql
-- AuditFlow Base Schema (MySQL 8.4 LTS, utf8mb4, UTC TIMESTAMP(6), DECIMAL(19,4))
-- =============================================================================

CREATE TABLE users (
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    tenant_id     VARCHAR(64)  NOT NULL,
    email         VARCHAR(180) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name     VARCHAR(150) NOT NULL,
    role          VARCHAR(30)  NOT NULL,
    active        BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at    TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    deleted_at    TIMESTAMP(6) NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_users_tenant_email UNIQUE (tenant_id, email),
    CONSTRAINT chk_users_role CHECK (role IN ('ANALYST', 'SUPERVISOR', 'ADMIN'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_users_tenant_role_deleted
    ON users (tenant_id, role, deleted_at);

CREATE TABLE ingestion_batches (
    id                BIGINT       NOT NULL AUTO_INCREMENT,
    tenant_id         VARCHAR(64)  NOT NULL,
    source_type       VARCHAR(40)  NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    file_hash         CHAR(64)     NOT NULL,
    status            VARCHAR(30)  NOT NULL DEFAULT 'PENDING',
    total_rows        INT          NOT NULL DEFAULT 0,
    processed_rows    INT          NOT NULL DEFAULT 0,
    failed_rows       INT          NOT NULL DEFAULT 0,
    error_summary     VARCHAR(500) NULL,
    uploaded_by       BIGINT       NOT NULL,
    created_at        TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at        TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    deleted_at        TIMESTAMP(6) NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_ingestion_batches_file_hash UNIQUE (file_hash),
    CONSTRAINT fk_ingestion_batches_uploaded_by FOREIGN KEY (uploaded_by) REFERENCES users (id),
    CONSTRAINT chk_ingestion_batches_status CHECK (status IN ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED')),
    CONSTRAINT chk_ingestion_batches_source CHECK (source_type IN ('AFIP_PURCHASES', 'AFIP_SALES', 'BANK_STATEMENT', 'ERP_LEDGER'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_ingestion_batches_tenant_status_created
    ON ingestion_batches (tenant_id, status, created_at);

CREATE TABLE financial_records (
    id                 BIGINT        NOT NULL AUTO_INCREMENT,
    tenant_id          VARCHAR(64)   NOT NULL,
    batch_id           BIGINT        NOT NULL,
    source_type        VARCHAR(40)   NOT NULL,
    record_type        VARCHAR(30)   NOT NULL,
    cuit               VARCHAR(20)   NOT NULL,
    counterparty_name  VARCHAR(200)  NULL,
    document_number    VARCHAR(64)   NULL,
    issue_date         DATE          NOT NULL,
    currency           CHAR(3)       NOT NULL DEFAULT 'ARS',
    net_amount         DECIMAL(19,4) NOT NULL DEFAULT 0.0000,
    tax_amount         DECIMAL(19,4) NOT NULL DEFAULT 0.0000,
    amount             DECIMAL(19,4) NOT NULL,
    external_reference VARCHAR(128)  NULL,
    row_hash           CHAR(64)      NOT NULL,
    created_at         TIMESTAMP(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at         TIMESTAMP(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    deleted_at         TIMESTAMP(6)  NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_financial_records_batch FOREIGN KEY (batch_id) REFERENCES ingestion_batches (id),
    CONSTRAINT chk_financial_records_source CHECK (source_type IN ('AFIP_PURCHASES', 'AFIP_SALES', 'BANK_STATEMENT', 'ERP_LEDGER'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Composite indexes tuned for high-volume reconciliation joins (tenant + CUIT + date + amount)
CREATE INDEX idx_financial_records_reconciliation
    ON financial_records (tenant_id, cuit, issue_date, amount);

CREATE INDEX idx_financial_records_tenant_source_date
    ON financial_records (tenant_id, source_type, issue_date, deleted_at);

CREATE INDEX idx_financial_records_batch
    ON financial_records (batch_id);

CREATE TABLE reconciliation_anomalies (
    id                  BIGINT        NOT NULL AUTO_INCREMENT,
    tenant_id           VARCHAR(64)   NOT NULL,
    rule_code           VARCHAR(64)   NOT NULL,
    severity            VARCHAR(20)   NOT NULL,
    status              VARCHAR(30)   NOT NULL DEFAULT 'DETECTED',
    primary_record_id   BIGINT        NOT NULL,
    secondary_record_id BIGINT        NULL,
    cuit                VARCHAR(20)   NOT NULL,
    issue_date          DATE          NOT NULL,
    expected_amount     DECIMAL(19,4) NOT NULL DEFAULT 0.0000,
    actual_amount       DECIMAL(19,4) NOT NULL DEFAULT 0.0000,
    variance_amount     DECIMAL(19,4) NOT NULL DEFAULT 0.0000,
    description         VARCHAR(500)  NOT NULL,
    resolution_notes    TEXT          NULL,
    assigned_to         BIGINT        NULL,
    resolved_by         BIGINT        NULL,
    resolved_at         TIMESTAMP(6)  NULL,
    created_at          TIMESTAMP(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at          TIMESTAMP(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    deleted_at          TIMESTAMP(6)  NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_anomalies_primary_record FOREIGN KEY (primary_record_id) REFERENCES financial_records (id),
    CONSTRAINT fk_anomalies_secondary_record FOREIGN KEY (secondary_record_id) REFERENCES financial_records (id),
    CONSTRAINT fk_anomalies_assigned_to FOREIGN KEY (assigned_to) REFERENCES users (id),
    CONSTRAINT fk_anomalies_resolved_by FOREIGN KEY (resolved_by) REFERENCES users (id),
    CONSTRAINT chk_anomalies_severity CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    CONSTRAINT chk_anomalies_status CHECK (status IN ('DETECTED', 'IN_REVIEW', 'RECONCILED', 'OBSERVED', 'CLOSED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_anomalies_tenant_status_date
    ON reconciliation_anomalies (tenant_id, status, issue_date, deleted_at);

CREATE INDEX idx_anomalies_tenant_cuit_date_amount
    ON reconciliation_anomalies (tenant_id, cuit, issue_date, variance_amount);

CREATE INDEX idx_anomalies_tenant_rule_severity
    ON reconciliation_anomalies (tenant_id, rule_code, severity);

-- Strictly append-only immutable audit trail (no updated_at, no deleted_at)
CREATE TABLE audit_logs (
    id             BIGINT       NOT NULL AUTO_INCREMENT,
    tenant_id      VARCHAR(64)  NOT NULL,
    entity_type    VARCHAR(64)  NOT NULL,
    entity_id      BIGINT       NOT NULL,
    action         VARCHAR(64)  NOT NULL,
    previous_state VARCHAR(40)  NULL,
    new_state      VARCHAR(40)  NULL,
    actor_user_id  BIGINT       NOT NULL,
    actor_role     VARCHAR(30)  NOT NULL,
    reason         VARCHAR(500) NULL,
    metadata_json  JSON         NULL,
    occurred_at    TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT fk_audit_logs_actor FOREIGN KEY (actor_user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_audit_logs_tenant_entity_occurred
    ON audit_logs (tenant_id, entity_type, entity_id, occurred_at);

CREATE INDEX idx_audit_logs_tenant_actor_occurred
    ON audit_logs (tenant_id, actor_user_id, occurred_at);
