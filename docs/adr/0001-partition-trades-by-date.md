# ADR-0001 — Partition the `trades` table by `trade_date`

- Status: Accepted
- Date: 2026-07-31
- Deciders: ReconX team

## Context

`trades` is our highest-volume table — ~50k inserts/day, 5-year retention =
~91M rows at steady state. The vast majority of queries (dashboards, recon
runs, analyst lookups) filter by a date range (often a single day or single
month). A single unpartitioned table forces full-table scans for date-range
deletes and complicates archival of older trade data for the 5-year-retention
SLA.

## Decision

Partition `trades` by RANGE on `trade_date`, with one partition per calendar
month. The primary key includes `trade_date` to satisfy Postgres' partitioning
constraint. Child partitions are named `trades_YYYY_MM` and are pre-created
for a rolling 12-month window via a `DO $$ ... $$` block so hard-coded dates
never go stale.

A `trades_default` partition catches any out-of-range inserts so the table
never rejects writes; the maintenance job alerts on unexpected default-partition
inserts.

## Consequences

**Positive**
- Partition pruning eliminates 11/12 of the data on a typical month-filtered query.
- Archival becomes a DDL operation (`DETACH PARTITION`), not a row-level delete.
- Indexes are smaller per partition and faster to maintain.
- EOD recon batch and matview refreshes scan one partition, not the full table.

**Negative**
- Composite PK `(id, trade_date)` complicates JPA `@Id` mapping.
- Cross-partition unique constraints (e.g., `trade_ref`) require a workaround — uniqueness is scoped to `(trade_ref, trade_date)` on the parent.
- Incoming FKs from `settlements` and `recon_breaks` to `trades(id)` cannot reference a non-unique column on the partitioned parent; those FKs are deferred to a follow-up schema evolution sprint.
- Pre-creating partitions is a recurring ops task that must be automated.

---

*Prompt used:* See `docs/adr/README.md` — instantiated for "Partition trades by trade_date using Postgres RANGE partitioning."
