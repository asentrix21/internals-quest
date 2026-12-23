import type { Level } from '../../types.ts'

export const levels: Level[] = [
  {
    id: 'db-buffer-pool',
    track: 'db',
    module: 'db-storage',
    title: 'The buffer pool & checkpoints',
    blurb: 'Hits and reads, dirty pages, clock-sweep eviction, checkpoints and the OS page cache',
    lesson: [
      'Every page read or write goes through the buffer pool: `shared_buffers` in PostgreSQL, the InnoDB buffer pool in MySQL (both 128 MB by default).',
      '- An `UPDATE` only changes the cached page, which becomes **dirty**. Commit flushes the WAL, not the page.',
      '- Dirty pages are written by the **checkpointer** (every `checkpoint_timeout` or `max_wal_size`), the background writer, or a backend that needs a free slot.',
      '- Eviction: PostgreSQL clock-sweep with usage counts plus small **ring buffers** for big scans; InnoDB an LRU with midpoint insertion.',
      '- PostgreSQL also uses the OS page cache (double buffering), so `shared_buffers` is ~25% of RAM; InnoDB with `O_DIRECT` gets most of it.',
    ],
    quizSize: 5,
  },
  {
    id: 'db-row-column',
    track: 'db',
    module: 'db-storage',
    title: 'Row stores vs column stores',
    blurb: 'OLTP vs OLAP, columnar compression, zone maps, vectorized scans, and when to use which',
    lesson: [
      'Row stores (PostgreSQL, InnoDB) keep whole rows together in a page: ideal for OLTP point reads and single-row writes.',
      '- A row-store scan reads **every column**: `SUM(amount)` on a wide table reads every page of it.',
      '- Column stores keep each column in its own compressed chunks: queries read only the columns they name.',
      '- Speed-ups: dictionary/RLE/delta encoding, min/max **zone maps** to skip chunks, **vectorized** batch execution.',
      '- Cost: single-row inserts, updates and lookups are slow. Run OLTP on a row store and copy data to a columnar warehouse for analytics.',
    ],
    quizSize: 5,
  },
]
