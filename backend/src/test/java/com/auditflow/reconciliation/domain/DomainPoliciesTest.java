package com.auditflow.reconciliation.domain;

import com.auditflow.identity.domain.UserRole;
import com.auditflow.ingestion.domain.SourceType;
import com.auditflow.shared.domain.MoneyAmount;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

class DomainPoliciesTest {

    @Test
    void sourceTypeOwnsDefaultRecordType() {
        assertThat(SourceType.AFIP_PURCHASES.defaultRecordType()).isEqualTo("INVOICE_PURCHASE");
        assertThat(SourceType.AFIP_SALES.defaultRecordType()).isEqualTo("INVOICE_SALE");
        assertThat(SourceType.BANK_STATEMENT.defaultRecordType()).isEqualTo("BANK_MOVEMENT");
        assertThat(SourceType.ERP_LEDGER.defaultRecordType()).isEqualTo("LEDGER_ENTRY");
    }

    @Test
    void supervisoryRoleAndAnomalyClosurePolicyMatch() {
        assertThat(UserRole.ANALYST.isSupervisory()).isFalse();
        assertThat(UserRole.SUPERVISOR.isSupervisory()).isTrue();
        assertThat(UserRole.ADMIN.isSupervisory()).isTrue();

        assertThat(AnomalyStatus.CLOSED.requiresSupervisoryRole()).isTrue();
        assertThat(AnomalyStatus.IN_REVIEW.requiresSupervisoryRole()).isFalse();
        assertThat(AnomalyStatus.RECONCILED.requiresSupervisoryRole()).isFalse();
        assertThat(AnomalyStatus.OBSERVED.requiresSupervisoryRole()).isFalse();
    }

    @Test
    void createsReconciliationAnomalyFromDetectedFinding() {
        var finding = new ReconciliationRuleStrategy.DetectedFinding(
                "DUPLICATE_RECORD",
                AnomalySeverity.HIGH,
                10L,
                11L,
                "30-71123456-9",
                LocalDate.of(2026, 4, 10),
                MoneyAmount.parse("100.00").value(),
                MoneyAmount.parse("200.00").value(),
                MoneyAmount.parse("100.00").value(),
                "Duplicado detectado"
        );

        ReconciliationAnomaly anomaly = ReconciliationAnomaly.fromFinding("tenant-1", finding);

        assertThat(anomaly.getTenantId()).isEqualTo("tenant-1");
        assertThat(anomaly.getRuleCode()).isEqualTo("DUPLICATE_RECORD");
        assertThat(anomaly.getStatus()).isEqualTo(AnomalyStatus.DETECTED);
        assertThat(anomaly.getPrimaryRecordId()).isEqualTo(10L);
        assertThat(anomaly.getSecondaryRecordId()).isEqualTo(11L);
        assertThat(anomaly.getVarianceAmount()).isEqualByComparingTo("100.0000");
    }
}
