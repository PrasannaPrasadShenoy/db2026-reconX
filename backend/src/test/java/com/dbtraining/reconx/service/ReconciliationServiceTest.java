package com.dbtraining.reconx.service;

import com.dbtraining.reconx.dto.ReconResult;
import com.dbtraining.reconx.model.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Captor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;

/**
 * TICKET-ADV043 — ArgumentCaptor verifies the exact ReconResult list
 * passed to ReconResultRepository.saveAll().
 */
@ExtendWith(MockitoExtension.class)
class ReconciliationServiceTest {

    @Mock
    private ReconResultRepository repository;

    @Captor
    private ArgumentCaptor<List<ReconResult>> captor;

    private final ReconciliationEngine engine = new ReconciliationEngine();

    @Test
    void run_matchedTrade_savesMatchedResult() {
        ReconciliationService service = new ReconciliationService(engine, repository);

        var internal = List.<TradeType>of(equity("EQU-20260603-0001", "100.00", "10"));
        var external = List.<TradeType>of(equity("EQU-20260603-0001", "100.00", "10"));

        service.run(internal, external, ReconciliationRule.EXACT);

        verify(repository).saveAll(captor.capture());
        List<ReconResult> saved = captor.getValue();
        assertThat(saved).hasSize(1);
        assertThat(saved.get(0).status()).isEqualTo(ReconResult.Status.MATCHED);
        assertThat(saved.get(0).tradeRef()).isEqualTo("EQU-20260603-0001");
    }

    @Test
    void run_missingExternal_savesBreakResult() {
        ReconciliationService service = new ReconciliationService(engine, repository);

        var internal = List.<TradeType>of(equity("EQU-20260603-0002", "100.00", "10"));

        service.run(internal, List.of(), ReconciliationRule.EXACT);

        verify(repository).saveAll(captor.capture());
        List<ReconResult> saved = captor.getValue();
        assertThat(saved).hasSize(1);
        assertThat(saved.get(0).status()).isEqualTo(ReconResult.Status.BREAK);
        assertThat(saved.get(0).discrepancyType()).isEqualTo("MISSING_EXTERNAL");
    }

    private EquityTrade equity(String ref, String price, String qty) {
        return EquityTrade.builder()
                .tradeRef(TradeRef.of(ref))
                .instrumentSymbol("SAP.DE")
                .price(new BigDecimal(price))
                .quantity(new BigDecimal(qty))
                .currency("EUR").side(Side.BUY)
                .tradeDate(LocalDate.of(2026, 6, 3))
                .counterpartyId(1L)
                .build();
    }
}
