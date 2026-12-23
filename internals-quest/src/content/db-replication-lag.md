## The idea

The system design level covers the shapes (leader-follower, sync vs async, failover). This one is about what PostgreSQL actually ships to a replica, how you measure lag, and the bugs it causes. There are two kinds:

- **Physical (streaming) replication** sends raw WAL bytes. The replica replays them onto a byte-identical copy of the whole cluster, on the same major version, read-only (a *hot standby*). Read replicas and failover standbys use this.
- **Logical replication** decodes WAL into row changes for the tables in a **publication**; a **subscription** on another server applies them. The target is writable and can have different indexes or a newer major version. Zero-downtime upgrades and data pipelines use this.

MySQL works like the logical flavour by default: replicas replay the **binlog** (row events), which is separate from InnoDB's redo log.

## How it works inside

A commit on the primary, with one streaming replica:

```text
 primary                                         replica
 backend: COMMIT
   1. write commit record to WAL buffer
   2. flush WAL to disk (fsync)           ──▶  walreceiver: write WAL   (remote_write)
   3. [sync only] wait for standby ack          walreceiver: fsync WAL   (on)
   4. return "COMMIT" to the client             startup process: replay  (remote_apply)
 walsender streams WAL ─────────────────────▶   now visible to queries
```

Three positions matter on the replica, each an **LSN** (log sequence number, a byte offset into the WAL): received, flushed and **replayed**. Your query only sees what has been replayed. `synchronous_commit` decides which of those the primary waits for before step 4: `off` and `local` wait for no standby, `remote_write` waits for the standby's write, `on` (the default) for its flush, `remote_apply` for replay. None of this applies until you list standbys in `synchronous_standby_names`; with it empty, every commit is asynchronous.

Measuring lag:

```sql
-- on the primary: one row per connected standby
SELECT application_name, sync_state, replay_lsn,
       pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn) AS bytes_behind,
       replay_lag
FROM pg_stat_replication;

-- on the replica
SELECT pg_is_in_recovery(),
       pg_last_wal_replay_lsn(),
       now() - pg_last_xact_replay_timestamp() AS time_since_last_replay;
```

Bytes behind is the honest number. The timestamp version keeps growing on an idle primary even when the replica is caught up.

**Replay conflicts.** When the primary's `VACUUM` removes row versions a replica query still needs, the replica pauses replay for up to `max_standby_streaming_delay` (30 s), then cancels the query: `canceling statement due to conflict with recovery`. `hot_standby_feedback = on` makes the primary keep those rows instead, at the cost of bloat.

**Logical replication internals.** A **replication slot** remembers how far each subscriber has confirmed, and the primary keeps all WAL after that point. Only DML is sent: no DDL (add a column on the publisher first and the subscriber's apply worker stops with "missing replicated column") and no sequence values. `UPDATE` and `DELETE` need a **replica identity** (normally the primary key); without one the publisher rejects the `UPDATE`.

**Failover.** `pg_promote()` turns a standby into a primary on a new **timeline** (1 becomes 2). The old primary may hold commits the standby never got, so it cannot just reconnect: rebuild it or run `pg_rewind`. Nothing in PostgreSQL stops a still-running old primary from accepting writes; fencing is the orchestrator's job (Patroni with etcd, or your cloud provider).

## Code you will write

Read-your-writes by LSN. After a write, remember the primary's position; route the user's next read to a replica only if it has replayed that far:

```sql
-- primary, right after the user's write commits
SELECT pg_current_wal_lsn();          -- e.g. 0/302CF98, stash in the session

-- replica, before serving that user's read
SELECT pg_last_wal_replay_lsn() >= '0/302CF98'::pg_lsn AS caught_up;
```

If `caught_up` is false, read from the primary. Rails uses the simpler time-window version. For one critical write you can wait for replay instead:

```sql
BEGIN;
SET LOCAL synchronous_commit = remote_apply;  -- needs synchronous_standby_names set
UPDATE users SET address = '12 Main St' WHERE id = 42;
COMMIT;  -- returns once the sync standby has replayed it
```

## Coming from Rails

| Rails | What the database does |
|---|---|
| `connects_to database: { writing: :primary, reading: :primary_replica }` | Two connection pools; the replica pool talks to a hot standby |
| `connected_to(role: :reading) { ... }` | Queries go to the replica and see only replayed WAL |
| `database_selector = { delay: 2.seconds }` | Read-your-writes by time window: reads go to the primary for 2 s after a write |
| `replica: true` in `database.yml` | Rails skips migrations for it; physical replication brings the schema over |

In Spring: an `AbstractRoutingDataSource` keyed on `readOnly`, wrapped in `LazyConnectionDataSourceProxy`.

Where it breaks: the 2-second window assumes lag stays under 2 seconds; during a backfill it can reach minutes. And a job enqueued right after a write runs outside the user's window, so it may not find the row on a replica.

## Gotchas

- **Cancelling a sync wait does not undo the commit.** If the standby is down, a commit with `synchronous_commit = on` hangs. Cancel it and you get `WARNING: canceling wait for synchronous replication`, plus the note that the transaction "has already committed locally". `statement_timeout` does not interrupt this wait.
- **An abandoned slot fills the disk.** A subscriber that is down, or a slot nobody dropped, pins WAL forever. Watch `pg_replication_slots` and set `max_slot_wal_keep_size`.
- **Replicas are read-only only in Postgres.** A MySQL replica accepts writes unless `read_only` / `super_read_only` is set.
- **Sequences after a logical cutover** start from the subscriber's own value. Bump them before switching writes, or you get duplicate keys.

## Interview questions

- **Physical vs logical replication?** Physical ships WAL bytes and gives an identical read-only copy of the whole cluster on the same major version. Logical ships per-table row changes to a writable database and can cross versions, but skips DDL and sequences.
- **What does `synchronous_commit = on` guarantee with one sync standby?** The commit returns only after the standby has flushed the WAL to disk, so failing over to it loses no acknowledged commit. It does not mean a read on that standby will see the row yet; that needs `remote_apply`.
- **How do you implement read-your-writes?** Route the user's reads to the primary for a window after a write, or record the commit LSN and use a replica only once `pg_last_wal_replay_lsn()` has passed it.
- **What happens to the old primary after failover?** It sits on the old timeline, possibly with commits the new primary never got. It must be fenced, then rebuilt or `pg_rewind`ed before it rejoins as a replica.

## Try it

Clone a throwaway cluster with `pg_basebackup -R -X stream` and start the clone on a second port. Run `SELECT pg_wal_replay_pause();` on the replica, update a row on the primary, and compare `replay_lsn` in `pg_stat_replication` with `pg_current_wal_lsn()` while the replica still shows the old value. Resume replay. Finally run `SELECT pg_promote();` on the replica and insert into both servers: both accept the write. That is split brain, and nothing in PostgreSQL itself prevented it.
