package com.dbtraining.reconx.service;

import com.dbtraining.reconx.repository.TradeRepository;
import com.dbtraining.reconx.repository.entity.Counterparty;
import com.dbtraining.reconx.repository.entity.Trade;

import java.util.NoSuchElementException;

/**
 * TICKET-ADV039 — Optional chaining for null-safe counterparty lookup.
 *
 * The entire method body is a single expression: map → orElseThrow.
 * No isPresent(), no .get(), no null checks.
 */
public class TradeLookupService {

    private final TradeRepository tradeRepo;

    public TradeLookupService(TradeRepository tradeRepo) {
        this.tradeRepo = tradeRepo;
    }

    public Counterparty counterpartyForTradeRef(String tradeRef) {
        return tradeRepo.findByTradeRef(tradeRef)
                .map(Trade::getCounterparty)
                .orElseThrow(() -> new NoSuchElementException(
                        "No counterparty resolvable for trade " + tradeRef));
    }
}
