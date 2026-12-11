package com.auditflow.reconciliation.infrastructure.persistence;

import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * Native SQL / JDBC read & heavy cross-matching repository (CQRS query/reconciliation side).
 * Concrete SQL queries for AFIP/Bank/ERP matching will be added in Phase 3.
 */
@Repository
public class ReconciliationJdbcRepository {

    private final NamedParameterJdbcTemplate jdbcTemplate;

    public ReconciliationJdbcRepository(NamedParameterJdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    protected NamedParameterJdbcTemplate jdbcTemplate() {
        return jdbcTemplate;
    }
}
