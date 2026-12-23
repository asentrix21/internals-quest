## The idea

During a deploy, old and new versions of your app run at the same time against **one** database. A zero-downtime migration therefore has two jobs: every intermediate schema must work with both app versions, and no step may block live traffic for long.

The pattern is **expand / contract**:

1. **Expand**: add the new thing (column, table, index) in a way old code ignores.
2. **Migrate**: deploy code that writes both shapes; backfill old rows in batches.
3. **Switch**: deploy code that reads the new shape.
4. **Contract**: once nothing uses the old shape, drop it.

A rename is never one step. `RENAME COLUMN` is instant for the database and instantly breaks every running instance that still says the old name.

## How it works inside

Almost every `ALTER TABLE` in PostgreSQL takes an **ACCESS EXCLUSIVE** lock, which conflicts with everything, including plain `SELECT`. Usually it's held for milliseconds. The danger is the **lock queue**:

```text
t0  A: BEGIN; SELECT ... FROM orders;  (holds ACCESS SHARE, report runs 5 min)
t1  B: ALTER TABLE orders ADD COLUMN flag boolean;  wants ACCESS EXCLUSIVE, waits on A
t2  C: SELECT * FROM orders WHERE id = 1;  wants ACCESS SHARE, conflicts with B's
                                            queued request, waits behind B
... every new query on orders queues; the connection pool drains; site down
t5m A commits -> B runs in 1 ms -> C and the backlog proceed
```

The ALTER itself is cheap; waiting for it is not. The fix is `SET lock_timeout = '2s'`: B gives up, the queue clears, and you retry later.

What each common change actually costs in PG 16:

| Change | Lock | Rewrites / scans the table? |
|---|---|---|
| `ADD COLUMN` (nullable, no default) | ACCESS EXCLUSIVE | No, catalog only |
| `ADD COLUMN ... DEFAULT 'new'` (constant or stable, e.g. `now()`) | ACCESS EXCLUSIVE | No (PG 11+): the value is stored once in the catalog as the "missing value" |
| `ADD COLUMN ... DEFAULT random()` (volatile) | ACCESS EXCLUSIVE | **Rewrite** |
| `ALTER COLUMN TYPE` int to bigint, text to varchar(50) | ACCESS EXCLUSIVE | **Rewrite** (varchar(50) to varchar(100) or text does not) |
| `SET NOT NULL` | ACCESS EXCLUSIVE | Full scan, unless a validated `CHECK (col IS NOT NULL)` exists (PG 12+) |
| `ADD CONSTRAINT ... CHECK/FK ... NOT VALID` | ACCESS EXCLUSIVE (CHECK); SHARE ROW EXCLUSIVE on both tables (FK) | No; new writes are checked from now on |
| `VALIDATE CONSTRAINT` | SHARE UPDATE EXCLUSIVE | Scans, but reads and writes continue |
| `CREATE INDEX` | SHARE (blocks writes) | Builds the whole index |
| `CREATE INDEX CONCURRENTLY` | SHARE UPDATE EXCLUSIVE | Two scans; reads and writes continue |
| `RENAME`, `DROP COLUMN` | ACCESS EXCLUSIVE | No (dropped column is just hidden) |

A rewrite copies every row into a new file while holding ACCESS EXCLUSIVE: on a large table that is minutes of downtime.

`CREATE INDEX CONCURRENTLY` cannot run inside a transaction block, waits for existing transactions to finish, and if it fails (say, a duplicate for a unique index) it leaves an **INVALID** index behind that still slows writes. Drop it with `DROP INDEX CONCURRENTLY` and retry.

MySQL 8 differs: InnoDB online DDL supports `ALGORITHM=INSTANT` for adding columns (8.0.12+) and `ALGORITHM=INPLACE, LOCK=NONE` for many index builds, and tools like gh-ost or pt-online-schema-change copy the table in the background. A short metadata lock is still needed, so the same queueing problem applies (`lock_wait_timeout`).

## Code you will write

Making `orders.user_id` NOT NULL without a long lock:

