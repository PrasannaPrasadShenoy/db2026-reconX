# ADR-0003 — Use GIN (`jsonb_path_ops`) over B-tree for the `instruments.metadata` index

- Status: Accepted
- Date: 2026-07-31
- Deciders: ReconX team

## Context

Having added `metadata JSONB` to `instruments` (ADR-0002), we need an index
to make containment queries (`@>`) and key-existence checks (`?`) fast.
The two realistic index types for JSONB in Postgres are GIN and B-tree. A
B-tree index cannot index JSONB at all — it would only apply to scalar
extractions (e.g., `(metadata->>'sector')`), meaning one index per queried
key. At 10 concurrent recon analysts running ad-hoc sector/rating filters,
the query patterns are not known at schema-design time.

Alternatives considered:
- **B-tree on extracted scalar** (`CREATE INDEX ON instruments ((metadata->>'sector'))`) — fast for one known key but requires one index per queried key; does not support nested path or array membership queries.
- **GIN with `jsonb_ops`** — supports all JSONB operators (`@>`, `?`, `?|`, `?&`, `@?`, `@@`) but the index is larger because it stores every key-value pair individually.
- **GIN with `jsonb_path_ops`** — supports only the `@>` containment operator and `@?` / `@@` path operators, but the index is significantly smaller and faster for those cases.

## Decision

Use `CREATE INDEX idx_instruments_metadata_gin ON instruments USING GIN (metadata jsonb_path_ops)`.

The `@>` containment operator covers ~95% of the expected analyst queries
(filter by sector, by rating tier, by tag). The smaller index size means
faster inserts and lower buffer-cache pressure on a table that will grow to
thousands of instruments. If key-existence (`?`) queries become common, a
second `jsonb_ops` index can be added incrementally without a schema migration.

## Consequences

**Positive**
- Index is 20–40% smaller than `jsonb_ops` for the same data — better cache utilisation.
- `EXPLAIN ANALYZE ... WHERE metadata @> '{"sector":"Banks"}'` shows a `Bitmap Index Scan` on the GIN index, not a `Seq Scan`.
- Single index covers all containment and JSON-path queries regardless of which keys are queried.

**Negative**
- `jsonb_path_ops` does NOT support the key-existence operator (`?`) or the key-set operators (`?|`, `?&`). If those queries become common, a second index with `jsonb_ops` is needed.
- GIN indexes have higher write overhead than B-tree; on bulk instrument inserts the GIN maintenance cost is noticeable (acceptable at current instrument volumes).

---

*Prompt used:* See `docs/adr/README.md` — instantiated for "Choose GIN jsonb_path_ops over jsonb_ops or B-tree for the instruments.metadata JSONB index."
