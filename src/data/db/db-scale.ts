import type { Level } from '../../types.ts'

export const levels: Level[] = [
  {
    id: 'db-replication-lag',
    track: 'db',
    module: 'db-scale',
    title: 'Replication & replica lag',
    blurb: 'Physical vs logical replication, synchronous_commit, measuring lag, read-your-writes, promotion',
    lesson: [
      '**Physical** replication streams WAL bytes to an identical, read-only copy of the whole cluster; **logical** sends per-table row changes to a writable database.',
      '- A replica only shows what it has **replayed**. Measure lag in bytes: `pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn)`.',
      '- `synchronous_commit` waits for the standby to write, flush (`on`) or replay (`remote_apply`), but only for standbys in `synchronous_standby_names`.',
      '- Read-your-writes: send a user to the primary for a window after a write, or until the replica passes the write\'s LSN.',
      '- Logical replication skips DDL and sequences; slots keep WAL until subscribers confirm. `pg_promote()` starts a new timeline, and fencing the old primary is up to you.',
    ],
    quizSize: 5,
  },
  {
    id: 'db-partitioning',
    track: 'db',
    module: 'db-scale',
    title: 'Partitioning',
    blurb: 'Range, list and hash partitions, pruning, partition keys, retention, and how it differs from sharding',
    lesson: [
      '**Partitioning** splits one table into child tables on the same server; **sharding** splits data across servers.',
      '- Range (`FROM .. TO`, upper bound exclusive), list (`IN (...)`) and hash (`MODULUS / REMAINDER`) partitions.',
      '- **Pruning** skips partitions: at plan time for constants, at execution time for parameters and `now()`. A function or cast on the key defeats it.',
      '- Unique constraints and the primary key **must include the partition key**; each partition has its own index.',
      '- Retention becomes `DETACH PARTITION ... CONCURRENTLY` + `DROP TABLE` instead of a huge `DELETE`.',
    ],
    quizSize: 5,
  },
  {
    id: 'db-connection-pooling',
    track: 'db',
    module: 'db-scale',
    title: 'Connection pooling',
    blurb: 'Why Postgres connections are costly, pool sizing, PgBouncer modes, HikariCP and ActiveRecord pools',
    lesson: [
      'PostgreSQL forks a **process per connection**; `max_connections` defaults to 100. Total connections = app instances × pool size.',
      '- Size pools from the database\'s capacity (about cores × 2 + disks), not the app\'s thread count. Little\'s law: busy connections = rate × hold time.',
      '- HikariCP defaults: `maximumPoolSize` 10, `connectionTimeout` 30 s. ActiveRecord: `pool` per process, `checkout_timeout` 5 s.',
      '- PgBouncer **transaction mode** multiplexes heavily but breaks session state: `SET`, session advisory locks, `LISTEN`, unmanaged prepared statements.',
      '- Pool exhaustion usually comes from holding connections idle: external calls in transactions, `idle in transaction`, open-in-view.',
    ],
    quizSize: 5,
  },
]
