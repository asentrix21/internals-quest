## The idea

Your `payments` table has 2 billion rows. Queries ask about the last month, but every index covers all of history, `VACUUM` takes hours, and retention is a 300-million-row `DELETE` that bloats the table.

**Partitioning** splits one logical table into many physical tables on the **same server**. You still query `payments`; PostgreSQL routes each row to a child table based on a **partition key**, and skips children a query cannot touch. It is not the same as **sharding**, which spreads data across **different servers** and needs the application, a proxy, or an extension like Citus to route queries.

PostgreSQL 10+ has **declarative partitioning** with three methods:

| Method | Rows go to the partition whose... | Typical key |
|---|---|---|
| Range | `FROM (a) TO (b)` contains the value (lower bound inclusive, upper exclusive) | `created_at` by month |
| List | `IN (...)` contains the value | `region`, `status` |
| Hash | `hash(key) % modulus = remainder` | `tenant_id`, spread evenly |

## How it works inside

The parent table holds no rows. It is a routing entry in the catalog; each partition is an ordinary table with its own heap, its own indexes and its own vacuum.

```text
           payments  (partitioned table: no storage)
  key: RANGE (created_at)
     ├── payments_2026_10   [2026-10-01, 2026-11-01)   heap + indexes
     ├── payments_2026_11   [2026-11-01, 2026-12-01)   heap + indexes
     └── payments_2026_12   [2026-12-01, 2027-01-01)   heap + indexes

 INSERT ... created_at = '2026-11-15'  ──▶ tuple routing ──▶ payments_2026_11
 SELECT ... WHERE created_at >= '2026-12-01' ──▶ pruning ──▶ scan payments_2026_12 only
```

**Partition pruning** happens twice:

1. **At plan time**, when the `WHERE` clause compares the key with constants. The plan simply lists only the surviving partitions.
2. **At execution time**, when the value is a parameter or a stable function like `now()`. The plan contains all partitions under an `Append` node and reports `Subplans Removed: 2` when it runs.

```sql
EXPLAIN (COSTS OFF)
SELECT sum(amount) FROM payments
WHERE created_at >= '2026-12-01' AND created_at < '2026-12-15';
--  Aggregate
--    ->  Seq Scan on payments_2026_12 payments
--          Filter: ((created_at >= ...) AND (created_at < ...))
```

Pruning needs the key itself in the predicate. `WHERE created_at::date = '2026-12-05'` or `date_trunc('month', created_at) = ...` scans every partition. A query without the key, like `WHERE account_id = 42`, becomes an `Append` with one index probe per partition, and planning slows as partitions grow.

**Uniqueness is per partition.** Each partition has its own B-tree, so PostgreSQL can only enforce a unique constraint whose columns include the partition key:

```sql
CREATE TABLE payments (id bigint GENERATED ALWAYS AS IDENTITY, ..., PRIMARY KEY (id));
-- ERROR: unique constraint on partitioned table must include all partitioning columns
```

The fix is `PRIMARY KEY (id, created_at)`. A truly global unique column (say, an idempotency key) has to live in a separate unpartitioned table.

**Hash partitions** spread a key evenly, but only `=` and `IN` prune. A range predicate like `tenant_id > 90` hits all of them.

MySQL 8 has RANGE, LIST, HASH and KEY partitioning with the same unique-key rule, and no foreign keys on partitioned InnoDB tables at all.

## Code you will write

Monthly partitions, a safety net, and retention by detach:

```sql
CREATE TABLE payments (
  id          bigint GENERATED ALWAYS AS IDENTITY,
  account_id  bigint NOT NULL,
  created_at  timestamptz NOT NULL,
  amount      numeric(12,2) NOT NULL,
  PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);

CREATE TABLE payments_2026_12 PARTITION OF payments
  FOR VALUES FROM ('2026-12-01') TO ('2027-01-01');

CREATE INDEX ON payments (account_id);   -- cascades to every partition

-- retention: instant, no row-by-row DELETE, no bloat
ALTER TABLE payments DETACH PARTITION payments_2019_01 CONCURRENTLY;
DROP TABLE payments_2019_01;
```

Create next month's partition ahead of time (a scheduled job or `pg_partman`). Without a matching partition, an insert fails with `no partition of relation "payments" found for row`.

## Coming from Rails

| Rails | What the database does |
|---|---|
| `create_table :payments, id: false, options: "PARTITION BY RANGE (created_at)"` plus `execute` for each `PARTITION OF` | Declarative partitioning; `schema.rb` cannot express it, so switch to `structure.sql` |
| `Payment.where(created_at: 1.month.ago..)` | Prunes to recent partitions (at plan time, or at execution time under a generic plan) |
| `Payment.find(id)` | No key in the `WHERE`: probes every partition's index |
| `Payment.where(...).delete_all` for retention | Replace with `DETACH` + `DROP` of a whole partition |
| `connected_to(shard: :shard_two)` | Sharding: separate servers; the app picks the connection |

Where it breaks: Rails assumes `id` alone is the primary key. With `PRIMARY KEY (id, created_at)`, set `self.primary_key = :id` (or use Rails 7.1 composite keys) and remember `find(id)` hits every partition. In Hibernate, `@Id` on `id` alone works for reads, but `session.find(Payment.class, id)` has the same fan-out.

## Gotchas

- **Choose the key from your queries.** If most filter by `account_id`, partitioning by date makes them slower.
- **Too many partitions.** Hundreds are fine; tens of thousands make planning and locking expensive. Monthly beats daily unless you really drop data daily.
- **The default partition is a trap for later.** `PARTITION OF ... DEFAULT` catches stray rows, but creating a new partition must scan it, fails if it already holds rows for that range, and `DETACH CONCURRENTLY` is refused while a default exists.
- **`DETACH ... CONCURRENTLY` cannot run inside a transaction block**, so most migration frameworks need it marked as non-transactional.
- **Updating the key moves the row.** `UPDATE ... SET created_at = ...` across a boundary is a delete plus an insert into another partition.
- **Rebalancing.** Range partitions never rebalance; you add new ones. Changing a hash modulus rewrites the data. Across servers, map many small logical shards to fewer machines and move whole shards.

## Interview questions

- **Partitioning vs sharding?** Partitioning splits a table into child tables on one server, transparently to queries. Sharding splits data across servers; the router, cross-shard queries and transactions become your problem.
- **What is partition pruning and when does it fail?** The planner or executor skips partitions whose bounds cannot match. It fails when the query lacks the key or wraps it in a function or cast.
- **Why must the primary key include the partition key?** Each partition has its own index, so uniqueness can only be checked inside one partition; including the key guarantees duplicates land in the same partition.
- **Range or hash?** Range when queries and retention follow the key (time). Hash to spread load evenly on an equality key, accepting that range queries hit every partition.

## Try it

Create the `payments` table above with three monthly partitions and insert 300,000 rows spread over them with `generate_series`. Compare `EXPLAIN` for `WHERE created_at >= '2026-12-01'`, `WHERE created_at::date = '2026-12-05'` and `WHERE account_id = 42`. Then `PREPARE q(timestamptz)` with `created_at >= $1`, `SET plan_cache_mode = force_generic_plan`, and run `EXPLAIN ANALYZE EXECUTE q('2026-12-20')` to find the `Subplans Removed` line.
