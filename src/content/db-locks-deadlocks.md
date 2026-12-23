## The idea

MVCC means a plain `SELECT` in PostgreSQL never waits for a row lock. Two **writers** on one row still take turns: every `UPDATE` and `DELETE` locks its rows until the transaction ends, and `SELECT ... FOR UPDATE` locks rows on purpose so "read, decide, write" is safe. Waiting brings **queues** (one slow transaction stalls everyone behind it) and **deadlocks** (A waits for B, B waits for A).

PostgreSQL has four row lock strengths:

| Lock | Taken by | Blocks |
|---|---|---|
| `FOR UPDATE` | `DELETE`, `UPDATE` of a key column, explicit `FOR UPDATE` | every other row lock |
| `FOR NO KEY UPDATE` | `UPDATE` that changes no unique-key column | all but `FOR KEY SHARE` |
| `FOR SHARE` | explicit | updates and deletes |
| `FOR KEY SHARE` | foreign key checks on the parent row | `FOR UPDATE` only |

So inserting an `order` referencing account 1 did not wait behind an uncommitted `UPDATE accounts SET balance = ...` (`FOR NO KEY UPDATE`), but waited 1.2 s behind `SELECT ... FOR UPDATE`.

## How it works inside

PostgreSQL does **not** keep row locks in shared memory. The locker's xid goes into the tuple's `xmax` with flag bits meaning "locked, not deleted" (a *multixact* id when several share it). So it can lock millions of rows and never escalates to a table lock.

A waiter waits on the **holder's transaction id**. `pg_locks` for an `UPDATE` stuck behind another session's uncommitted `UPDATE`:

```text
pid 71321 (holder)  transactionid 742  ExclusiveLock  granted
pid 71325 (waiter)  tuple (0,4)        ExclusiveLock  granted   <- its place in line
pid 71325 (waiter)  transactionid 742  ShareLock      NOT granted
pg_blocking_pids(71325) = {71321}
```

When the holder finishes, the waiter wakes:

- **READ COMMITTED**: it re-reads the **newest** row version and re-checks the `WHERE` (EvalPlanQual). Balance 50, two sessions running `SET balance = balance - 40 WHERE id = 1 AND balance >= 40`: the first gets `UPDATE 1`; the second waits, re-checks 10 >= 40, gets `UPDATE 0`.
- **REPEATABLE READ / SERIALIZABLE**: if the holder committed a change, the waiter fails with `could not serialize access due to concurrent update`. If the holder rolled back, the waiter proceeds.

- `NOWAIT`: fail at once with `could not obtain lock on row in relation "accounts"`.
- `SKIP LOCKED`: ignore locked rows. Two workers running `LIMIT 2 FOR UPDATE SKIP LOCKED` got jobs 1,2 and 3,4.
- `SET lock_timeout = '2s'`: give up after a while (default 0, wait forever).

**Deadlock detection.** A waiting backend first sleeps `deadlock_timeout` (1 s), then searches the wait-for graph; on a cycle it aborts **its own** transaction:

```text
A: UPDATE id 1  ─┐                     ┌─ B: UPDATE id 2
A: UPDATE id 2  ─┴─ waits for B ◀─▶ waits for A ─┴─ B: UPDATE id 1
ERROR:  deadlock detected
DETAIL:  Process 71361 waits for ShareLock on transaction 745; blocked by process 71364.
Process 71364 waits for ShareLock on transaction 744; blocked by process 71361.
```

Usually the one that started waiting first times out first and is the victim; the other's statement then succeeds. InnoDB detects deadlocks immediately (`innodb_deadlock_detect`) and rolls back the smaller transaction (fewer rows changed). Plain InnoDB waits give up after `innodb_lock_wait_timeout` (50 s), rolling back only the statement by default.

