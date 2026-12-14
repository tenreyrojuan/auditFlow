package com.auditflow.reconciliation.domain;

import com.auditflow.shared.domain.DomainException;
import org.springframework.http.HttpStatus;

import java.util.EnumSet;
import java.util.Set;

/**
 * State machine for financial anomaly lifecycle:
 * DETECTED -> IN_REVIEW -> RECONCILED | OBSERVED -> CLOSED
 */
public enum AnomalyStatus {
    DETECTED,
    IN_REVIEW,
    RECONCILED,
    OBSERVED,
    CLOSED;

    public Set<AnomalyStatus> allowedNextStates() {
        return switch (this) {
            case DETECTED -> EnumSet.of(IN_REVIEW);
            case IN_REVIEW -> EnumSet.of(RECONCILED, OBSERVED);
            case RECONCILED, OBSERVED -> EnumSet.of(CLOSED);
            case CLOSED -> EnumSet.noneOf(AnomalyStatus.class);
        };
    }

    public boolean canTransitionTo(AnomalyStatus target) {
        return target != null && allowedNextStates().contains(target);
    }

    public boolean requiresSupervisoryRole() {
        return this == CLOSED;
    }

    public AnomalyStatus transitionTo(AnomalyStatus target) {
        if (!canTransitionTo(target)) {
            throw new DomainException(
                    "INVALID_STATE_TRANSITION",
                    "Transición de estado inválida de " + this + " a " + target + ".",
                    HttpStatus.CONFLICT
            );
        }
        return target;
    }
}