```sql
SET lock_timeout = '2s';

-- 1. brief lock, no scan; new and updated rows must satisfy it immediately
ALTER TABLE orders ADD CONSTRAINT orders_user_id_nn
  CHECK (user_id IS NOT NULL) NOT VALID;

-- 2. backfill old rows in batches (each batch its own transaction)
UPDATE orders SET user_id = 0
 WHERE id IN (SELECT id FROM orders WHERE user_id IS NULL LIMIT 5000);

-- 3. scan under SHARE UPDATE EXCLUSIVE: traffic keeps flowing
ALTER TABLE orders VALIDATE CONSTRAINT orders_user_id_nn;

-- 4. PG 12+: proven by the check, so no scan
ALTER TABLE orders ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE orders DROP CONSTRAINT orders_user_id_nn;

-- separately, outside any transaction:
CREATE INDEX CONCURRENTLY orders_user_id_idx ON orders (user_id);
```

Batching keeps transactions short (few row locks, little WAL per commit, replicas keep up). Loop until the `UPDATE` reports 0 rows, sleeping between batches.

A column rename, safely: add `total_cents`; deploy code that writes both columns (or a trigger that copies); backfill; deploy code that reads `total_cents`; stop writing `total`; drop `total`.

## Coming from Rails

| Rails / Java tooling | What happens |
|---|---|
| Each Rails migration | Runs in one transaction on PostgreSQL (DDL is transactional) |
| `add_index ..., algorithm: :concurrently` + `disable_ddl_transaction!` | `CREATE INDEX CONCURRENTLY`, outside a transaction |
| `add_foreign_key ..., validate: false`, then `validate_foreign_key` | `NOT VALID` then `VALIDATE CONSTRAINT` |
| `self.ignored_columns = [:total]` | Stop ActiveRecord using a column before you drop it |
| strong_migrations | Refuses unsafe operations (non-concurrent index, rename, type change, `change_column_null`) and tells you the safe sequence; can set `lock_timeout` / `statement_timeout` |
| Liquibase changeSet with `runInTransaction="false"` | Needed for `CREATE INDEX CONCURRENTLY` |
| Flyway `executeInTransaction=false` (script config) | Same idea for Flyway |

Where it breaks: Hibernate's `ddl-auto=update` has none of this care; never use it in production. And Hibernate builds `INSERT`s listing every mapped column, so dropping a column the entity still maps breaks every insert: remove the field and deploy first, drop second.

## Gotchas

- **A transaction holds its locks until commit.** Five DDL statements in one migration hold ACCESS EXCLUSIVE from the first until the last finishes, backfill included. Keep lock-taking steps small and separate.
- **One giant `UPDATE` backfill** locks every row it touches until commit, bloats the table, and spikes replica lag.
- **Long-running transactions** (an open psql session, a stuck report) block `CREATE INDEX CONCURRENTLY` and every `ALTER`. Check `pg_stat_activity` first.

## Interview questions

- **How do you rename a column with zero downtime?** Expand/contract: add the new column, dual-write, backfill, switch reads, stop writing the old column, then drop it, each step a separate deploy.
- **Why can a millisecond `ALTER TABLE` take your site down?** It queues for ACCESS EXCLUSIVE behind a long transaction, and every later query queues behind it. Set `lock_timeout` and retry.
- **Does adding a column with a default rewrite the table?** Not since PostgreSQL 11 for constant or stable defaults: the default is stored in the catalog. A volatile default like `random()` still rewrites.
- **How do you add NOT NULL to a big table?** Add `CHECK (col IS NOT NULL) NOT VALID`, backfill, `VALIDATE CONSTRAINT`, then `SET NOT NULL`, which skips the scan.
- **What's special about `CREATE INDEX CONCURRENTLY`?** It allows writes during the build but can't run in a transaction, is slower, and leaves an INVALID index on failure.

## Try it

On a throwaway PG 16, create `orders` with 100k rows. In session A run `BEGIN; SELECT count(*) FROM orders;` and leave it open. In B run `ALTER TABLE orders ADD COLUMN flag boolean;` (it hangs). In C run `SELECT 1 FROM orders LIMIT 1;` and see it hang too. Commit A: both finish. Repeat with `SET lock_timeout = '1s';` in B and watch B fail fast while C runs.
