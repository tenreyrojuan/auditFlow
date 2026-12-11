package com.auditflow.identity.domain;

public enum UserRole {
    ANALYST,
    SUPERVISOR,
    ADMIN;

    public String asAuthority() {
        return "ROLE_" + name();
    }
}
