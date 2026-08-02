package com.dbtraining.reconx.service;

import com.dbtraining.reconx.dto.ReconResult;
import com.dbtraining.reconx.model.ReconciliationRule;
import com.dbtraining.reconx.model.TradeType;

import java.util.List;

/**
 * TICKET-ADV043 — Orchestrates engine + persistence.
 *
 * Not annotated @Service so it doesn't clash with the Spring context when
 * ReconResultRepository has no registered bean (unit test only).
 */
public class ReconciliationService {

    private final ReconciliationEngine engine;
    private final ReconResultRepository repository;

    public ReconciliationService(ReconciliationEngine engine, ReconResultRepository repository) {
        this.engine     = engine;
        this.repository = repository;
    }

    public List<ReconResult> run(List<TradeType> internal, List<TradeType> external,
                                 ReconciliationRule rule) {
        List<ReconResult> results = engine.reconcile(internal, external, rule);
        repository.saveAll(results);
        return results;
    }
}
