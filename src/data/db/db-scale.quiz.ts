import type { Question } from '../../types.ts'

// Quiz questions for db-scale, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'db-replication-lag': [
    {
      q: 'PostgreSQL 16, one streaming replica, `synchronous_standby_names = \'\'` (the default). What does a commit with `synchronous_commit = on` wait for?',
      options: [
        'Only the local WAL flush on the primary',
        'The replica to flush the WAL to its disk',
        'The replica to replay the change',
        'Nothing at all, not even the local flush',
      ],
      answer: 0,
      explain: 'With no synchronous standbys configured, every commit is asynchronous with respect to replicas; `on` just means the local WAL is fsynced. Waiting for nothing at all is `synchronous_commit = off`.',
    },
    {
      q: 'Replica is a synchronous standby with `synchronous_commit = on`. The app commits an address change on the primary and immediately reads it from that standby. What can it see?',
      code: `-- primary
UPDATE users SET address = '12 Main St' WHERE id = 42;
COMMIT;   -- returned OK

-- sync standby, 1 ms later
SELECT address FROM users WHERE id = 42;`,
      options: [
        'Possibly the old address: `on` waits for the standby to flush WAL, not to replay it',
        'Always the new address, because the standby confirmed the commit',
        'An error, because the row is locked until replay finishes',
        'Nothing: the row is hidden until replay finishes',
      ],
      answer: 0,
      explain: 'A sync standby with `on` has the WAL safely on disk, which protects against data loss, but its startup process may not have replayed it yet. Only `remote_apply` waits until queries on the standby can see the change.',
    },
    {
      q: 'Which query on the primary gives the most honest measure of how far a replica is behind?',
      code: `-- A
SELECT pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn)
FROM pg_stat_replication;
-- B (run on the replica)
SELECT now() - pg_last_xact_replay_timestamp();
-- C
SELECT count(*) FROM pg_stat_activity WHERE state = 'active';`,
      options: [
        'A: bytes of WAL the replica has not yet replayed',
        'B: time since the last replayed transaction',
        'C: active sessions, since lag tracks load',
        'A and B always agree, so either one',
      ],
      answer: 0,
      explain: 'Bytes behind is zero when the replica is caught up. B keeps growing on an idle primary even when nothing is outstanding, so it reports false lag during quiet periods.',
    },
    {
      q: 'A 2-minute report runs on a hot standby (default settings) while the primary deletes old rows and vacuums the table. What happens to the report?',
      options: [
        'It can be cancelled with "canceling statement due to conflict with recovery" after about 30 s',
        'It finishes, because standby queries always see a frozen snapshot',
        'The primary\'s VACUUM waits until the report finishes',
        'The replica crashes and must be rebuilt',
      ],
      answer: 0,
      explain: 'Replay needs to remove row versions the report may still need. The standby waits up to `max_standby_streaming_delay` (30 s) and then cancels the query. `hot_standby_feedback = on` would make the primary keep those rows instead.',
    },
    {
      q: 'The only synchronous standby has crashed. What happens to this commit on the primary?',
      code: `-- synchronous_standby_names = 'replica1'
-- synchronous_commit = on, replica1 is down
SET statement_timeout = '2s';
INSERT INTO orders(status) VALUES ('new');`,
      options: [
        'It hangs waiting for the standby; statement_timeout does not end the wait',
        'It fails after 2 s and the insert is rolled back',
        'Postgres falls back to async and commits immediately',
        'It is rejected at once with "no synchronous standby available"',
      ],
      answer: 0,
      explain: 'The backend waits in `SyncRep` after the local commit. Cancelling it gives a warning that the transaction "has already committed locally", so the row exists on the primary either way.',
    },
    {
      q: 'You cancel a commit that is stuck waiting for a synchronous standby. Afterwards, is the row in the primary\'s table?',
      options: [
        'Yes: it already committed locally; the cancel only stops the wait',
        'No: the cancel rolls the transaction back',
        'Only after the standby comes back',
        'It depends on the isolation level',
      ],
      answer: 0,
      explain: 'The commit record is already in the local WAL before the sync wait starts. PostgreSQL warns that the transaction "might not have been replicated to the standby", and other sessions can see the row.',
    },
    {
      q: 'Logical replication from `pub` to `sub`. What happens after this runs on the publisher?',
      code: `-- publisher
ALTER TABLE orders ADD COLUMN note text;
INSERT INTO orders(status, note) VALUES ('paid', 'gift');
-- subscriber's orders table has no "note" column`,
      options: [
        'The subscriber\'s apply worker errors on the missing column and replication stops until you add it',
        'The subscriber adds the column automatically',
        'The row is applied without the note column',
        'The publisher refuses the ALTER TABLE while a subscription exists',
      ],
      answer: 0,
      explain: 'Logical replication does not replicate DDL. The apply worker fails with "missing replicated column" and keeps retrying; add the column on the subscriber first next time.',
    },
    {
      q: 'Table `events` has no primary key and is in a publication that publishes updates. What happens?',
      code: `CREATE TABLE events (id bigint, kind text);
CREATE PUBLICATION pub FOR TABLE events;
INSERT INTO events VALUES (1, 'a');
UPDATE events SET kind = 'b' WHERE id = 1;`,
      options: [
        'The UPDATE fails: the table has no replica identity',
        'The UPDATE succeeds and the subscriber matches rows by all columns',
        'The UPDATE succeeds but is silently not replicated',
        'The INSERT fails too',
      ],
      answer: 0,
      explain: 'Without a replica identity (normally the primary key) the subscriber could not find the row, so the publisher rejects the UPDATE with a hint to set `REPLICA IDENTITY`. Inserts are fine.',
    },
    {
      q: 'You need to upgrade from PostgreSQL 15 to 16 with only seconds of downtime. Which replication fits?',
      options: [
        'Logical replication into a new 16 cluster, then switch writes',
        'Physical streaming to a 16 replica, then promote it',
        'Synchronous physical replication with remote_apply',
        'pg_basebackup into the 16 data directory',
      ],
      answer: 0,
      explain: 'Physical replication ships WAL bytes and requires the same major version. Logical replication sends row changes, so the subscriber can run a newer version.',
    },
    {
      q: 'A logical subscriber has been switched off for a week but its slot still exists. What is the risk on the publisher?',
      options: [
        'WAL piles up because the slot keeps every segment the subscriber has not confirmed, and the disk can fill',
        'Nothing: WAL is recycled at every checkpoint regardless of slots',
        'The publication is dropped after 24 hours',
        'Writes on the publisher block until the subscriber returns',
      ],
      answer: 0,
      explain: 'A slot guarantees that WAL is kept until its consumer confirms it. Monitor `pg_replication_slots` and set `max_slot_wal_keep_size` to cap it.',
    },
    {
      q: 'After failover, the new primary is serving writes. What is the problem with this step?',
      code: `-- standby
SELECT pg_promote();          -- now on timeline 2
-- old primary (timeline 1) comes back up
-- operator points it at the new primary as a replica
-- and starts it`,
      options: [
        'Its WAL may contain commits the new primary never got; it needs pg_rewind or a rebuild first',
        'Nothing: it detects the new timeline and replays from there automatically',
        'pg_promote() must be run again on the old primary',
        'Timelines only matter for logical replication',
      ],
      answer: 0,
      explain: 'The histories diverged at the promotion point. The old primary may be ahead on the old timeline and cannot follow the new one until `pg_rewind` (or a fresh base backup) brings it back to the divergence point.',
    },
    {
      q: 'Both servers accept these inserts. Why?',
      code: `-- replica
SELECT pg_promote();
INSERT INTO orders(status) VALUES ('on-new-primary');
-- old primary, still running
INSERT INTO orders(status) VALUES ('on-old-primary');`,
      options: [
        'PostgreSQL does not fence the old primary; preventing split brain is the orchestrator\'s job',
        'The old primary should have refused, so this is a bug',
        'Promotion makes them multi-leader, and they will merge both rows',
        'The second insert will be rolled back when the servers reconnect',
      ],
      answer: 0,
      explain: 'Promotion only changes the standby. The old primary keeps working until something (Patroni with etcd, a cloud control plane, STONITH) stops it. The two diverged histories never merge.',
    },
    {
      q: 'Rails app with `database_selector = { delay: 2.seconds }`. A user saves, and a background job enqueued in the same request reads the record from a replica. A backfill has pushed lag to 30 s. What does the job see?',
      options: [
        'Possibly no record: the job is outside the user\'s 2 s window and the replica is 30 s behind',
        'The record, because jobs always use the primary',
        'The record, because the 2 s delay is extended to match lag',
        'An error from the replica',
      ],
      answer: 0,
      explain: 'The time window is a guess that lag stays below it, and it only applies to that user\'s web requests. Jobs that read right after a write should use the writing role, or check the replica\'s replay LSN.',
    },
    {
      q: 'Which statement about a MySQL 8 replica is true?',
      options: [
        'It accepts writes unless `read_only` or `super_read_only` is set',
        'It is read-only by design, like a PostgreSQL hot standby',
        'It replays InnoDB\'s redo log, so it must be byte-identical',
        'It is always synchronous',
      ],
      answer: 0,
      explain: 'MySQL replicas replay the binlog as row events into a normal, writable server. Writing to one by accident creates silent divergence, so production replicas set `super_read_only`.',
    },
    {
      q: 'You want read-your-writes without a fixed time window. Which approach works?',
      code: `-- after the write, on the primary
SELECT pg_current_wal_lsn();     -- stash '0/302CF98'
-- before the user's next read, on a replica
SELECT pg_last_wal_replay_lsn() >= '0/302CF98'::pg_lsn;`,
      options: [
        'Use the replica only if this returns true, otherwise read from the primary',
        'Use the replica only if this returns false',
        'It does not work: LSNs differ between primary and replica',
        'It works only with logical replication',
      ],
      answer: 0,
      explain: 'Physical replicas replay the same WAL, so LSNs are comparable. Once the replica has replayed past the write\'s position, the write is visible there.',
    },
  ],
  'db-partitioning': [
    {
      q: 'Which partitions does this query scan?',
      code: `-- payments PARTITION BY RANGE (created_at)
-- payments_2026_10, payments_2026_11, payments_2026_12 (monthly)
EXPLAIN SELECT sum(amount) FROM payments
WHERE created_at >= '2026-12-01' AND created_at < '2026-12-15';`,
      options: [
        'Only payments_2026_12',
        'All three, then filters',
        'payments_2026_11 and payments_2026_12',
        'None: it reads the parent table',
      ],
      answer: 0,
      explain: 'The predicate compares the key with constants, so the planner prunes at plan time and the plan contains a single scan of the December partition.',
    },
    {
      q: 'Same monthly `payments` table. Which partitions does this one scan?',
      code: `SELECT * FROM payments
WHERE created_at::date = '2026-12-05';`,
      options: [
        'All of them: a cast of the key cannot be matched to partition bounds',
        'Only payments_2026_12',
        'Only payments_2026_12, at execution time',
        'None: the query errors because of the cast',
      ],
      answer: 0,
      explain: 'Pruning needs the partition key itself in the comparison. Rewrite as `created_at >= \'2026-12-05\' AND created_at < \'2026-12-06\'`.',
    },
    {
      q: 'What happens?',
      code: `CREATE TABLE payments (
  id bigint GENERATED ALWAYS AS IDENTITY,
  created_at timestamptz NOT NULL,
  amount numeric(12,2),
  PRIMARY KEY (id)
) PARTITION BY RANGE (created_at);`,
      options: [
        'Error: a unique constraint on a partitioned table must include all partitioning columns',
        'It succeeds and id is unique across all partitions',
        'It succeeds, but id is only unique within each partition',
        'It succeeds, and Postgres adds created_at to the key silently',
      ],
      answer: 0,
      explain: 'Each partition has its own B-tree, so Postgres can only enforce uniqueness that is guaranteed to be checkable inside one partition. Use `PRIMARY KEY (id, created_at)`.',
    },
    {
      q: 'In a plan you see `Append` with `Subplans Removed: 2`. What does it mean?',
      code: `PREPARE q(timestamptz) AS
  SELECT count(*) FROM payments WHERE created_at >= $1;
SET plan_cache_mode = force_generic_plan;
EXPLAIN ANALYZE EXECUTE q('2026-12-20');`,
      options: [
        'Execution-time pruning skipped two partitions once the parameter value was known',
        'Two partitions were empty',
        'Two partitions were locked and skipped',
        'The planner removed two duplicate scans of the same partition',
      ],
      answer: 0,
      explain: 'A generic plan cannot know `$1` at plan time, so it includes every partition, and the executor removes those that cannot match when it starts running. The same happens with `now()`.',
    },
    {
      q: 'Table is `PARTITION BY HASH (tenant_id)` with 4 partitions. Which query touches only one partition?',
      options: [
        '`WHERE tenant_id = 7`',
        '`WHERE tenant_id > 90`',
        '`WHERE tenant_id BETWEEN 7 AND 8`',
        '`WHERE tenant_id + 0 = 7`',
      ],
      answer: 0,
      explain: 'Hash partitioning can only prune on equality (and `IN` lists). A range of values hashes to unpredictable partitions, so every one is scanned.',
    },
    {
      q: 'No partition covers January 2027 and there is no default partition. What happens?',
      code: `INSERT INTO payments(account_id, created_at, amount)
VALUES (1, '2027-01-03', 5);`,
      options: [
        'Error: no partition of relation "payments" found for row',
        'The row is stored in the parent table',
        'Postgres creates payments_2027_01 automatically',
        'The row goes into the last partition',
      ],
      answer: 0,
      explain: 'The parent has no storage and Postgres never creates partitions on its own. Create them ahead of time with a scheduled job or `pg_partman`.',
    },
    {
      q: 'Partitioned by `created_at` monthly with an index on `account_id`. How is this query executed over 36 partitions?',
      code: `SELECT * FROM payments WHERE account_id = 42;`,
      options: [
        'An Append over 36 index scans, one per partition',
        'One scan of a single global index on account_id',
        'A sequential scan of the parent table',
        'It is pruned to the newest partition',
      ],
      answer: 0,
      explain: 'Postgres has no global indexes: `CREATE INDEX` on the parent creates one index per partition. Without the partition key in the WHERE, every partition is probed.',
    },
    {
      q: 'You need to drop seven-year-old payments every month. Which is the best approach on a time-partitioned table?',
      options: [
        'DETACH PARTITION ... CONCURRENTLY, then DROP TABLE the old partition',
        'DELETE FROM payments WHERE created_at < now() - interval \'7 years\'',
        'TRUNCATE payments, then reload recent data',
        'VACUUM FULL on the parent',
      ],
      answer: 0,
      explain: 'Dropping a partition is a catalog change: no per-row deletes, no WAL for every row, no bloat for vacuum to clean up.',
    },
    {
      q: 'Why does this migration fail?',
      code: `BEGIN;
ALTER TABLE payments
  DETACH PARTITION payments_2019_01 CONCURRENTLY;
COMMIT;`,
      options: [
        'DETACH ... CONCURRENTLY cannot run inside a transaction block',
        'CONCURRENTLY only works for CREATE INDEX',
        'Old partitions must be empty before detaching',
        'You must lock the parent table first',
      ],
      answer: 0,
      explain: 'Like `CREATE INDEX CONCURRENTLY`, it uses multiple internal transactions. Migration tools must run it without their usual wrapping transaction.',
    },
    {
      q: '`payments_default` already holds a row for 2027-01-03. What happens?',
      code: `CREATE TABLE payments_default PARTITION OF payments DEFAULT;
-- ... a row for 2027-01-03 lands in payments_default ...
CREATE TABLE payments_2027_01 PARTITION OF payments
  FOR VALUES FROM ('2027-01-01') TO ('2027-02-01');`,
      options: [
        'Error: the default partition\'s updated constraint would be violated by some row',
        'The row moves into payments_2027_01 automatically',
        'Both partitions now contain the row',
        'It succeeds, and the row stays in default and becomes invisible',
      ],
      answer: 0,
      explain: 'Creating a partition must check that the default partition holds no rows for the new range. Move them out first. Default partitions also block `DETACH ... CONCURRENTLY`.',
    },
    {
      q: 'What happens to this row?',
      code: `-- row id 500 currently in payments_2026_12
UPDATE payments SET created_at = '2026-11-15'
WHERE id = 500
RETURNING tableoid::regclass;`,
      options: [
        'It moves to payments_2026_11; RETURNING shows payments_2026_11',
        'Error: partition key columns cannot be updated',
        'It stays in payments_2026_12 with the new date',
        'It is copied, leaving a duplicate in payments_2026_12',
      ],
      answer: 0,
      explain: 'Since PostgreSQL 11 an UPDATE that changes the key across a boundary is executed as a delete from one partition and an insert into the other.',
    },
    {
      q: 'Most queries on `payments` filter by `account_id` and almost never by date. You partition by month on `created_at`. What happens to those queries?',
      options: [
        'They get slower: each now probes every partition\'s index',
        'They get faster because each partition is smaller',
        'Nothing changes',
        'Postgres reroutes them using the account_id index automatically',
      ],
      answer: 0,
      explain: 'Pick the partition key from the dominant query and retention pattern. Without the key in the WHERE, partitioning only adds per-partition overhead.',
    },
    {
      q: 'What is the main difference between partitioning and sharding?',
      options: [
        'Partitioning keeps child tables on one server; sharding places data on different servers',
        'Partitioning splits columns; sharding splits rows',
        'Sharding is a PostgreSQL feature; partitioning is an application pattern',
        'They are the same thing with different names',
      ],
      answer: 0,
      explain: 'Partitioning is transparent to queries and needs no routing. Sharding needs a router (app code, proxy or Citus) and makes cross-shard queries and transactions hard.',
    },
    {
      q: 'You shard users across 4 servers with `shard = hash(user_id) % 4` and must add a 5th. What is the problem, and the usual fix?',
      options: [
        'Most keys change shard; use many logical shards mapped to servers and move whole shards',
        'Only new users go to the 5th server, so nothing moves',
        'Postgres rebalances hash partitions across servers automatically',
        'Only 1/5 of keys move, so it is cheap',
      ],
      answer: 0,
      explain: 'Changing the modulus remaps most keys (about 80% going from 4 to 5). Fixed logical shards (or consistent hashing) mean adding a server only moves the shards you choose to give it.',
    },
    {
      q: 'MySQL 8 InnoDB. Which is true about partitioned tables?',
      options: [
        'They cannot have foreign keys, and unique keys must include the partitioning columns',
        'They support global unique indexes on any column',
        'They support foreign keys only to other partitioned tables',
        'MySQL does not support partitioning',
      ],
      answer: 0,
      explain: 'MySQL shares the Postgres rule about unique keys and goes further: foreign keys are not supported on partitioned InnoDB tables at all.',
    },
  ],
  'db-connection-pooling': [
    {
      q: 'PostgreSQL with `max_connections = 100`. How many connections do these app pods try to open at peak?',
      code: `# 12 pods, each a Spring Boot app
spring.datasource.hikari.maximum-pool-size=10
# plus a batch service: 3 pods, pool 10`,
      options: [
        '150, which exceeds 100 and fails with "too many clients"',
        '10, because the pool is shared across pods',
        '100, because Hikari caps at max_connections',
        '15, one per pod',
      ],
      answer: 0,
      explain: 'Each JVM has its own pool. 15 pods × 10 = 150, and there are also 3 reserved superuser slots. Use fewer connections per pod or put PgBouncer in front.',
    },
    {
      q: 'Why is opening a PostgreSQL connection much more expensive than opening a MySQL one?',
      options: [
        'Postgres forks a new OS process per connection; MySQL uses a thread',
        'Postgres connections use TLS by default',
        'Postgres reads the whole catalog from disk on every query',
        'MySQL keeps no state per connection',
      ],
      answer: 0,
      explain: 'Each Postgres backend is a separate process with its own memory and caches that warm up from cold. Threads are cheaper to create, though MySQL still benefits from pooling.',
    },
    {
      q: 'Behind PgBouncer in transaction mode. What happens to the second query?',
      code: `-- request 1
SET statement_timeout = '5s';
SELECT ...;
-- request 2 from a different app instance,
-- given the same server backend by PgBouncer
SELECT pg_sleep(10);`,
      options: [
        'It is cancelled after 5 s: the SET stayed on the backend and leaked to another client',
        'It runs for 10 s: PgBouncer resets settings between transactions',
        'It fails because SET is forbidden in transaction mode',
        'It runs for 10 s because statement_timeout only applies to writes',
      ],
      answer: 0,
      explain: 'A plain `SET` is session state on the server backend, which outlives your transaction and is lent to the next client. Use `SET LOCAL` inside a transaction instead.',
    },
    {
      q: 'Which lock is safe to use through PgBouncer in transaction mode?',
      options: [
        '`pg_advisory_xact_lock(7)` inside BEGIN ... COMMIT',
        '`pg_advisory_lock(7)`, released later with `pg_advisory_unlock(7)`',
        '`LOCK TABLE ... IN SHARE MODE` outside a transaction',
        'A `LISTEN` channel used as a mutex',
      ],
      answer: 0,
      explain: 'The transaction-level lock is released at COMMIT, exactly when PgBouncer gives the backend back. A session-level lock stays held by a backend that another client may now be using, and your unlock may go to a different backend.',
    },
    {
      q: 'A Java app behind PgBouncer (transaction mode, `max_prepared_statements = 0`) starts failing after a few requests. Why?',
      code: `org.postgresql.util.PSQLException:
  ERROR: prepared statement "S_1" does not exist`,
      options: [
        'pgJDBC switched to a server-side prepared statement, then ran it on a different backend',
        'The SQL has a syntax error',
        'The statement cache in HikariCP is too small',
        'The transaction timed out and the statement was dropped',
      ],
      answer: 0,
      explain: 'After `prepareThreshold` executions (5 by default) pgJDBC prepares statements on the server. The next transaction may land on a backend that never saw `S_1`. Set `prepareThreshold=0`, or enable PgBouncer 1.21+ `max_prepared_statements`.',
    },
    {
      q: 'Which PgBouncer pool mode refuses a transaction with several statements?',
      options: [
        'statement',
        'transaction',
        'session',
      ],
      answer: 0,
      explain: 'Statement mode returns the server connection after every statement, so multi-statement transactions cannot work and are refused. Session mode is the default.',
    },
    {
      q: 'Requests time out waiting for a connection, yet the database CPU is idle. What is the most likely cause?',
      code: `@Transactional
public void pay(Order o) {
    orderRepository.save(o);
    gateway.charge(o);          // HTTP call, about 2 s
    o.markPaid();
}
// Hikari pool: 10, traffic: 8 pay requests/s`,
      options: [
        'Each request holds a connection for the whole 2 s HTTP call, so 16 are needed and the pool of 10 runs out',
        'The database is too slow and needs more CPU',
        'Hikari\'s connectionTimeout is too short',
        'save() opens a second connection for each request',
      ],
      answer: 0,
      explain: 'Little\'s law: 8 requests/s × 2 s held = 16 busy connections. Move the external call outside the transaction so the connection is only held for the database work.',
    },
    {
      q: 'Spring Boot defaults. 50 threads call the database at once with a Hikari pool of 10. What does the 11th thread get?',
      options: [
        'It waits up to connectionTimeout (30 s), then gets SQLTransientConnectionException if none is free',
        'A new connection beyond the pool size',
        'An immediate exception',
        'A connection shared with another thread',
      ],
      answer: 0,
      explain: 'Hikari never exceeds `maximumPoolSize`. Waiting threads block until a connection is returned or `connectionTimeout` passes; many teams lower it to fail fast.',
    },
    {
      q: 'Rails with Puma: 4 workers per container, 5 threads each, `pool: 5`, 6 containers. Plus Sidekiq: 2 processes with `concurrency: 10` and `pool: 10`. Total connections at peak?',
      options: [
        '140',
        '40',
        '50',
        '20',
      ],
      answer: 0,
      explain: 'ActiveRecord pools are per process. Puma: 6 × 4 × 5 = 120. Sidekiq: 2 × 10 = 20. Total 140.',
    },
    {
      q: 'An app sends 2,000 queries per second and each holds a connection for 5 ms on average. About how many connections are busy at once?',
      options: [
        '10',
        '400',
        '2,000',
        '100',
      ],
      answer: 0,
      explain: 'Little\'s law: concurrency = arrival rate × time in system = 2,000/s × 0.005 s = 10. A pool much larger than this mostly sits idle or adds contention.',
    },
    {
      q: 'A database server has 8 cores and SSDs. A teammate wants a total pool of 500 connections "for throughput". What is the likely result under load?',
      options: [
        'Worse latency: only about 8 queries run at once, and the rest contend for CPU, locks and memory',
        'About 60 times the throughput of a 8-connection pool',
        'No effect at all, because idle connections are free',
        'The database rejects pools above 2 × cores',
      ],
      answer: 0,
      explain: 'Active connections beyond what the cores and disks can serve just queue inside the database, where queueing is expensive. HikariCP\'s guidance starts from about cores × 2 plus disks and then measures.',
    },
    {
      q: 'What does this show?',
      code: `SELECT state, count(*) FROM pg_stat_activity
WHERE backend_type = 'client backend' GROUP BY state;

        state        | count
---------------------+-------
 active              |     3
 idle                |    40
 idle in transaction |    57`,
      options: [
        '57 connections are inside open transactions doing nothing, holding pool slots and locks',
        '57 connections are waiting for a free pool slot',
        'The database is running 57 queries in parallel',
        'Autovacuum is using 57 connections',
      ],
      answer: 0,
      explain: '`idle in transaction` means BEGIN was issued and the client is busy elsewhere. Those connections hold locks and block vacuum cleanup. `idle_in_transaction_session_timeout` ends them.',
    },
    {
      q: 'A Rails app is moved behind PgBouncer in transaction mode. Which database.yml change is needed?',
      options: [
        '`prepared_statements: false` and `advisory_locks: false`',
        '`pool: 1`',
        '`reaping_frequency: 0`',
        'Nothing: ActiveRecord detects PgBouncer automatically',
      ],
      answer: 0,
      explain: 'ActiveRecord prepares statements per connection and takes session-level advisory locks during migrations. Both assume the same backend for the whole session.',
    },
    {
      q: 'Pool of 10, 10 threads. Each thread runs `outer()`. What can happen?',
      code: `@Transactional
public void outer() {
    repo.save(a);           // holds connection 1
    audit.inner();          // REQUIRES_NEW: needs a second one
}
// audit.inner() is @Transactional(propagation = REQUIRES_NEW)`,
      options: [
        'Every thread holds one connection and waits for a second: the pool deadlocks until connectionTimeout',
        'REQUIRES_NEW reuses connection 1, so nothing happens',
        'Hikari creates extra connections for nested transactions',
        'The database detects a deadlock and aborts one transaction',
      ],
      answer: 0,
      explain: '`REQUIRES_NEW` suspends the outer transaction and needs another physical connection while still holding the first. Size the pool above threads × connections each needs at once, or avoid the pattern.',
    },
    {
      q: 'Why does Spring Boot warn at startup that `spring.jpa.open-in-view` is enabled by default?',
      options: [
        'The Hibernate session stays open for the whole request, so a connection it used can be held while the view renders',
        'It disables transactions for controllers',
        'It opens a second connection per request',
        'It turns off the connection pool',
      ],
      answer: 0,
      explain: 'Open-in-view makes lazy loading work in views, at the price of longer connection hold times and hidden queries. Set it to false and fetch what the response needs inside the service.',
    },
  ],
}
