import type { Level } from '../../types.ts'

export const levels: Level[] = [
  {
    id: 'db-covering-index',
    track: 'db',
    module: 'db-indexing',
    title: 'Composite & covering indexes',
    blurb: 'Leftmost prefix, equality before range, INCLUDE, and index-only scans that skip the table',
    lesson: [
      'A composite index is one B+ tree sorted by its first column, then the next: like a phone book.',
      '- **Leftmost prefix**: only conditions on leading columns narrow the scan. On PostgreSQL 16 a condition on a later column alone means reading the whole index.',
      '- Order columns as **equality first, then one range or sort column**. Columns after a range no longer narrow anything.',
      '- A **covering** index holds every column the query reads, so PostgreSQL can do an **Index Only Scan**. `INCLUDE (...)` adds payload columns to the leaves only.',
      '- Index-only scans still check the **visibility map**; pages changed since the last VACUUM show up as `Heap Fetches`.',
    ],
    quizSize: 5,
  },
  {
    id: 'db-explain-plans',
    track: 'db',
    module: 'db-indexing',
    title: 'Reading EXPLAIN',
    blurb: 'Plan nodes, estimated vs actual rows, buffers, and the reasons the planner skips your index',
    lesson: [
      '`EXPLAIN` shows the chosen plan and its **estimates**; `EXPLAIN (ANALYZE, BUFFERS)` runs the query and adds **actual** rows, loops and pages.',
      '- Scan nodes: `Seq Scan`, `Index Scan`, `Index Only Scan`, and `Bitmap Index Scan` + `Bitmap Heap Scan` for medium result sizes.',
      '- `actual rows` is **per loop**: multiply by `loops`. `Index Cond` narrows the scan; `Filter` throws fetched rows away.',
      '- The planner skips an index when too many rows match, the predicate doesn’t match the index (function, cast, collation), or the **estimate is wrong**.',
      '- Find the lowest node where estimated and actual rows diverge; fix with `ANALYZE`, `CREATE STATISTICS`, or a matching index.',
    ],
    quizSize: 5,
  },
  {
    id: 'db-lsm-trees',
    track: 'db',
    module: 'db-indexing',
    title: 'LSM trees & compaction',
    blurb: 'Memtables, SSTables, bloom filters, compaction strategies, and when LSM beats a B+ tree',
    lesson: [
      'An **LSM tree** never updates in place: writes go to a WAL and an in-memory **memtable**, which is flushed to immutable sorted **SSTables**.',
      '- Reads check the memtable, then SSTables newest to oldest; the first version found wins, and a **tombstone** means "deleted".',
      '- **Bloom filters** let a read skip SSTables that definitely don’t hold the key (about 1% false positives at 10 bits per key). They don’t help range scans.',
      '- **Compaction** merges SSTables. Leveled: low read and space amplification, high write amplification. Size-tiered: the reverse.',
      '- Used by RocksDB, LevelDB, Cassandra, ScyllaDB, HBase. PostgreSQL and InnoDB are B+ tree engines.',
    ],
    quizSize: 5,
  },
]
