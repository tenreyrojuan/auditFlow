package com.auditflow.identity.domain;

/**
 * Operational security roles enforced across AuditFlow endpoints and domain policies.
 */
public enum UserRole {
    ANALYST,
    SUPERVISOR,
    ADMIN;

    public String asAuthority() {
        return "ROLE_" + name();
    }

    public boolean isSupervisory() {
        return this == SUPERVISOR || this == ADMIN;
    }
}
