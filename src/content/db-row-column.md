## The idea

PostgreSQL and InnoDB are **row stores**: each page holds whole rows, all columns side by side. That suits **OLTP** (online transaction processing): load one order, insert one payment, update one invoice. One row, one page.

It is the wrong layout for **OLAP** (online analytical processing): "total revenue per month over three years". It needs two columns from a hundred million rows, but a row store reads every page, all other columns included. A **column store** keeps each column in its own run of blocks, so the query reads only the columns it names, and those compress very well.

```text
row store (heap page)                  column store (one file/chunk per column)
┌──────────────────────────────┐       id:          1  2  3  4  5 ...
│ 1 | 17 | 9.99 | paid | memo  │       customer_id: 17 17 17 42 42 ...
│ 2 | 17 | 4.50 | paid | memo  │       amount:      9.99 4.50 ...
│ 3 | 17 | 9.99 | refd | memo  │       status:      paid paid refd ...
└──────────────────────────────┘       memo:        (never read by SUM(amount))
```

## How it works inside

**What the row store pays.** A wide `invoices` table of 200,000 rows (7 columns, including a memo and two hash strings) took 7,168 pages. `SELECT sum(amount) FROM invoices` read all 7,168. The same `id, amount` pair copied into a narrow table took 1,088 pages. In a row store the cost of a scan is the width of the row, not the width of the query.

**What a column store does differently:**

1. **Column chunks.** Rows are grouped (a Parquet "row group", a ClickHouse "part", a Snowflake micro-partition), and inside each group every column is stored as its own contiguous array. A query opens only the columns it uses.
2. **Compression that works.** Values of one type sit together, often sorted or repeated, so cheap encodings shrink them a lot: **dictionary** (`paid` becomes 0), **run-length** (`17 ×3`), **delta** (timestamps stored as small gaps), **bit-packing** (a 0–3 code in 2 bits), then a general codec like LZ4 or Zstd on top. Ratios of 5–10× are common, so less I/O and more data fits in memory.
3. **Skipping data.** Each chunk keeps min/max statistics (zone maps). `WHERE created_at >= '2026-01-01'` skips every chunk whose max is older, without reading it.
4. **Vectorized execution.** Instead of passing one row at a time through each plan node (PostgreSQL's model), the engine processes a batch of a few thousand values of one column in a tight loop the CPU can run with SIMD instructions: far fewer function calls per value.
5. **Late materialization.** Filter on `status`, get the matching positions, and only then fetch `amount` for those positions. Full rows are stitched together only for the final result, if at all.

**What it costs.** Inserting one row appends to every column's array, and an update rewrites compressed chunks. So column stores batch writes: ClickHouse writes each insert as a new part and merges parts in the background; others keep a small row-oriented delta store and mark deletions in a bitmap. Bulk loads are cheap; single-row `UPDATE`s and point lookups are not.

**Where each one fits:**

| | Row store | Column store |
|---|---|---|
| Typical query | `WHERE id = ?`, a few rows, all columns | Aggregate millions of rows, few columns |
| Writes | Single rows, constant, transactional | Batches; updates and deletes are expensive |
| Examples | PostgreSQL, MySQL InnoDB, SQLite | ClickHouse, DuckDB, BigQuery, Redshift, Snowflake, Parquet files |
| Scales by | Indexes, the buffer pool | Compression, zone maps, many cores |

The usual architecture runs both: PostgreSQL or MySQL serves the app, and change data capture or a nightly export copies data into a warehouse for reporting. PostgreSQL itself only ships the row-based `heap` access method; columnar storage there comes from extensions such as Citus columnar (`CREATE TABLE ... USING columnar`).

## Code you will write

Seeing the row-store cost in PostgreSQL:

```sql
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF)
SELECT sum(amount) FROM invoices;
--  Parallel Seq Scan on invoices
--    Buffers: shared hit=2112 read=5056      -- 7,168 pages: every column read

SELECT pg_relation_size('invoices') / 8192 AS pages;   -- 7168
```

Two row-store tricks that act a little like a column store:

```sql
-- 1. A covering index: the planner can answer from the index alone
--    (an Index Only Scan) when the visibility map says the pages are all-visible.
CREATE INDEX invoices_created_amount ON invoices (created_at) INCLUDE (amount);

-- 2. A pre-aggregated rollup, refreshed on a schedule
CREATE MATERIALIZED VIEW revenue_by_day AS
SELECT date_trunc('day', created_at) AS day, sum(amount) AS revenue
FROM invoices GROUP BY 1;
REFRESH MATERIALIZED VIEW revenue_by_day;
```

Large values help too: when a row would exceed about 2 KB, PostgreSQL **TOAST** compresses its biggest values and, if still too large, moves them out of line into a side table. A long `memo` then barely widens the heap pages, and is only fetched when you select it.

## Coming from Rails

| Rails | What happens in a row store |
|---|---|
| `Invoice.sum(:amount)` | One `SELECT sum(amount)`: a full scan of every page, all columns |
| `Invoice.pluck(:amount)` | Less data on the wire; the **same pages** read on the server |
| `Invoice.select(:id, :amount)` | Same: projection saves network and Ruby objects, not I/O |
| `Invoice.group(:status).count` on the primary | Fine at 100k rows; at 100M it competes with web traffic for the buffer pool |

Where it breaks: a dashboard that is fast in development (10k rows, all cached) becomes the slowest query in production. A `connects_to` replica moves that load elsewhere but keeps the row layout; only a warehouse changes it.

## Gotchas

- **`SELECT col` is not cheaper I/O in a row store.** Only an index-only scan or TOAST avoids reading the other columns.
- **Don't run your app on a column store.** Single-row updates and lookups by id are slow, and most have weak or no multi-row transactions.
- **Tiny inserts into a column store** create many small parts or files; batch them.
- **Sort order matters for columnar compression.** Data sorted by `(customer_id, created_at)` compresses and skips far better than random order.

## Interview questions

- **Why is a column store faster for analytics?** It reads only the columns a query uses, compresses them 5–10× because similar values sit together, skips chunks with min/max statistics, and processes values in vectorized batches.
- **Why not use a column store for OLTP?** Writing or updating one row touches every column's storage, and point lookups must reassemble a row from many places; row stores do both in one page.
- **What is vectorized execution?** Operators process a batch of values of one column per call instead of one row per call, cutting interpretation overhead and allowing SIMD.
- **How do you get analytics without hurting the OLTP database?** Replicate changes (CDC or batch export) into a columnar warehouse, or at small scale use a read replica, rollup tables and materialized views.

## Try it

In PostgreSQL, build a wide table (an id, an amount and three 32-character text columns) with 200,000 rows, and a narrow copy with only `id, amount`. Compare `EXPLAIN (ANALYZE, BUFFERS) SELECT sum(amount)` on both and note the page counts. Then add `CREATE INDEX ... (id) INCLUDE (amount)`, run `VACUUM`, and check whether `SELECT sum(amount) FROM wide WHERE id < 50000` uses an Index Only Scan.
