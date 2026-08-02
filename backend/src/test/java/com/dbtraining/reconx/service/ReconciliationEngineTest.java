package com.dbtraining.reconx.service;

import com.dbtraining.reconx.dto.ReconResult;
import com.dbtraining.reconx.model.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * TICKET-ADV040 / ADV041 / ADV042 / ADV047 — TDD: write the test FIRST, then the impl.
 */
class ReconciliationEngineTest {

    private final ReconciliationEngine engine = new ReconciliationEngine();

    @Test
    void testReconcile_exactMatch_returnsMatched() {
        var in  = List.<TradeType>of(equity("EQU-20260603-0001", "100.00", "10"));
        var out = List.<TradeType>of(equity("EQU-20260603-0001", "100.00", "10"));

        List<ReconResult> results = engine.reconcile(in, out, ReconciliationRule.EXACT);

        assertThat(results).hasSize(1);
        assertThat(results.get(0).status()).isEqualTo(ReconResult.Status.MATCHED);
        assertThat(results.get(0).tradeRef()).isEqualTo("EQU-20260603-0001");
    }

    /** TICKET-ADV041 — @ParameterizedTest: each price diff is within the 1% tolerance band. */
    @ParameterizedTest(name = "price diff {0} is within 1% tolerance")
    @ValueSource(strings = {"0.10", "0.50", "0.99"})
    void testReconcile_priceTolerance_withinThreshold(String priceDiff) {
        BigDecimal base  = new BigDecimal("100.00");
        BigDecimal moved = base.add(new BigDecimal(priceDiff));
        var in  = List.<TradeType>of(equity("EQU-20260603-0002", base.toPlainString(), "10"));
        var out = List.<TradeType>of(equity("EQU-20260603-0002", moved.toPlainString(), "10"));

        List<ReconResult> results = engine.reconcile(in, out, ReconciliationRule.PRICE_TOLERANCE_1PCT);

        assertThat(results).hasSize(1);
        assertThat(results.get(0).status()).isEqualTo(ReconResult.Status.MATCHED);
    }

    @Test
    void testReconcile_missingCounterpartyTrade_returnsBreak() {
        var in  = List.<TradeType>of(equity("EQU-20260603-0003", "100.00", "10"));
        var out = List.<TradeType>of();

        List<ReconResult> results = engine.reconcile(in, out, ReconciliationRule.EXACT);

        assertThat(results).hasSize(1);
        assertThat(results.get(0).status()).isEqualTo(ReconResult.Status.BREAK);
        assertThat(results.get(0).discrepancyType()).isEqualTo("MISSING_EXTERNAL");
    }

    @Test
    void testReconcile_emptyInternal_returnsEmpty() {
        List<ReconResult> results = engine.reconcile(List.of(), List.of(), ReconciliationRule.EXACT);
        assertThat(results).isEmpty();
    }

    /** TICKET-ADV047 — all 5 internals have no external match → summary has 0 matched. */
    @Test
    void testReconcile_allMismatched_summaryShowsZeroMatched() {
        List<TradeType> internals = IntStream.rangeClosed(1, 5)
                .mapToObj(i -> equity("EQU-20260603-000" + i, "100.00", "10"))
                .map(e -> (TradeType) e)
                .toList();

        List<ReconResult> results = engine.reconcile(internals, List.of(), ReconciliationRule.EXACT);
        ReconSummary summary = results.stream().collect(new ReconSummaryCollector());

        assertThat(summary.total()).isEqualTo(5);
        assertThat(summary.matched()).isZero();
        assertThat(summary.broken()).isEqualTo(5);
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
