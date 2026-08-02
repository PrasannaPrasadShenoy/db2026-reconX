package com.dbtraining.reconx.service;

import com.dbtraining.reconx.dto.ReconResult;
import java.util.List;

/**
 * TICKET-ADV043 — Plain repository interface so ReconciliationService can save
 * recon results without coupling to any specific persistence technology.
 * Tests inject a Mockito mock and use ArgumentCaptor to assert what was saved.
 */
public interface ReconResultRepository {
    void saveAll(List<ReconResult> results);
}
