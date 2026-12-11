package com.auditflow.reconciliation.application;

import com.auditflow.reconciliation.domain.ReconciliationRuleStrategy;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * Orchestrates registered ReconciliationRuleStrategy beans (Phase 3).
 */
@Service
public class ReconciliationEngine {

    private final List<ReconciliationRuleStrategy> strategies;

    public ReconciliationEngine(List<ReconciliationRuleStrategy> strategies) {
        this.strategies = List.copyOf(strategies);
    }

    public List<String> registeredRuleCodes() {
        return strategies.stream()
                .map(ReconciliationRuleStrategy::ruleCode)
                .toList();
    }
}