**InnoDB gap locks.** Under MySQL's default `REPEATABLE READ`, locking reads, `UPDATE` and `DELETE` lock the index records they scan *and the gaps before them* (next-key locks), blocking phantom inserts. A unique-index equality match locks only that record. Gap locks don't conflict with each other, hence a famous deadlock: two sessions `SELECT ... FOR UPDATE` the same missing id, both get the gap lock, both `INSERT`, each waits for the other. PostgreSQL has no gap locks.

## Code you will write

```sql
-- Transfer: lock both rows in one consistent order (lowest id first)
BEGIN;
SELECT id, balance FROM accounts WHERE id IN (7, 3) ORDER BY id FOR UPDATE;
UPDATE accounts SET balance = balance - 30 WHERE id = 7;
UPDATE accounts SET balance = balance + 30 WHERE id = 3;
COMMIT;

-- Job queue: each worker claims different rows, nobody waits
WITH next AS (
  SELECT id FROM jobs WHERE status = 'ready'
  ORDER BY id LIMIT 10 FOR UPDATE SKIP LOCKED
)
UPDATE jobs SET status = 'running' FROM next WHERE jobs.id = next.id
RETURNING jobs.id;

-- Migration: give up instead of blocking the whole app
SET lock_timeout = '3s';
ALTER TABLE accounts ADD COLUMN note text;
```

Why the last one: **lock queues**. `ALTER TABLE` needs `ACCESS EXCLUSIVE`. If a long `SELECT` holds `ACCESS SHARE`, the `ALTER` waits, and every new `SELECT` queues **behind the ALTER**: in a test, a plain `SELECT count(*)` with `lock_timeout = 500ms` was cancelled.

## Coming from Rails

| Rails | What the database does |
|---|---|
| `account.lock!` | Reloads the row with `SELECT ... FOR UPDATE` |
| `account.with_lock { ... }` | Opens a transaction, then `lock!`, then your block |
| `Job.lock("FOR UPDATE SKIP LOCKED").limit(10)` | The queue pattern above (Solid Queue builds on it) |
| `ActiveRecord::Deadlocked`, `ActiveRecord::LockWaitTimeout` | The two errors above; Rails does not retry them for you |
| strong_migrations `lock_timeout` setting | `SET lock_timeout` before DDL |

Hibernate: `@Lock(PESSIMISTIC_WRITE)` issues a locking `SELECT`; hint `jakarta.persistence.lock.timeout = 0` means `NOWAIT`. Where it breaks: `lock!` reloads the row, so on a record with unsaved changes Rails raises instead of silently discarding them; lock first, then change.

## Gotchas

- **Lock order is the real deadlock fix.** Sort ids; update parents before children everywhere. Retry the rare leftover.
- **Locks live until COMMIT.** Keep HTTP calls and file I/O outside the transaction.
- **A locking read can see newer data than your snapshot.** In `READ COMMITTED`, `FOR UPDATE` returns the latest committed version after the wait. Decide based on the locked row.
- **InnoDB without a usable index** locks every row it scans.

## Interview questions

- **Does a plain SELECT block on a locked row in PostgreSQL?** No; it reads the visible version. Only locking reads and writes wait.
- **How does PostgreSQL detect deadlocks?** A waiting backend sleeps `deadlock_timeout`, then searches the wait-for graph; on a cycle it aborts its own transaction with `deadlock detected`.
- **How do you prevent deadlocks?** Lock in a consistent order, keep transactions short, retry the victim.
- **What is `SKIP LOCKED` for?** Work queues: concurrent consumers each claim unlocked rows instead of queueing on the same ones.
- **What is a gap lock?** An InnoDB lock on the space between index records, taken under `REPEATABLE READ` to block inserts that would create phantoms.

## Try it

Two `psql` sessions. A: `BEGIN; UPDATE accounts SET balance = balance - 10 WHERE id = 1;`. B: `BEGIN; UPDATE accounts SET balance = balance - 10 WHERE id = 2;`. Now A updates id 2 and B updates id 1. Note who gets `deadlock detected`, and when. Repeat with both locking `ORDER BY id FOR UPDATE` first: the second just waits.
