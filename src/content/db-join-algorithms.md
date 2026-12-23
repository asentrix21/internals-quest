## The idea

SQL says *what* rows a join returns; the planner decides *how* to compute them. PostgreSQL has three join algorithms, and every join node in `EXPLAIN` is one of them:

| Algorithm | Works for | Wins when | Cost shape |
|---|---|---|---|
| Nested Loop | any condition (`=`, `<`, `LIKE`, ...) | few outer rows and an index on the inner join key | outer rows x one inner lookup |
| Hash Join | equality only | large inputs, no useful order, smaller side fits in memory | read both once, plus building the hash |
| Merge Join | equality only | both inputs already sorted on the key, or output must be sorted | read both once, plus any sorts |

The planner estimates the cost of each candidate plan and picks the cheapest. Its costs come from **row estimates**, and those come from statistics collected by `ANALYZE` (autovacuum runs it for you). When an estimate is off by 100x, the chosen algorithm is often wrong.

## How it works inside

```text
NESTED LOOP                    HASH JOIN                        MERGE JOIN
for each row r in outer:       build: read inner (smaller),     both inputs sorted by key
  probe inner for r.key          hash table key -> rows         a = first(A), b = first(B)
  (index scan, or full         probe: for each outer row,       while both not done:
   rescan if no index)           look up its key in the table     a.key < b.key: advance A
  emit matches                   emit matches                     a.key > b.key: advance B
                                                                  equal: emit, advance
startup cost: ~0               startup: whole build side        startup: sorts, if any
memory: ~0                     memory: work_mem x               memory: small
                                 hash_mem_multiplier (2.0)
```

**Nested loop.** For each outer row the inner side is executed again. In `EXPLAIN ANALYZE` the inner node shows `loops=N`, and its `rows` and time are **per loop**: multiply to get the total. Without an index on the inner side, each loop is a full scan, so it degrades to N x M. PostgreSQL 14+ can put a **Memoize** node on the inner side to cache results for repeated keys (`Hits` / `Misses` in the plan).

**Hash join.** The child under the `Hash` node is the build side; the planner puts the smaller input there. If the table exceeds `work_mem` x `hash_mem_multiplier`, both inputs are partitioned by hash into **batches**; one stays in memory and the rest go to temp files. `Batches: 16` in the plan means it spilled. A hash join cannot return its first row until the build is done, so its startup cost is high: bad for `LIMIT 1`.

**Merge join.** Walks two sorted streams in step, like merging two sorted arrays. Sorted input can come from B-tree index scans for free, and the output stays sorted, which can satisfy an `ORDER BY` without another sort.

**Semi and anti joins.** `EXISTS` becomes a Semi Join, or the planner makes the inner side unique (a `HashAggregate` under the Hash) and uses an ordinary join. `NOT EXISTS` becomes an Anti Join. PostgreSQL 16 can also hash the preserved side: `Hash Right Anti Join`.

**Join order.** For inner joins the planner searches orders itself, using dynamic programming, up to `join_collapse_limit` (8) explicit JOINs; beyond `geqo_threshold` (12) FROM items it switches to a genetic search. Outer joins restrict reordering.

**Estimates.** For `WHERE city = 'c1' AND zip = 'z1'`, the planner takes each column's selectivity from its statistics and multiplies them, assuming independence. With correlated columns that underestimates by the size of the correlation. `CREATE STATISTICS ... (dependencies)` or `(ndistinct)`, then `ANALYZE`, fixes it.

**MySQL 8** uses nested loops (with index lookups) for most joins and, since 8.0.18, hash joins for equi-joins without a usable index; from 8.0.20 hash join replaced block nested loop. MySQL has no merge join.

## Code you will write

```sql
-- Read a join plan with real numbers
EXPLAIN (ANALYZE, BUFFERS)
SELECT c.country, sum(o.amount)
FROM customers c JOIN orders o ON o.customer_id = c.id
GROUP BY c.country;

-- Index the foreign key so nested loops have something to probe
CREATE INDEX CONCURRENTLY orders_customer_id_idx ON orders (customer_id);

-- Fix estimates for correlated columns
CREATE STATISTICS addr_city_zip (dependencies) ON city, zip FROM addr;
ANALYZE addr;

-- Give one big reporting query more memory (no spill to batches)
BEGIN;
SET LOCAL work_mem = '64MB';
SELECT ...;
COMMIT;

```

To compare plans in a test session, `SET enable_hashjoin = off` and re-run `EXPLAIN`. These `enable_*` settings do not forbid an algorithm; they add a large cost penalty. If it is the only possible method (an inequality join can only be a nested loop) it is still used. They are a diagnostic tool, not a production fix.

## Coming from Rails

| ActiveRecord | What the planner sees | Notes |
|---|---|---|
| `has_many :orders` without `add_index :orders, :customer_id` | joins and `includes` with no index on the inner key | nested loops degrade; large joins fall back to hash joins on full scans |
| `t.references :customer` | creates the index by default | the cheap fix most apps already have |
| `preload(:orders)` | `WHERE customer_id IN (1, 2, ...)` | second query, often an index scan, no join node |
| `eager_load(:orders)` / `includes` + `references` | one `LEFT OUTER JOIN` | the planner picks the algorithm |
| `Model.where(...).first` | `ORDER BY id LIMIT 1` | favours low-startup plans: nested loop over hash |

Where it breaks: an `includes` across four tables is one plan whose quality depends on four row estimates. If one is badly off, `preload` (separate queries) can be faster and more predictable.

## Gotchas

- **`rows` in EXPLAIN ANALYZE is per loop.** Multiply by `loops` before deciding which node is expensive.
- **Underestimated outer side** makes a nested loop look cheap. Compare estimated and actual rows on every node; a 10x gap is worth fixing.
- **Hash spills.** `Batches` > 1 means temp-file I/O. Raise `work_mem` for that query, not globally: it is per sort or hash node, per query, per connection.
- **Functions on join keys** (`ON lower(a.email) = b.email`) need an expression index to allow an index nested loop.

## Interview questions

- **When does a nested loop beat a hash join?** When the outer side is small and the inner side has an index on the join key, or when a `LIMIT` needs only the first few rows quickly.
- **Why can't a hash join handle `a.x < b.y`?** Hashing only finds equal keys; a range condition needs a nested loop (PostgreSQL merge join also needs equality).
- **What does `Batches: 8` mean on a Hash node?** The build side did not fit in `work_mem` x `hash_mem_multiplier`, so both inputs were partitioned and spilled to temp files.
- **Why did the planner pick a bad plan?** Usually a row estimate is wrong: stale statistics, correlated columns, or a function the planner cannot estimate. Check estimated vs actual rows in `EXPLAIN ANALYZE`.
- **Does MySQL do merge joins?** No. It uses nested-loop joins (ideally index lookups) and, since 8.0.18, hash joins for equi-joins.

## Try it

Create `customers` (100k rows) and `orders` (1M rows), index `orders.customer_id`, and `ANALYZE`. Get all three algorithms: a join filtered to 10 customers (nested loop), a full aggregate join (hash join), and a full join with `ORDER BY c.id` (merge join). Then `SET work_mem = '256kB'` and watch `Batches` grow. Finally drop the index and see what the 10-customer query does now.
