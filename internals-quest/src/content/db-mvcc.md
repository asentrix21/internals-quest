## The idea

You know MVCC lets readers see a snapshot without blocking writers. This level opens the box: where old versions live, how a transaction picks one, and who cleans up.

The rule: **an UPDATE never overwrites a version someone might still be reading.** It creates a new version; each transaction sees what was committed as of its **snapshot**. The two engines store versions differently:

- **PostgreSQL** writes the new version as a whole new tuple in the table's heap. **VACUUM** removes dead ones later.
- **InnoDB** updates the row in place in the clustered index and copies the old values into the **undo log**. A **purge** thread drops undo records once no read view needs them.

Both have the same weakness: one long-running transaction keeps old versions alive for everybody.

## How it works inside

Every PostgreSQL tuple has a header with `xmin` (the transaction id that created it), `xmax` (the one that deleted or replaced it, 0 if none) and `ctid` (its physical address, page and slot). Here is a real run on PostgreSQL 16:

```text
insert (1, 100)            by xid 731
update balance = 70        by xid 732
begin; delete id 2; rollback   by xid 733

page 0 of accounts (pageinspect)
 lp | t_xmin | t_xmax | t_ctid | data
  1 |   731  |   732  | (0,3)  | id 1, balance 100   dead once 732 commits
  2 |   731  |   733  | (0,2)  | id 2, balance 100   733 aborted: still live
  3 |   732  |     0  | (0,3)  | id 1, balance 70    current version
```

Row 1's old version points at its replacement through `ctid`: a chain from oldest to newest. Row 2 keeps `xmax = 733` after the rollback: an abort does not touch tuples, it marks 733 aborted in the commit log (`pg_xact`), and readers ignore that `xmax`.

A **snapshot** (`pg_current_snapshot()`) is: `xmin` (every older xid has finished), `xmax` (no xid from here on had started) and the xids in progress between them. A tuple is visible when its `xmin` committed before the snapshot and its `xmax` is zero, aborted, or not yet visible to it.

`READ COMMITTED` takes a new snapshot **per statement**; `REPEATABLE READ` takes one at the **first statement** and keeps it. A `REPEATABLE READ` session kept seeing `ctid (0,3)` (balance 70, now `xmax 735`) after another session committed balance 50; only after its `COMMIT` did it see `(0,4)`.

**HOT updates** (heap-only tuples) keep this affordable: if no indexed column changes and the page has room, the new version goes on the same page and no index entries are written.

**VACUUM** removes tuples whose `xmax` committed before the oldest snapshot still open anywhere (the "removable cutoff") and records the free space for reuse. Autovacuum runs it when dead tuples exceed `50 + 20%` of the table by default.

InnoDB's chain runs the other way:

```text
clustered index row: id 1 | balance 50 | DB_TRX_ID 735 | DB_ROLL_PTR ─┐
                                                                        ▼
undo log:  [balance 70, trx 732] ─▶ [balance 100, trx 731]
reader with an old read view walks back until it reaches a visible version
```

Current reads are cheap; old snapshots pay for walking undo.

## Code you will write

```sql
-- Look at version metadata (system columns exist on every PG table)
SELECT ctid, xmin, xmax, id, balance FROM accounts WHERE id = 1;

-- Who is holding back vacuum? Open snapshots and running writers, oldest first.
SELECT pid, state, backend_xid, backend_xmin, now() - xact_start AS tx_age, left(query, 60)
FROM pg_stat_activity
WHERE backend_xid IS NOT NULL OR backend_xmin IS NOT NULL
ORDER BY xact_start;

-- Is a table bloating?
SELECT relname, n_live_tup, n_dead_tup, last_autovacuum
FROM pg_stat_user_tables ORDER BY n_dead_tup DESC LIMIT 10;

-- Guard rails for the application role
ALTER ROLE app SET idle_in_transaction_session_timeout = '60s';
```

With a `REPEATABLE READ` transaction open elsewhere, `VACUUM (VERBOSE)` printed `2 are dead but not yet removable`; after it ended, vacuum removed them. An idle transaction that had **written** a row (so it has a `backend_xid`) held them back the same way. An idle `READ COMMITTED` transaction that had only read did not: it drops its snapshot after each statement.

## Coming from Rails

| Rails | What the database does |
|---|---|
| `Invoice.update_all(status: 'paid')` | Writes a new version of **every** matching row; the table can double in size until vacuum |
| `transaction do ... end` around an HTTP call | After its first write, holds an xid (and locks) for the whole call; vacuum cannot clean past it |
| `find_each` + updates inside one big `transaction` | One running xid for the whole job; dead tuples pile up across the database |
| `touch` / `updated_at` on every save | A new tuple each time, and the index on `updated_at` defeats HOT |
| `connects_to` reading a replica with `hot_standby_feedback = on` | Long replica queries hold back vacuum **on the primary** |

Where it breaks: wrapping a whole job in `transaction do` is correct, and bad for every other table.

## Gotchas

- **Idle in transaction** after a write (or at `REPEATABLE READ`) is the classic bloat cause: look for that `state` in `pg_stat_activity`.
- **VACUUM does not shrink files**, it makes space reusable. A 100k-row table grew from 4.3 MB to 8.7 MB after one full `UPDATE`, stayed 8.7 MB after `VACUUM`, and did not grow on the next update. `VACUUM FULL` shrank it but holds an `ACCESS EXCLUSIVE` lock. Batch big updates.
- **Wraparound:** xids are 32-bit, so vacuum must also "freeze" old tuples. Never just disable autovacuum.
- **InnoDB:** a long transaction grows the undo "History list length" (`SHOW ENGINE INNODB STATUS`).

## Interview questions

- **Where do old row versions live in PostgreSQL vs InnoDB?** PostgreSQL keeps them in the table heap as separate tuples; InnoDB keeps the latest version in the clustered index and old ones in the undo log.
- **What decides whether a transaction sees a tuple?** Its snapshot: the tuple's creator must have committed before the snapshot, and its deleter must be absent, aborted, or not yet visible to the snapshot.
- **Why can one forgotten transaction hurt the whole database?** Vacuum (or purge) can only remove versions older than the oldest open snapshot or running transaction, so dead rows pile up in every busy table.
- **What is a HOT update?** An update that changes no indexed column and fits on the same page, so no new index entries are written.
- **Does VACUUM reduce table size?** Normally no; it marks space reusable. `VACUUM FULL` or an online tool like pg_repack rewrites the table.

## Try it

Create a table, insert a row, and in session A run `BEGIN ISOLATION LEVEL REPEATABLE READ; SELECT * FROM t;`. In session B, update the row three times. Run `VACUUM (VERBOSE) t` and find the "dead but not yet removable" count. Check `backend_xmin` for session A in `pg_stat_activity`. Commit A, vacuum again and compare. Then repeat with A at plain `BEGIN` (READ COMMITTED) doing only a `SELECT`, and explain the difference.
