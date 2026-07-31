# ADR-0002 — Use JSONB for `instruments.metadata`

- Status: Accepted
- Date: 2026-07-31
- Deciders: ReconX team

## Context

Instrument attributes vary significantly by asset class — equities have sector
and exchange, bonds have tenor and issuer, derivatives have underlying and
contract size. Adding a dedicated column per attribute would require a schema
migration every time product introduces a new asset-class attribute, which at
~50k trades/day and 50+ instruments across 5 asset classes happens frequently.

Alternatives considered:
- **One column per attribute** — too rigid; every new attribute requires an ALTER TABLE and a deployment.
- **EAV (Entity-Attribute-Value) table** — flexible but JOIN-heavy; query complexity explodes and schema validation disappears entirely.
- **Separate table per asset class** — cleanest separation but requires a polymorphic join pattern across 5 tables for every instrument lookup.

## Decision

Add a `metadata JSONB NOT NULL DEFAULT '{}'::jsonb` column to `instruments`.
Validation of the JSON shape moves to the application layer (Spring validators).
A GIN index using `jsonb_path_ops` is added to support fast containment queries
(`metadata @> '{"sector":"Banks"}'`).

## Consequences

**Positive**
- New per-asset-class attributes require zero schema migrations — just update the app validation and seed new payloads.
- `jsonb_path_ops` GIN index makes containment queries (`@>`) and path lookups fast even with 50+ instruments scaling to thousands.
- Postgres stores JSONB in binary form — deduplication and path extraction are O(log n), not string parsing.

**Negative**
- Validation moves from the database to the application layer; a bug in the validator can silently store malformed payloads.
- JSONB is Postgres-specific; H2 (used for dev/test) does not support it — the changeset is gated `<dbms type="postgresql"/>` and MARK_RAN on H2.
- Nested path queries (e.g., `metadata->'issuer'->>'country'`) are less readable than a proper column.

---

*Prompt used:* See `docs/adr/README.md` — instantiated for "Use JSONB column for instrument metadata instead of dedicated columns or EAV table."
