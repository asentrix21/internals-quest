## The idea

The planner never "decides to use an index". It builds several possible plans, estimates the **cost** of each from table statistics, and runs the cheapest. `EXPLAIN` shows the plan it picked and its estimates. `EXPLAIN ANALYZE` also runs the query and shows what actually happened. Most slow-query work is the same move: find the node where **estimated rows** and **actual rows** disagree, or where the **buffers** are far larger than the rows returned.

## How it works inside

A plan is a tree. Each node pulls rows from its children; read it from the most indented line outward.

```text
Limit (actual rows=20 loops=1)
  ->  Index Scan Backward using orders_created on orders (actual rows=20 loops=1)
        Filter: (status = 'refunded'::text)
        Rows Removed by Filter: 174
        Buffers: shared hit=5 read=4
```

Each node line carries `(cost=startup..total rows=N width=W)` estimates and, with `ANALYZE`, `(actual time=first..last rows=N loops=L)`. Two details trip people up:

- `rows` and `time` under `actual` are **per loop**. `rows=1 loops=1000` means about 1,000 rows in total. Parallel workers count as loops too: `rows=333 loops=3` is about 1,000.
- `Buffers: shared hit=H read=R` counts 8 KB pages: `hit` from PostgreSQL's buffer cache, `read` from the OS (page cache or disk). Buffers tell you how much work was done, regardless of cache warmth.

The scan nodes, on real plans from a generated million-row `orders` table:

| Node | What it does | When the planner picks it |
|---|---|---|
| `Seq Scan` (or `Parallel Seq Scan` under `Gather`) | Reads every page in order, applies `Filter` | Many rows match, no usable index, or small table |
| `Index Scan` | Descends the B+ tree, then fetches each heap tuple in index order | Few rows, or ordered output (`ORDER BY ... LIMIT`) |
| `Index Only Scan` | Answers from the index; `Heap Fetches` counts pages it still had to visit | Index covers all columns the query reads |
| `Bitmap Index Scan` + `Bitmap Heap Scan` | Collects matching tuple ids into a bitmap, then reads heap pages in physical order | Too many rows for random lookups, too few for a full scan; also combines indexes with `BitmapAnd` / `BitmapOr` |

`Index Cond` means the condition narrowed the index scan; `Filter` means rows were fetched and then thrown away (`Rows Removed by Filter`). `Recheck Cond` on a bitmap heap scan re-tests rows when the bitmap went **lossy** (`Heap Blocks: exact=917 lossy=10353`): it ran out of `work_mem` and kept only page numbers.

**Why the planner skips your index.** Cost is in abstract units: `seq_page_cost = 1`, `random_page_cost = 4`, plus CPU per tuple. On this table:

```text
WHERE customer_id = 42      -> Bitmap Heap Scan   rows=100     (0.01% of the table)
WHERE customer_id > 9900    -> Bitmap Heap Scan   rows=11182   (1%)
WHERE customer_id > 5000    -> Seq Scan           rows=498291  (50%)
```

Fetching half the table one random page at a time costs more than reading all of it sequentially. The index is also skipped when the predicate doesn't match it (`lower(status)`; `customer_id = 42.0` casts the column to `numeric`; `LIKE 'abc%'` under a non-C collation without `text_pattern_ops`) or the **estimate is wrong**.

Estimates come from `pg_stats`, filled by `ANALYZE` (autovacuum runs it after enough changes): most common values, a histogram, `n_distinct`, and physical `correlation`. The planner assumes columns are **independent**. In a `users` table where `city` determines `country`, `WHERE city = 7 AND country = 0` was estimated at `rows=9` against `actual rows=1000`. Wrong estimates cascade: a node estimated at 9 rows makes a nested loop above it look cheap.

## Code you will write

```sql
-- safe: EXPLAIN alone never executes
EXPLAIN SELECT * FROM orders WHERE customer_id = 42;

-- ANALYZE executes. Wrap writes in a transaction you roll back.
BEGIN;
EXPLAIN (ANALYZE, BUFFERS) DELETE FROM orders WHERE status = 'disputed';
ROLLBACK;

-- fix a correlated-column misestimate
CREATE STATISTICS users_city_country (dependencies) ON city, country FROM users;
ANALYZE users;   -- estimate went from rows=9 to rows=996 (actual 1000)

-- what does the planner know?
SELECT attname, n_distinct, correlation, most_common_vals
FROM pg_stats WHERE tablename = 'orders';
```

To ask "would the index be faster?", run `SET enable_seqscan = off;` in your own session and compare actual times. That's a diagnostic, never a fix.

## Coming from Rails

| Rails | What it does |
|---|---|
| `Order.where(customer_id: 42).explain` | Runs `EXPLAIN` on the generated SQL. Rails 7.1+: `.explain(:analyze, :buffers)` on PostgreSQL. |
| Slow query in logs | Find it with `pg_stat_statements`; set `auto_explain.log_min_duration` to capture the plan as it ran. |
| `where("lower(email) = ?", e)` | Needs an expression index: `add_index :users, "lower(email)"`. |
| `find_each` | Keyset batches on `id`: each batch is an `Index Scan` on the primary key. |

Where it breaks: `explain` shows the plan for the parameters you passed. A prepared statement with a **generic plan** (used after five executions if it isn't costlier than the custom plans) can behave differently for skewed values.

## Gotchas

- **`EXPLAIN ANALYZE` executes the statement**, including `UPDATE` and `DELETE`, and side effects of functions.
- **Cold vs warm cache.** The second run is faster because of `hit`s. Compare buffers, not milliseconds.
- **"never executed"** on a node means the plan never needed it (an empty outer side, for example), not that it's broken.
- **Small tables use Seq Scan** even with a perfect index. Test plans on production-sized data.

## Interview questions

- **Difference between `EXPLAIN` and `EXPLAIN ANALYZE`?** `EXPLAIN` shows the chosen plan with estimates only. `EXPLAIN ANALYZE` executes the query and adds actual rows, time and loops per node.
- **Why might PostgreSQL ignore an index?** The query matches too large a fraction of rows, the predicate doesn't match the index (function, cast, collation, non-leading column), or the statistics give a wrong estimate.
- **How do you debug a bad plan?** Run `EXPLAIN (ANALYZE, BUFFERS)`, find the lowest node where estimated and actual rows diverge, then fix the cause: `ANALYZE`, extended statistics, a matching index, or rewriting the predicate.
- **What does `loops=1000` mean on an inner node?** It ran 1,000 times, usually once per outer row of a nested loop. Multiply per-loop rows and time by loops.

## Try it

Generate a million orders with `customer_id` between 1 and 10,000, index it, `ANALYZE`, and `EXPLAIN` `customer_id = 42`, `> 9900` and `> 5000`: find the point where the plan flips from a bitmap scan to a sequential scan. Then create a table with autovacuum disabled, `ANALYZE` it while tiny, insert 500,000 rows and compare estimated vs actual rows before and after a second `ANALYZE`.
