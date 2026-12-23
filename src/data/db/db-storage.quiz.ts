import type { Question } from '../../types.ts'

// Quiz questions for db-storage, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'db-buffer-pool': [
    {
      q: 'PostgreSQL 16, server just restarted. What does `read=5` tell you?',
      code: `EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM orders WHERE id = 42;

 Index Scan using orders_pkey on orders (actual rows=1 loops=1)
   Index Cond: (id = 42)
   Buffers: shared hit=4 read=5`,
      options: [
        '5 pages were not in shared_buffers and were requested from the OS; they may have come from the OS page cache or from disk',
        '5 pages were read from the physical disk, with one seek each',
        '5 rows were examined before the matching row was found',
        '5 WAL records were replayed to rebuild the pages',
      ],
      answer: 0,
      explain: 'Buffers counts pages, and `read` means "not in shared_buffers". PostgreSQL reads through the operating system, so it cannot tell whether the OS served the page from its own cache or from the device.',
    },
    {
      q: 'PostgreSQL 16 defaults (`synchronous_commit = on`). The statement below returns. What is guaranteed to be on disk at that moment?',
      code: `UPDATE invoices SET status = 'paid' WHERE id = 7;
-- autocommit: COMMIT has returned to the client`,
      options: [
        'The WAL record for the change; the heap page holding the row may exist only as a dirty page in shared_buffers',
        'The updated heap page, written before the commit was acknowledged',
        'Both the WAL record and the heap page, written together in one fsync',
        'Nothing yet; the WAL and the page are both flushed at the next checkpoint',
      ],
      answer: 0,
      explain: 'Commit only waits for the WAL to be flushed. The data page stays dirty in memory and is written later by the checkpointer, the background writer or a backend; after a crash, redo from the WAL rebuilds it.',
    },
    {
      q: 'PostgreSQL 16, `pg_buffercache` installed. What does the last query return?',
      code: `UPDATE orders SET status = 'shipped' WHERE id <= 1000;
CHECKPOINT;
SELECT count(*) FILTER (WHERE isdirty) AS dirty
FROM pg_buffercache
WHERE relfilenode = pg_relation_filenode('orders');`,
      options: [
        '0: the checkpoint wrote out every page that was dirty when it started',
        'About 1,000: one dirty page per updated row stays dirty until eviction',
        'The same number as before the checkpoint: CHECKPOINT only writes WAL',
        'It errors: dirty pages cannot be inspected while the table is in use',
      ],
      answer: 0,
      explain: 'A checkpoint writes and fsyncs every buffer that is dirty at its start, so with no other activity the count drops to 0. The pages stay cached; they are just clean now.',
    },
    {
      q: 'PostgreSQL 16 stats on a busy write-heavy server. What does this suggest?',
      code: `SELECT checkpoints_timed, checkpoints_req FROM pg_stat_bgwriter;

 checkpoints_timed | checkpoints_req
-------------------+-----------------
                12 |             340`,
      options: [
        'WAL keeps reaching max_wal_size before checkpoint_timeout, so checkpoints run too often; consider raising max_wal_size',
        'shared_buffers is too small, so pages are evicted before they are checkpointed',
        'The checkpointer process keeps crashing and restarting',
        'Someone runs CHECKPOINT by hand on a cron schedule 340 times a day',
      ],
      answer: 0,
      explain: '`checkpoints_req` counts checkpoints triggered by demand, mostly WAL volume hitting `max_wal_size`. Frequent checkpoints mean more page writes and more full-page images in WAL; a larger `max_wal_size` spreads them out.',
    },
    {
      q: 'PostgreSQL 16, a freshly loaded table (no VACUUM yet) is scanned for the first time. Why does a read-only query report dirtied and written pages?',
      code: `EXPLAIN (ANALYZE, BUFFERS) SELECT count(*) FROM big;

   ->  Parallel Seq Scan on big
         Buffers: shared read=8832 dirtied=8824 written=8736`,
      options: [
        'The scan sets hint bits (cached commit status) on the rows, dirtying pages, and the scan\'s small ring buffer forces it to write them out to reuse slots',
        'EXPLAIN ANALYZE runs the query twice and the second run rewrites the pages',
        'count(*) updates the table\'s stored row count on every page',
        'Parallel workers copy pages into temporary files that are counted as writes',
      ],
      answer: 0,
      explain: 'The first reader after a bulk load records each row\'s commit status in hint bits, which modifies the page. A big sequential scan uses a 256 KB ring, so it must write those dirty pages itself before reusing a slot.',
    },
    {
      q: 'PostgreSQL 16, `shared_buffers = 128MB`. A report runs a sequential scan over a 2 GB table. What happens to the cache?',
      options: [
        'The scan cycles through a small private ring buffer, so most of the existing hot pages stay cached',
        'The scan fills all of shared_buffers and evicts every hot page',
        'The scan bypasses shared_buffers entirely and reads straight from disk',
        'PostgreSQL refuses to scan a table larger than shared_buffers without an index',
      ],
      answer: 0,
      explain: 'Sequential scans of tables bigger than a quarter of `shared_buffers` use a 256 KB ring (the "bulkread" strategy), protecting the main cache. The pages do still go through shared buffers, just a small set of them.',
    },
    {
      q: 'How does PostgreSQL\'s clock-sweep pick a buffer to evict?',
      options: [
        'It walks the buffers, decrementing each usage count, and takes the first unpinned buffer whose count is already 0',
        'It evicts the buffer that was loaded earliest (first in, first out)',
        'It evicts a random unpinned buffer',
        'It evicts the buffer belonging to the largest table',
      ],
      answer: 0,
      explain: 'Each access bumps a buffer\'s usage count (up to 5), and each pass of the clock hand lowers it. Frequently used pages keep getting bumped and survive; idle ones reach 0 and are reused.',
    },
    {
      q: 'MySQL 8 InnoDB. Why does a newly read page go into the "old" part of the LRU list instead of the head?',
      options: [
        'So a one-off scan cannot push hot pages out: a page is promoted to the young part only if accessed again after innodb_old_blocks_time',
        'Because the head of the list is reserved for dirty pages waiting to be flushed',
        'So the page is written to the doublewrite buffer before it can be used',
        'Because new pages are compressed first and decompressed on promotion',
      ],
      answer: 0,
      explain: 'Midpoint insertion makes the old sublist a probation area. A full scan touches each page once, so its pages age out of the old sublist without disturbing the frequently used young pages.',
    },
    {
      q: 'A server has 64 GB of RAM and runs only PostgreSQL. Why is `shared_buffers` usually set to around 16 GB rather than 50 GB?',
      options: [
        'PostgreSQL reads through the OS page cache, so pages are often cached twice; leaving RAM to the OS cache and to query memory works better',
        'PostgreSQL cannot address more than 16 GB of shared memory',
        'Larger shared_buffers makes every commit fsync more data',
        'The planner ignores pages beyond the first 16 GB of the cache',
      ],
      answer: 0,
      explain: 'This is double buffering: PostgreSQL does not use direct I/O for data files, so the OS cache holds copies too. InnoDB usually uses O_DIRECT and is therefore given a much larger share of RAM.',
    },
    {
      q: 'You set `effective_cache_size = 48GB` on PostgreSQL 16. What changes?',
      options: [
        'Only the planner\'s estimate of how much data is cached, which makes index scans look cheaper; no memory is allocated',
        'PostgreSQL allocates 48 GB of shared memory at startup',
        'The OS page cache is limited to 48 GB',
        'shared_buffers grows dynamically up to 48 GB under load',
      ],
      answer: 0,
      explain: '`effective_cache_size` is a planner hint covering shared_buffers plus the OS cache. Only `shared_buffers` actually allocates the buffer pool.',
    },
    {
      q: 'PostgreSQL 16 defaults. Right after each checkpoint, WAL volume jumps even though the write rate is steady. Why?',
      options: [
        'The first change to each page after a checkpoint writes a full image of that page into the WAL (full_page_writes)',
        'The checkpointer copies every dirty page into the WAL before writing it',
        'Autovacuum always starts immediately after a checkpoint',
        'WAL segments are pre-filled with zeros after each checkpoint',
      ],
      answer: 0,
      explain: 'Full-page images protect against torn pages: if a crash interrupts a page write, recovery restores the whole page from WAL. They are needed only once per page per checkpoint cycle, so more frequent checkpoints mean more of them.',
    },
    {
      q: 'After a planned restart of the PostgreSQL primary, p99 latency is high for twenty minutes and then recovers without any change. What is the most likely cause?',
      options: [
        'A cold buffer pool: the working set had to be read back into shared_buffers; pg_prewarm can reload it',
        'The planner statistics were lost and had to be rebuilt by ANALYZE',
        'All indexes are rebuilt in the background after a restart',
        'The WAL had to be replayed from the beginning of the database',
      ],
      answer: 0,
      explain: 'shared_buffers is empty after a restart, so the first queries do real I/O until the hot pages are back. pg_prewarm (with autoprewarm in shared_preload_libraries) reloads the previous contents; InnoDB dumps and reloads its hottest pages by default.',
    },
    {
      q: 'Rails data migration on a large PostgreSQL table. Compared with one `update_all`, what does the batched version change?',
      code: `# A
Invoice.where(currency: nil).update_all(currency: 'USD')

# B
Invoice.where(currency: nil).in_batches(of: 10_000) do |batch|
  batch.update_all(currency: 'USD')
  sleep 0.1
end`,
      options: [
        'Roughly the same pages get dirtied, but in short transactions spread over time, so WAL, checkpoints and replicas are not hit by one huge burst',
        'B dirties far fewer pages because each batch reuses the same buffers',
        'B writes the changes straight to disk, skipping the buffer pool',
        'A is safer because a single statement never creates dirty pages',
      ],
      answer: 0,
      explain: 'Every changed row still produces a new row version and WAL. Batching does not reduce the total, but it avoids one giant transaction holding locks, a WAL spike that forces requested checkpoints, and a long replication lag.',
    },
    {
      q: 'You move heavy reporting queries from the primary to a streaming replica. What happens to buffer caching?',
      options: [
        'The replica has its own buffer pool, warmed by the reports; the primary\'s cache stays full of the pages web traffic needs',
        'The replica shares the primary\'s shared_buffers over the network',
        'The primary\'s cache is cleared whenever the replica runs a report',
        'Replicas have no buffer pool and always read from disk',
      ],
      answer: 0,
      explain: 'Each server caches independently. Separating workloads keeps the primary\'s working set hot; the price is replication lag on the replica.',
    },
    {
      q: 'Which statement about the checkpoint in PostgreSQL is correct?',
      options: [
        'It bounds crash recovery: redo starts from the last checkpoint, so WAL before it is no longer needed for recovery',
        'It is the moment when transactions are committed',
        'It writes only the pages changed by committed transactions and discards the rest',
        'It copies the whole database into the WAL',
      ],
      answer: 0,
      explain: 'Once all pages dirty at the checkpoint start are on disk, recovery only has to replay WAL written after it. Commit is separate; dirty pages from in-progress transactions are written too, since recovery and MVCC handle their visibility.',
    },
  ],
  'db-row-column': [
    {
      q: 'PostgreSQL 16, no indexes on `invoices` except the primary key on `id`. How many heap pages does the query read?',
      code: `SELECT pg_relation_size('invoices') / 8192 AS pages;
--  7168      (7 columns, 200,000 rows)

SELECT sum(amount) FROM invoices;`,
      options: [
        'All 7,168: a heap scan reads whole pages, with every column of every row',
        'About 1,000: only the bytes of the amount column are read',
        'One page per distinct amount value',
        'None: sum() is answered from table statistics',
      ],
      answer: 0,
      explain: 'In a row store, columns of a row share a page, so reading one column means reading every page. A narrow copy with just `id, amount` was 1,088 pages: the row width, not the query, sets the cost.',
    },
    {
      q: 'Rails on PostgreSQL, no index on `amount`. Compared with loading full records, what does `pluck` save?',
      code: `Invoice.where(status: 'paid').pluck(:amount)
# vs
Invoice.where(status: 'paid').to_a.map(&:amount)`,
      options: [
        'Network transfer and Ruby object allocation; the server still reads the same heap pages',
        'Heap pages: PostgreSQL reads only the amount column from disk',
        'Nothing: Rails turns pluck into SELECT * and filters in Ruby',
        'The WHERE clause: pluck skips filtering on the server',
      ],
      answer: 0,
      explain: '`pluck` sends `SELECT amount ... WHERE status = ...`, so fewer bytes cross the wire and no models are built. The heap scan still reads every page that holds matching rows, because a row store cannot read one column alone.',
    },
    {
      q: 'Why do columns compress so much better in a column store than rows do in a row store?',
      options: [
        'Values of the same type and similar content sit next to each other, so dictionary, run-length and delta encodings work well',
        'Column stores use a stronger general-purpose compression algorithm that row stores cannot use',
        'Column stores drop duplicate rows when loading',
        'Column stores keep only the most recent value of each column',
      ],
      answer: 0,
      explain: 'A status column is a long run of a few distinct strings; a timestamp column grows steadily. Those patterns vanish when values are interleaved with other columns in each row.',
    },
    {
      q: 'A column store holds this `status` column for 1 million rows, sorted by status. Which encoding shrinks it most?',
      code: `status: paid, paid, paid, ... (900,000 times)
        refunded, refunded, ... (100,000 times)`,
      options: [
        'Dictionary encoding (paid = 0, refunded = 1) plus run-length encoding: two runs',
        'Delta encoding of each string against the previous one',
        'Storing each string with a length prefix',
        'Bit-packing the raw UTF-8 bytes',
      ],
      answer: 0,
      explain: 'Dictionary encoding turns strings into small integer codes, and with sorted data run-length encoding stores each code once with a count: the whole column becomes about two (code, count) pairs.',
    },
    {
      q: 'A columnar table is loaded in time order, and every chunk keeps min/max of `created_at`. What happens with this query?',
      code: `SELECT sum(amount)
FROM events
WHERE created_at >= '2026-12-01';`,
      options: [
        'Chunks whose max created_at is before December are skipped without being read',
        'Every chunk is read and decompressed, then filtered row by row',
        'The engine builds a B-tree on created_at on the fly',
        'Only the amount column is read; created_at is not needed',
      ],
      answer: 0,
      explain: 'Min/max statistics (zone maps) let the engine prune chunks that cannot match. Because data arrived in time order, the ranges barely overlap and most chunks are skipped. Remaining chunks still need created_at to filter rows.',
    },
    {
      q: 'What is vectorized execution in an analytical engine?',
      options: [
        'Each operator processes a batch of values from one column per call in a tight loop, allowing SIMD and far fewer function calls than row-at-a-time',
        'Storing each row as a vector embedding for similarity search',
        'Running each query on a GPU',
        'Splitting a query into one thread per column',
      ],
      answer: 0,
      explain: 'Row-at-a-time engines (like PostgreSQL\'s executor) pay a function call per row per node. Processing a few thousand values at once amortizes that overhead and keeps the CPU caches and SIMD units busy.',
    },
    {
      q: 'An app loads an order by id, updates its status, and inserts payment rows, thousands of times a second inside transactions. Which storage layout fits?',
      options: [
        'A row store such as PostgreSQL or InnoDB',
        'A column store such as ClickHouse, because it compresses better',
        'Parquet files on object storage, rewritten on each update',
        'A column store, as long as each order has fewer than 20 columns',
      ],
      answer: 0,
      explain: 'This is OLTP: point lookups and single-row writes that touch every column of one row. A row store does that in one page; a column store must touch every column\'s storage and rewrite compressed chunks.',
    },
    {
      q: 'Product wants a dashboard of revenue by country by day over 3 years of 2 billion order lines, using 3 of 40 columns. What is the usual design?',
      options: [
        'Copy the data (CDC or batch export) into a columnar warehouse and run the dashboard there',
        'Run the GROUP BY on the primary PostgreSQL, adding an index on every column used',
        'Increase shared_buffers until the whole table fits in memory',
        'Use SELECT with only the 3 columns so PostgreSQL reads less from disk',
      ],
      answer: 0,
      explain: 'This is OLAP: few columns, huge scans. A column store reads 3 of 40 columns, compressed, with chunk skipping, and keeps the load off the OLTP database. Selecting fewer columns does not shrink a PostgreSQL heap scan.',
    },
    {
      q: 'A service inserts into a ClickHouse MergeTree table with one INSERT per incoming event, about 500 a second. What goes wrong?',
      options: [
        'Each INSERT creates a new part on disk, so parts pile up faster than background merges can combine them; inserts should be batched',
        'ClickHouse locks the whole table for each INSERT, so most inserts time out',
        'Single-row INSERTs are silently dropped by column stores',
        'Nothing; column stores are designed for one row per insert',
      ],
      answer: 0,
      explain: 'Column stores write data in column chunks, so each insert becomes its own small part. ClickHouse merges parts in the background and pushes back when there are too many; batching thousands of rows per insert avoids it.',
    },
    {
      q: 'PostgreSQL 16, right after this table was loaded (no VACUUM has run). Why is Heap Fetches so high?',
      code: `CREATE INDEX ON w2 (id) INCLUDE (amount);
ANALYZE w2;
EXPLAIN (ANALYZE, BUFFERS) SELECT sum(amount) FROM w2 WHERE id < 50000;

 Index Only Scan using w2_id_amount_idx on w2 (actual rows=49999 loops=1)
   Index Cond: (id < 50000)
   Heap Fetches: 49999`,
      options: [
        'The visibility map is not set yet, so each row\'s visibility must be checked in the heap; after VACUUM, Heap Fetches drops to 0',
        'INCLUDE columns are stored only in the heap, not in the index',
        'ANALYZE invalidated the index, so it falls back to the heap',
        'sum() always needs the full row, so index-only scans fetch every row',
      ],
      answer: 0,
      explain: 'Indexes in PostgreSQL hold no visibility information. An index-only scan can skip the heap only for pages the visibility map marks all-visible, and VACUUM sets those bits. After VACUUM the same plan showed `Heap Fetches: 0`.',
    },
    {
      q: 'PostgreSQL 16. Each `tickets` row has a 20 KB `body` text value. Does `SELECT count(*), sum(price) FROM tickets` read the bodies?',
      options: [
        'No: values that large are TOASTed (compressed and stored out of line in a side table), and the scan never fetches them',
        'Yes: a row store always reads every byte of every column',
        'Yes, but only the first 2 KB of each body',
        'No: PostgreSQL stores every text column in a separate columnar file',
      ],
      answer: 0,
      explain: 'When a row would exceed about 2 KB, TOAST compresses large values and moves them out of line, leaving a small pointer in the heap. Out-of-line values are fetched only when a query actually needs them.',
    },
    {
      q: 'A column store runs this query. What does late materialization mean here?',
      code: `SELECT customer_id, amount
FROM invoices
WHERE status = 'refunded';`,
      options: [
        'It scans status first to find matching positions, then reads customer_id and amount only at those positions',
        'It delays the query until enough similar queries arrive to batch them',
        'It builds a materialized view after the query finishes',
        'It reads all three columns fully and joins them on row number',
      ],
      answer: 0,
      explain: 'Working with positions keeps the data columnar as long as possible. If only 1% of rows are refunds, the engine reads a fraction of the other two columns and builds output rows only at the end.',
    },
    {
      q: 'You can choose the sort key of a large columnar `events` table. Why does `ORDER BY (customer_id, created_at)` usually beat random insert order?',
      options: [
        'Similar values end up adjacent, so encodings compress better and min/max ranges per chunk are narrow enough to skip chunks',
        'Sorted tables do not need to be decompressed when read',
        'The sort key replaces the need for a WHERE clause',
        'Random order prevents the engine from using more than one CPU core',
      ],
      answer: 0,
      explain: 'Sorting creates long runs and small deltas, which is what columnar encodings exploit. It also clusters each customer\'s rows into a few chunks, so a filter on customer_id prunes most of the table.',
    },
    {
      q: 'PostgreSQL 16. What does the last SELECT return?',
      code: `CREATE MATERIALIZED VIEW revenue_by_day AS
SELECT date_trunc('day', created_at) AS day, sum(amount) AS revenue
FROM invoices GROUP BY 1;

INSERT INTO invoices (id, amount, created_at) VALUES (999999, 1000, now());

SELECT revenue FROM revenue_by_day WHERE day = date_trunc('day', now());`,
      options: [
        'The revenue without the new 1,000: the view holds stored results until REFRESH MATERIALIZED VIEW runs',
        'The revenue including the new 1,000: materialized views update on every insert',
        'An error: a materialized view cannot be queried after its base table changes',
        'NULL until the view is refreshed',
      ],
      answer: 0,
      explain: 'A PostgreSQL materialized view is a stored snapshot of its query. It is a useful row-store rollup for dashboards, but it is only as fresh as its last `REFRESH`.',
    },
    {
      q: 'Which statement about storage layouts in PostgreSQL 16 and MySQL 8 is correct?',
      options: [
        'Both store tables row by row out of the box; PostgreSQL can get columnar tables only through extensions with their own access method',
        'PostgreSQL 16 stores numeric columns in a column store automatically',
        'InnoDB stores each column in a separate B-tree',
        'Both switch a table to columnar storage when it exceeds 1 billion rows',
      ],
      answer: 0,
      explain: 'PostgreSQL ships only the row-based `heap` table access method; extensions (for example Citus columnar, `USING columnar`) add columnar ones. InnoDB stores full rows in the clustered primary-key B+ tree.',
    },
  ],
}
