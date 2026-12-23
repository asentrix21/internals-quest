import type { Level } from '../../types.ts'

export const levels: Level[] = [
  {
    id: 'db-mvcc',
    track: 'db',
    module: 'db-tx',
    title: 'MVCC & version chains',
    blurb: 'xmin/xmax tuples, snapshots, InnoDB undo logs, vacuum, bloat and the cost of one long transaction',
    lesson: [
      'An UPDATE writes a **new row version**; each transaction sees the versions committed as of its **snapshot**.',
      '- PostgreSQL keeps versions in the heap, tagged with `xmin` (creator) and `xmax` (deleter or locker); **VACUUM** removes dead ones.',
      '- InnoDB updates the row in place and keeps old values in the **undo log**; a purge thread drops undo nobody needs.',
      '- `READ COMMITTED` takes a snapshot per statement; `REPEATABLE READ` keeps the first one for the whole transaction.',
      '- One old snapshot or long-open writing transaction holds back cleanup for the **whole** database: bloat, slower scans.',
      '- VACUUM makes space reusable but does not shrink the file; HOT updates avoid new index entries when no indexed column changes.',
    ],
    quizSize: 5,
  },
  {
    id: 'db-locks-deadlocks',
    track: 'db',
    module: 'db-tx',
    title: 'Row locks & deadlocks',
    blurb: 'FOR UPDATE, SKIP LOCKED, NOWAIT, lock queues, deadlock detection, lock ordering and InnoDB gap locks',
    lesson: [
      'Writers lock the rows they change until COMMIT; `SELECT ... FOR UPDATE` locks rows on purpose. Plain reads never wait.',
      '- PostgreSQL stores row locks in the tuple (`xmax`); a waiter waits on the holder\'s **transaction id**.',
      '- At READ COMMITTED a woken waiter re-checks its `WHERE` on the newest version; at REPEATABLE READ it gets a serialization error.',
      '- `NOWAIT` fails fast, `SKIP LOCKED` skips busy rows (job queues), `lock_timeout` bounds the wait; DDL waiting for a lock blocks everyone behind it.',
      '- Deadlocks: PostgreSQL checks after `deadlock_timeout` (1 s) and aborts one transaction; InnoDB detects at once. Fix with **consistent lock order**.',
      '- InnoDB `REPEATABLE READ` takes next-key (gap) locks on scanned ranges; PostgreSQL has none.',
    ],
    quizSize: 5,
  },
  {
    id: 'db-optimistic-locking',
    track: 'db',
    module: 'db-tx',
    title: 'Optimistic vs pessimistic locking',
    blurb: 'Version columns, compare-and-set UPDATEs, retries, lost updates, and when to lock first instead',
    lesson: [
      '**Pessimistic**: lock first (`FOR UPDATE`), others wait. **Optimistic**: write with `WHERE version = ?`; 0 rows means a conflict.',
      '- The CAS `UPDATE` still takes a row lock: a concurrent writer waits, re-checks the version and gets 0 rows (or a serialization error at REPEATABLE READ).',
      '- Hibernate `@Version` / Rails `lock_version` add the check and bump the version; a miss throws `ObjectOptimisticLockingFailureException` / `StaleObjectError`.',
      '- Retry from the **read**, in a **new transaction**, a few times. Bulk updates (`update_all`, JPQL `update`) skip the version.',
      '- Optimistic for long think time and rare conflicts; pessimistic or an atomic `UPDATE` for hot rows.',
    ],
    quizSize: 5,
  },
]
