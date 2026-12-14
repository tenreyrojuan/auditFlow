package com.auditflow.ingestion.domain;

/**
 * Financial data origin type for uploaded batches, owning its canonical financial record classification.
 */
public enum SourceType {

    AFIP_PURCHASES("INVOICE_PURCHASE"),
    AFIP_SALES("INVOICE_SALE"),
    BANK_STATEMENT("BANK_MOVEMENT"),
    ERP_LEDGER("LEDGER_ENTRY");

    private final String defaultRecordType;

    SourceType(String defaultRecordType) {
        this.defaultRecordType = defaultRecordType;
    }

    public String defaultRecordType() {
        return defaultRecordType;
    }
}
