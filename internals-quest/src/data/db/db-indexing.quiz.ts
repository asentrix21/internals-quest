import type { Question } from '../../types.ts'

// Quiz questions for db-indexing, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'db-covering-index': [
    {
      q: 'PostgreSQL 16, index on `(customer_id, created_at)`. Which query can use the index to narrow the range of leaf pages it reads?',
      code: `CREATE INDEX orders_cust_created ON orders (customer_id, created_at);

-- A
SELECT * FROM orders WHERE customer_id = 42 AND created_at >= '2025-06-01';
-- B
SELECT * FROM orders WHERE created_at >= '2025-06-01';
-- C
SELECT * FROM orders WHERE created_at >= '2025-06-01' OR customer_id = 42;`,
      options: [
        'Only A',
        'A and B, because both mention created_at',
        'A and C, because both mention customer_id',
        'All three: the planner reorders conditions to match the index',
      ],
      answer: 0,
      explain: 'The tree is sorted by customer_id first, so only a condition on customer_id (optionally plus created_at) maps to one contiguous run of leaves. B has no leading-column condition, and C’s OR means rows outside customer 42 qualify too.',
    },
    {
      q: 'One million orders, `max_parallel_workers_per_gather = 0`, index on `(customer_id, created_at)` only. The query returns one row. Why does it read about 3,800 pages?',
      code: `EXPLAIN (ANALYZE, BUFFERS)
SELECT customer_id FROM orders WHERE created_at = '2025-03-01 00:00:00+00';

Index Only Scan using orders_cust_created on orders
    (cost=0.42..22920.43 rows=1 width=4) (actual rows=1 loops=1)
  Index Cond: (created_at = '2025-03-01 00:00:00+00'::timestamp with time zone)
  Heap Fetches: 0
  Buffers: shared hit=4 read=3832`,
      options: [
        'created_at is not the leading column, so the scan walks the entire index and checks created_at on every entry',
        'Heap Fetches: 0 means it read the whole table instead of the index',
        'The index is bloated and needs REINDEX',
        'Index Cond on created_at means it seeked directly, so the buffers come from planning',
      ],
      answer: 0,
      explain: 'PostgreSQL 16 can apply a condition on a non-leading column inside the index, but it cannot seek with it: every leaf is read. The 30 MB index (≈3,800 pages) beat a full table scan only because it is smaller than the table.',
    },
    {
      q: 'Both plans answer the same query (23 rows) on the same data. Which index produced plan X?',
      code: `SELECT customer_id, created_at FROM orders
WHERE customer_id = 42
  AND created_at >= '2025-03-01' AND created_at < '2025-06-01';

-- plan X
Index Only Scan ...  Buffers: shared hit=1 read=3
-- plan Y
Index Only Scan ...  Buffers: shared hit=1 read=1018`,
      options: [
        '(customer_id, created_at): the equality column first means one short run of leaves',
        '(created_at, customer_id): the range column first means one short run of leaves',
        'Either; both orders read the same pages for an AND of two conditions',
        'Neither; 4 buffers means the result came from a cache, not an index',
      ],
      answer: 0,
      explain: 'With customer_id first, the scan starts at (42, 2025-03-01) and stops at (42, 2025-06-01). With created_at first, it walks three months of every customer’s entries and filters customer_id, about 1,000 pages.',
    },
    {
      q: 'Right after updating 103 of customer 42’s rows (autovacuum has not run yet), the plan shows this. What do the heap fetches mean?',
      code: `UPDATE orders SET note = note || 'x' WHERE customer_id = 42;

EXPLAIN (ANALYZE, BUFFERS)
SELECT customer_id, created_at FROM orders WHERE customer_id = 42;

Index Only Scan using orders_cust_created on orders (actual rows=103 loops=1)
  Index Cond: (customer_id = 42)
  Heap Fetches: 206
  Buffers: shared hit=211`,
      options: [
        'The changed pages are no longer marked all-visible, so each matching entry (old and new versions) required a heap visit to check visibility',
        'The index is missing the note column, so PostgreSQL read it from the heap',
        'Index-only scans always fetch every heap tuple; the counter is informational',
        'The update left the index corrupt and PostgreSQL fell back to the heap',
      ],
      answer: 0,
      explain: 'Writing to a heap page clears its visibility-map bit. Until VACUUM sets it again, the index-only scan must visit the heap to check each entry, including the dead old versions. After VACUUM this plan showed `Heap Fetches: 0`.',
    },
    {
      q: 'In PostgreSQL, what sets a heap page’s bit in the visibility map, allowing index-only scans to skip that page?',
      options: [
        'VACUUM (including autovacuum), when every tuple on the page is visible to all transactions',
        'COMMIT, for every page the transaction wrote',
        'CREATE INDEX, for every page it scanned',
        'ANALYZE, when it samples the page',
      ],
      answer: 0,
      explain: 'Only VACUUM marks pages all-visible. Any insert, update or delete on the page clears the bit again, which is why index-only scans on hot tables still touch the heap.',
    },
    {
      q: 'Why does `total > 400` appear as a `Filter` instead of an `Index Cond` here?',
      code: `CREATE INDEX orders_cust_created_incl
    ON orders (customer_id, created_at) INCLUDE (total);

EXPLAIN (ANALYZE) SELECT created_at, total FROM orders
WHERE customer_id = 42 AND total > 400;

Index Only Scan using orders_cust_created_incl on orders (actual rows=21 loops=1)
  Index Cond: (customer_id = 42)
  Filter: (total > '400'::numeric)
  Rows Removed by Filter: 82
  Heap Fetches: 0`,
      options: [
        'INCLUDE columns are not part of the sort key, so they can be checked per entry but cannot narrow the scan',
        'numeric columns can never be used in an Index Cond',
        'The planner needs fresh statistics before it uses INCLUDE columns',
        'Filter means the value was read from the heap instead of the index',
      ],
      answer: 0,
      explain: 'Included columns are stored only in leaf entries as payload, unsorted. PostgreSQL can test them without visiting the heap (Heap Fetches: 0), but it scans all of customer 42’s entries to do so.',
    },
    {
      q: 'PostgreSQL 16, index on `(customer_id, created_at)` and a primary key on `id`. Why is this not an index-only scan?',
      code: `EXPLAIN SELECT id, created_at FROM orders WHERE customer_id = 42;

Bitmap Heap Scan on orders
  Recheck Cond: (customer_id = 42)
  ->  Bitmap Index Scan on orders_cust_created
        Index Cond: (customer_id = 42)`,
      options: [
        'id is not stored in the (customer_id, created_at) index, so PostgreSQL must read it from the heap',
        'Primary key columns cannot appear in an index-only scan',
        'Bitmap scans are always chosen for 100 rows or more',
        'The visibility map is empty for every table that has a primary key',
      ],
      answer: 0,
      explain: 'A PostgreSQL index entry holds only its own columns plus a heap tuple id (ctid), not the primary key. MySQL InnoDB differs: every secondary index entry carries the primary key, so the same query is covered there.',
    },
    {
      q: 'MySQL 8 InnoDB, table `orders` with primary key `id` and a secondary index on `(customer_id)` only. Is `SELECT id FROM orders WHERE customer_id = 42` covered by the index?',
      options: [
        'Yes: InnoDB secondary index entries store the primary key, so EXPLAIN shows "Using index"',
        'No: every InnoDB secondary index lookup must also read the clustered index',
        'Only if the index is declared with INCLUDE (id)',
        'Only if id is a UUID',
      ],
      answer: 0,
      explain: 'In InnoDB the primary key is the row locator in every secondary index, so `id` is always available from the index. InnoDB has no INCLUDE clause; you add extra columns to the key instead.',
    },
    {
      q: 'The hottest query is below. Which single index serves it best on PostgreSQL 16?',
      code: `SELECT id, total FROM orders
WHERE status = 'refunded'
  AND created_at >= now() - interval '7 days'
ORDER BY created_at DESC
LIMIT 50;`,
      options: [
        '(status, created_at)',
        '(created_at, status)',
        '(created_at) and a separate index on (status)',
        '(status) INCLUDE (created_at)',
      ],
      answer: 0,
      explain: 'Equality column first, then the range/sort column: the scan seeks to refunded orders of the last week and returns them already in created_at order, so LIMIT stops after 50. With created_at first, every status in the window is read and filtered; with created_at only in INCLUDE, it can neither narrow nor sort.',
    },
    {
      q: 'Index on `(customer_id, created_at)` (both ascending). What does the plan for this query need?',
      code: `SELECT customer_id, created_at FROM orders
ORDER BY customer_id, created_at DESC
LIMIT 10;`,
      options: [
        'An Incremental Sort on top of the index scan, because created_at DESC within each customer does not match the index order',
        'Nothing extra: an Index Only Scan Backward returns exactly this order',
        'A full Sort of the whole table; the index cannot help at all',
        'A Hash Aggregate to group rows by customer_id first',
      ],
      answer: 0,
      explain: 'The index gives customer_id ascending, so the planner uses it as the presorted key and sorts created_at within each group (`Incremental Sort`, Presorted Key: customer_id). A backward scan gives both columns descending, which is a different order. An index on `(customer_id, created_at DESC)` would need no sort.',
    },
    {
      q: 'A table has indexes on `(customer_id, created_at)` and on `(customer_id)`. What is true about the second index?',
      options: [
        'It is usually redundant: the composite index already serves customer_id lookups, and dropping it saves write cost',
        'It is required, because the composite index cannot be used without a created_at condition',
        'It makes the composite index faster by sharing pages with it',
        'PostgreSQL merges the two automatically into one index',
      ],
      answer: 0,
      explain: 'customer_id is the leading column of the composite index, so `WHERE customer_id = ?` seeks into it. The single-column index is slightly smaller, but every insert and update still maintains both.',
    },
    {
      q: 'What does this plan show?',
      code: `CREATE INDEX orders_cust_inc ON orders (customer_id) INCLUDE (created_at);

EXPLAIN SELECT customer_id, created_at FROM orders
WHERE customer_id = 42 ORDER BY created_at LIMIT 10;

Limit
  ->  Sort
        Sort Key: created_at
        ->  Index Only Scan using orders_cust_inc on orders
              Index Cond: (customer_id = 42)`,
      options: [
        'INCLUDE columns are not sorted, so the index can cover the query but cannot provide the ORDER BY',
        'The planner ignored the index because of the LIMIT',
        'Sort appears because LIMIT always forces a sort',
        'The index is covering, so the Sort node does no work',
      ],
      answer: 0,
      explain: 'Within one customer_id, INCLUDE payload is stored in no particular order. Making created_at a key column, `(customer_id, created_at)`, removes the Sort and lets LIMIT stop after 10 entries.',
    },
    {
      q: 'Index on `(customer_id, created_at)`. Why does this plan need a Sort?',
      code: `EXPLAIN SELECT * FROM orders
WHERE customer_id IN (42, 43) ORDER BY created_at LIMIT 10;

Limit
  ->  Sort
        Sort Key: created_at
        ->  Bitmap Heap Scan on orders
              Recheck Cond: (customer_id = ANY ('{42,43}'::integer[]))
              ->  Bitmap Index Scan on orders_cust_created`,
      options: [
        'The index is sorted by created_at only within each customer; two customers give two sorted runs, not one',
        'IN lists cannot use an index on PostgreSQL',
        'SELECT * prevents the planner from using index order',
        'created_at needs its own separate index for any ORDER BY',
      ],
      answer: 0,
      explain: 'Customer 42’s rows come before customer 43’s in the index, so the combined result is not ordered by created_at. With `customer_id = 42` alone the plan is `Limit -> Index Scan` with no Sort.',
    },
    {
      q: 'You add `INCLUDE (total)` to make a dashboard query index-only. What is the cost on writes in PostgreSQL?',
      options: [
        'Updates that change total can no longer be HOT updates, so they must insert new entries into every index',
        'None: INCLUDE columns are stored outside the index',
        'Each insert locks the whole index until commit',
        'The table must be rewritten whenever total changes',
      ],
      answer: 0,
      explain: 'A HOT (heap-only tuple) update is possible only when no indexed column changes, and INCLUDE columns count. In a test, updating a non-indexed column gave 1,000 HOT updates out of 1,000; updating the included column gave none.',
    },
    {
      q: 'Rails 7.1, PostgreSQL, index on `(customer_id, created_at) INCLUDE (total)`. Which call can use an Index Only Scan?',
      code: `# A
Order.where(customer_id: 42).order(created_at: :desc).limit(20).to_a
# B
Order.where(customer_id: 42).order(created_at: :desc).limit(20).pluck(:created_at, :total)
# C
Order.where(customer_id: 42).count(:note)`,
      options: [
        'Only B',
        'A and B',
        'All three',
        'Only A, because it loads whole records',
      ],
      answer: 0,
      explain: 'A runs `SELECT orders.*`, which needs every column from the heap. C reads note, which is not in the index. B selects only columns the index holds.',
    },
  ],
  'db-explain-plans': [
    {
      q: 'How many rows did this scan return in total?',
      code: `Gather (actual time=0.17..13.4 rows=... loops=1)
  Workers Planned: 2
  Workers Launched: 2
  ->  Parallel Seq Scan on users (actual time=1.2..12.9 rows=333 loops=3)
        Filter: ((city = 7) AND (country = 0))
        Rows Removed by Filter: 333000`,
      options: [
        'About 1,000: actual rows is an average per loop, and the leader plus two workers make 3 loops',
        '333',
        '333,000',
        'About 111, because 333 is split across 3 workers',
      ],
      answer: 0,
      explain: 'Actual rows and time are per loop. Three processes (two workers plus the leader) each returned about 333 rows, and Gather reported rows=1000.',
    },
    {
      q: 'In this nested loop, how many times did the inner index scan run, and roughly how many rows did it return in total?',
      code: `Nested Loop (actual rows=341 loops=3)
  ->  Parallel Seq Scan on users u (actual rows=333 loops=3)
        Filter: ((city = 7) AND (country = 0))
  ->  Bitmap Heap Scan on orders o (actual rows=1 loops=1000)
        Recheck Cond: (u.id = customer_id)
        ->  Bitmap Index Scan on orders_cust_created (actual rows=1 loops=1000)
              Index Cond: (customer_id = u.id)`,
      options: [
        '1,000 times, about 1,000 rows: once per outer row',
        'Once, returning 1 row',
        '3 times, once per parallel worker',
        '1,000 times, but only 1 row in total',
      ],
      answer: 0,
      explain: 'The inner side of a nested loop runs once per outer row. `rows=1 loops=1000` means about one row each time, so about 1,000 in total (the nested loop’s 341 × 3 loops ≈ 1,023 agrees).',
    },
    {
      q: 'In this `users` table, `country` is fully determined by `city`. Why is the estimate 9 when the actual is 1,000, and what fixes it?',
      code: `EXPLAIN ANALYZE SELECT * FROM users WHERE city = 7 AND country = 0;

Gather (cost=1000.00..12656.90 rows=9 width=16) (actual rows=1000 loops=1)
  ->  Parallel Seq Scan on users (... rows=4 ...) (actual rows=333 loops=3)
        Filter: ((city = 7) AND (country = 0))`,
      options: [
        'The planner multiplies the two selectivities as if the columns were independent; CREATE STATISTICS (dependencies) ON city, country plus ANALYZE fixes it',
        'Statistics are stale; VACUUM FULL fixes it',
        'Parallel workers each estimate separately; disabling parallelism fixes it',
        'The table needs an index on (city, country) before the planner can estimate it',
      ],
      answer: 0,
      explain: 'city = 7 is 1/1000 of rows and country = 0 is 1/100; multiplied, that is 10 rows. They are correlated, so the real answer is 1,000. Extended statistics with `dependencies` raised the estimate to 996.',
    },
    {
      q: 'What happens to the disputed orders after running this in psql with autocommit on (the default)?',
      code: `EXPLAIN ANALYZE DELETE FROM orders WHERE status = 'disputed';

Delete on orders (actual rows=0 loops=1)
  ->  Bitmap Heap Scan on orders (actual rows=200 loops=1)
        Recheck Cond: (status = 'disputed'::text)`,
      options: [
        'They are deleted: EXPLAIN ANALYZE executes the statement and the 200 rows are gone',
        'Nothing: EXPLAIN never changes data',
        'They are deleted only if you add the COMMIT option',
        'Nothing: "Delete on orders (actual rows=0)" means no rows were removed',
      ],
      answer: 0,
      explain: 'ANALYZE really runs the statement. Wrap it in BEGIN ... ROLLBACK to measure a write safely. The Delete node returns no rows to the client, hence rows=0, while its child found the 200 it deleted.',
    },
    {
      q: 'With `work_mem = 64kB`, what does `lossy=10353` tell you?',
      code: `Bitmap Heap Scan on orders (actual rows=29864 loops=1)
  Recheck Cond: ((customer_id >= 100) AND (customer_id <= 400))
  Rows Removed by Index Recheck: 809901
  Heap Blocks: exact=917 lossy=10353
  ->  Bitmap Index Scan on orders_cust_created (actual rows=29868 loops=1)`,
      options: [
        'The bitmap outgrew work_mem and kept only page numbers for most pages, so every row on those pages had to be rechecked',
        'Those pages were corrupt and skipped',
        'The index lost entries and had to be rebuilt during the query',
        'Lossy blocks were read from the OS cache instead of shared buffers',
      ],
      answer: 0,
      explain: 'An exact bitmap remembers each matching tuple; a lossy one remembers only "something on this page matches". Recheck Cond then tests all rows on lossy pages: 809,901 discarded here. More work_mem keeps the bitmap exact.',
    },
    {
      q: '`customer_id` is an `int` column with a B+ tree index. Why is the index not used?',
      code: `EXPLAIN SELECT * FROM orders WHERE customer_id = 42.0;

Gather
  ->  Parallel Seq Scan on orders
        Filter: ((customer_id)::numeric = 42.0)`,
      options: [
        'The literal is numeric, so PostgreSQL casts the column to numeric; the expression no longer matches the int index',
        '42.0 is not a valid customer id, so the planner skips the index',
        'Parallel plans never use indexes',
        'Statistics for customer_id are missing',
      ],
      answer: 0,
      explain: 'The Filter shows `(customer_id)::numeric`: the cast is applied to the column, as with any function on the column. Pass `42` (or a parameter of type int) and the index is used.',
    },
    {
      q: 'The database collation is `en_US.UTF-8` and there is a plain B+ tree index on `note`. Which index makes this prefix search use an Index Scan?',
      code: `EXPLAIN SELECT * FROM orders WHERE note LIKE 'abc%';

Gather
  ->  Parallel Seq Scan on orders
        Filter: (note ~~ 'abc%'::text)`,
      options: [
        'CREATE INDEX ON orders (note text_pattern_ops)',
        'CREATE INDEX ON orders (lower(note))',
        'CREATE INDEX ON orders USING hash (note)',
        'None needed: run ANALYZE and the plain index will be used',
      ],
      answer: 0,
      explain: 'Under a non-C collation the plain index’s order is not byte order, so PostgreSQL can’t turn LIKE into a range. With text_pattern_ops the plan became `Index Cond: ((note ~>=~ \'abc\') AND (note ~<~ \'abd\'))`. Hash indexes support only equality.',
    },
    {
      q: 'One million orders, `customer_id` uniform from 1 to 10,000, index on `(customer_id, created_at)`. Why the Seq Scan?',
      code: `EXPLAIN SELECT * FROM orders WHERE customer_id > 5000;

Seq Scan on orders  (cost=0.00..24849.00 rows=498291 width=66)
  Filter: (customer_id > 5000)

EXPLAIN SELECT * FROM orders WHERE customer_id > 9900;
Bitmap Heap Scan on orders  (cost=263.09..12961.27 rows=11182 width=66)`,
      options: [
        'Half the table matches, so reading every page sequentially is estimated cheaper than visiting matching pages through the index',
        'Range conditions can never use a B+ tree index',
        'The index is invalid for values above 5000',
        'Seq Scan is chosen whenever the query uses SELECT *',
      ],
      answer: 0,
      explain: 'At 50% nearly every page holds a match, so the index adds work without saving reads. At 1% (> 9900) the bitmap scan wins. Forcing the index (`enable_seqscan = off`) gave a higher estimated cost of 30,124.',
    },
    {
      q: 'What does this plan do?',
      code: `EXPLAIN ANALYZE SELECT * FROM orders
WHERE status = 'refunded' ORDER BY created_at DESC LIMIT 20;

Limit (actual rows=20 loops=1)
  ->  Index Scan Backward using orders_created on orders (actual rows=20 loops=1)
        Filter: (status = 'refunded'::text)
        Rows Removed by Filter: 174`,
      options: [
        'Walks the created_at index from newest to oldest, discards non-refunded rows, and stops as soon as it has 20',
        'Finds all refunded orders with an index, then sorts them by created_at',
        'Reads the whole table backward and sorts the result',
        'Uses an index on status, then a backward scan to sort',
      ],
      answer: 0,
      explain: 'No Sort node: the index supplies the order and LIMIT stops early. It is fast because refunded orders are common; if they were rare or only old, the same plan would walk most of the index. An index on (status, created_at) removes that risk.',
    },
    {
      q: 'In `Buffers: shared hit=58 read=3`, what is the difference between hit and read?',
      options: [
        'hit: pages found in PostgreSQL’s shared buffers; read: pages requested from the OS, which may still come from the OS page cache',
        'hit: pages read from the index; read: pages read from the table',
        'hit: pages that matched the WHERE clause; read: pages that did not',
        'hit: cached query results; read: rows returned to the client',
      ],
      answer: 0,
      explain: 'Both count 8 KB pages the node touched. A `read` is a miss in shared_buffers, not necessarily a disk read. The total is the work done, independent of how warm the cache is.',
    },
    {
      q: '`invoices` has autovacuum disabled. It was analyzed when it had 10 rows, then 500,000 rows were bulk-inserted. What explains this plan, and what fixes it?',
      code: `EXPLAIN ANALYZE SELECT * FROM invoices WHERE state = 'void';

Gather (cost=1000.00..6789.27 rows=1 width=17) (actual rows=5000 loops=1)
  ->  Parallel Seq Scan on invoices (... rows=1 ...) (actual rows=1667 loops=3)
        Filter: (state = 'void'::text)
        Rows Removed by Filter: 165000`,
      options: [
        'The statistics still describe the 10-row table, where no row was void; running ANALYZE updates them (it then estimated 4,983)',
        'Parallel scans always estimate one row',
        'The planner cannot estimate text columns',
        'The table needs VACUUM FULL to rebuild its statistics',
      ],
      answer: 0,
      explain: 'Estimates come from pg_stats, which ANALYZE (or autovacuum’s auto-analyze) fills. A bulk load without ANALYZE leaves the planner guessing. Estimates this wrong push join choices toward nested loops.',
    },
    {
      q: 'What does this plan do with the two indexes?',
      code: `EXPLAIN ANALYZE SELECT * FROM orders
WHERE customer_id = 42 OR status = 'disputed';

Bitmap Heap Scan on orders (actual rows=303 loops=1)
  Recheck Cond: ((customer_id = 42) OR (status = 'disputed'::text))
  Heap Blocks: exact=106
  ->  BitmapOr (actual rows=0 loops=1)
        ->  Bitmap Index Scan on orders_cust_created (actual rows=103 loops=1)
        ->  Bitmap Index Scan on orders_status (actual rows=200 loops=1)`,
      options: [
        'Builds a bitmap of matching tuples from each index, ORs them, then reads each needed heap page once in physical order',
        'Runs two separate queries and concatenates the results, possibly with duplicates',
        'Uses only the first index, then filters status in memory',
        'Scans the table twice, once per condition',
      ],
      answer: 0,
      explain: 'Bitmap scans can combine several indexes with BitmapOr / BitmapAnd. BitmapOr reports rows=0 because bitmaps don’t count rows. The heap scan visits 106 pages for 303 rows, each page once.',
    },
    {
      q: 'What does "never executed" mean here?',
      code: `Nested Loop (actual rows=0 loops=1)
  ->  Index Scan using users_pkey on users u (actual rows=0 loops=1)
        Index Cond: (id = 42)
        Filter: (city = '-1'::integer)
        Rows Removed by Filter: 1
  ->  Bitmap Heap Scan on orders o (never executed)
        Recheck Cond: (customer_id = 42)`,
      options: [
        'The outer side returned no rows, so the inner side was never needed',
        'The inner scan failed and the error was swallowed',
        'The planner removed the node but still prints it',
        'The node ran in a parallel worker that did not report back',
      ],
      answer: 0,
      explain: 'The nested loop runs its inner side once per outer row. The outer scan found user 42 but the filter removed it, so there were zero outer rows and zero inner executions.',
    },
    {
      q: 'When does the PostgreSQL planner tend to choose a Bitmap Heap Scan over a plain Index Scan?',
      options: [
        'When more rows match than suit one-by-one random heap fetches but too few to justify reading the whole table',
        'Only when the query uses OR',
        'When the index is a hash index',
        'When the result must be returned in index order',
      ],
      answer: 0,
      explain: 'The bitmap collects all matching tuple ids first and then reads heap pages in physical order, each once. It loses index order, so ORDER BY ... LIMIT queries usually prefer a plain Index Scan.',
    },
    {
      q: 'A teammate adds `SET enable_seqscan = off` to the application’s connection setup "so PostgreSQL always uses our indexes". What is the right response?',
      options: [
        'Remove it: it is a diagnostic switch that only makes sequential scans look very expensive, and it will make large or low-selectivity queries slower',
        'Keep it: indexes are always faster than sequential scans',
        'Keep it but also set enable_indexscan = on so it takes effect',
        'It has no effect outside psql, so it does not matter',
      ],
      answer: 0,
      explain: 'The enable_* settings add a huge cost penalty rather than forbid a plan, and they apply to every query on that connection. Use them in your own session to compare plans; fix the real cause (statistics, index, predicate) instead.',
    },
  ],
  'db-lsm-trees': [
    {
      q: 'A leveled LSM tree is in this state (newest on top). What does `get(c)` return?',
      code: `memtable:      b=3
L0 sstable 2:  c=<tombstone>  e=1
L0 sstable 1:  a=1  c=2
L1:            a=0  b=0  c=1  d=1`,
      options: [
        'Not found: the newest version of c is a tombstone',
        'c=2, the newest real value',
        'c=1, from the bottom level',
        'An error: the key exists in several levels',
      ],
      answer: 0,
      explain: 'Reads go newest to oldest and stop at the first version of the key. The tombstone in L0 sstable 2 hides the older c=2 and c=1 until compaction removes them.',
    },
    {
      q: 'Same tree. How many places must `get(b)` look in, and what does it return?',
      code: `memtable:      b=3
L0 sstable 2:  c=<tombstone>  e=1
L0 sstable 1:  a=1  c=2
L1:            a=0  b=0  c=1  d=1`,
      options: [
        'Only the memtable; it returns b=3',
        'All four places, returning b=0 from the oldest level',
        'All four places, then it picks the highest value, b=3',
        'L1 only, because L1 is the authoritative copy',
      ],
      answer: 0,
      explain: 'The memtable holds the newest data, so a hit there ends the search. Reads for keys found only in old levels are the expensive ones.',
    },
    {
      q: 'RocksDB, leveled compaction. Why may `get(k)` have to check every L0 file but at most one file in each of L1, L2 and below?',
      code: `L0: [a..z] [c..x] [b..y]       (flushed memtables)
L1: [a..f] [g..m] [n..z]
L2: [a..b] [c..d] ... [y..z]`,
      options: [
        'L0 files are flushed memtables whose key ranges overlap; compaction keeps files within L1 and below non-overlapping',
        'L0 files have no bloom filters',
        'L1 and below are kept entirely in memory',
        'L0 is checked last, so it is rarely reached',
      ],
      answer: 0,
      explain: 'Each memtable flush covers whatever keys were written, so L0 files overlap and all are candidates. Below L0 each level is partitioned by key range, so only one file per level can contain k.',
    },
    {
      q: 'A bloom filter for an SSTable is checked for key k. Which statement is right?',
      code: `bloom.mightContain("order:42")  // false
bloom.mightContain("order:77")  // true`,
      options: [
        'order:42 is definitely not in the file; order:77 may or may not be, so the file must be checked',
        'order:42 may be in the file; order:77 is definitely in the file',
        'Both answers are guaranteed correct',
        'Both answers are hints only; the file must be read either way',
      ],
      answer: 0,
      explain: 'A bloom filter has no false negatives: if any of the key’s bits is 0, it was never added. All bits being 1 can happen by chance (about 1% at 10 bits per key), so "true" means "maybe".',
    },
    {
      q: 'Why don’t per-SSTable bloom filters speed up `SELECT ... WHERE ts BETWEEN t1 AND t2` style range scans?',
      options: [
        'A bloom filter only answers "might this exact key be here?"; a range scan must merge entries from every level that overlaps the range',
        'Bloom filters are disabled during compaction',
        'Range scans read only the memtable',
        'Range scans use the WAL instead of SSTables',
      ],
      answer: 0,
      explain: 'Hashing destroys ordering, so a filter cannot answer "any key between t1 and t2?". RocksDB offers prefix bloom filters for a fixed key prefix, which helps scans within one prefix.',
    },
    {
      q: 'Cassandra. Why is TimeWindowCompactionStrategy a good fit for this table?',
      code: `CREATE TABLE sensor_readings (
  sensor_id uuid, ts timestamp, value double,
  PRIMARY KEY (sensor_id, ts)
) WITH default_time_to_live = 604800
  AND compaction = {'class': 'TimeWindowCompactionStrategy',
                    'compaction_window_unit': 'DAYS',
                    'compaction_window_size': 1};`,
      options: [
        'Rows are written once and expire by TTL; grouping SSTables by write day lets whole files be dropped when all their data has expired',
        'It keeps every reading in the memtable for seven days',
        'It turns the table into a B+ tree for faster range scans',
        'It disables tombstones for the table',
      ],
      answer: 0,
      explain: 'Time-series data that is never updated and expires together fits time windows: each day’s SSTable is compacted once and then removed whole after the TTL, instead of rewriting old data repeatedly.',
    },
    {
      q: 'In a leveled LSM tree, when can compaction safely drop a tombstone for key k?',
      options: [
        'When it is being compacted into the bottom level, so no older version of k can exist below it',
        'As soon as it is flushed from the memtable',
        'After the first read that sees it',
        'Never; tombstones are kept forever',
      ],
      answer: 0,
      explain: 'If a tombstone is dropped while an older value still sits in a lower level, that value becomes visible again. Distributed stores like Cassandra add a time rule too (gc_grace_seconds).',
    },
    {
      q: 'Cassandra keeps tombstones for at least `gc_grace_seconds` (default 10 days). What goes wrong if a replica is down longer than that and then rejoins without repair?',
      options: [
        'Deleted data can reappear: the other replicas have purged the tombstone, and the returning replica still holds the old value',
        'The returning replica deletes all data it missed',
        'Nothing, because tombstones are replicated through the commit log forever',
        'Writes to the table are blocked until compaction finishes',
      ],
      answer: 0,
      explain: 'The tombstone is what tells repair "this was deleted". Once it is gone everywhere else, the stale replica’s value looks like the newest data and spreads back ("zombie" rows). Run repair within gc_grace_seconds.',
    },
    {
      q: 'Compared with leveled compaction, what is the main downside of size-tiered compaction?',
      options: [
        'Higher read and space amplification: more overlapping SSTables per key, and big merges need free space for old and new copies',
        'Higher write amplification: every byte is rewritten about 10 times per level',
        'It cannot handle deletes',
        'It requires all data to fit in memory',
      ],
      answer: 0,
      explain: 'Size-tiered merges similar-sized files, so each byte is rewritten few times (low write amplification), but a key can be in many files and temporary space can approach 2x. Leveled is the opposite trade.',
    },
    {
      q: 'A RocksDB service ingests faster than its background compaction can keep up for an hour. What happens?',
      options: [
        'L0 files pile up and RocksDB slows down and eventually stops writes (a write stall) until compaction catches up',
        'The memtable grows without limit until the process runs out of memory',
        'Writes switch to in-place updates in L1',
        'Reads stop but writes continue at full speed',
      ],
      answer: 0,
      explain: 'Too many L0 files make reads expensive, so RocksDB throttles and then stalls writes at configured L0 file counts. Sustained write throughput is limited by compaction, not by how fast the memtable accepts writes.',
    },
    {
      q: 'A team moves a job-queue table (insert a row, process it, delete it seconds later) from PostgreSQL to Cassandra. What problem should you expect?',
      options: [
        'Each delete writes a tombstone; reads that scan for pending jobs wade through many tombstones until compaction removes them',
        'Inserts become slow because Cassandra updates pages in place',
        'Deleted rows disappear immediately, so there is no problem',
        'Cassandra rejects deletes on tables without a secondary index',
      ],
      answer: 0,
      explain: 'On an LSM store a delete is a write. A queue pattern leaves the "next job" range full of tombstones; Cassandra warns, and eventually fails queries, past its tombstone thresholds.',
    },
    {
      q: 'Why does a B+ tree engine like PostgreSQL or InnoDB have significant write amplification for small random updates?',
      options: [
        'Changing a 100-byte row dirties a whole 8 or 16 KB page that must eventually be written back, often a full-page image in the WAL too',
        'B+ trees rewrite the whole tree on every insert',
        'B+ trees append every write to a memtable that is later compacted',
        'B+ trees have no write amplification; only LSM trees do',
      ],
      answer: 0,
      explain: 'In-place engines write whole pages for small changes, at random locations. LSM trees batch writes into large sequential files but rewrite the data again during compaction, so both have write amplification, from different causes.',
    },
    {
      q: 'Which workload is the strongest case for an LSM-based store over a B+ tree database?',
      options: [
        'Billions of append-only events per day, read mostly by key and recent time range',
        'An accounting ledger with frequent multi-row transactions and ad-hoc reporting joins',
        'A small product catalog read thousands of times per second and rarely changed',
        'A table of balances where each row is read and updated in place many times per second',
      ],
      answer: 0,
      explain: 'LSM trees turn heavy write volume into sequential I/O and compress well. Read-heavy, join-heavy or hot-row update workloads favour a B+ tree engine with stable read paths.',
    },
    {
      q: 'Key `user:7` is written three times. What is on disk right after the third memtable flush, before any compaction?',
      code: `put("user:7", "v1")   // flush
put("user:7", "v2")   // flush
put("user:7", "v3")   // flush`,
      options: [
        'Three SSTables, each holding one version of user:7; reads see v3 because it is newest',
        'One SSTable holding v3; each flush overwrote the previous value in place',
        'One SSTable holding v1, v2 and v3 in a linked list',
        'Nothing; the memtable keeps keys until compaction',
      ],
      answer: 0,
      explain: 'SSTables are immutable, so each flush creates a new file. The old versions waste space and slow reads until compaction merges the files and keeps only v3.',
    },
    {
      q: 'In leveled compaction with a size ratio of 10 between levels, about what share of the data sits in the last level, and what does that mean for space amplification?',
      options: [
        'About 90%, so obsolete versions in upper levels add only about 10% extra space',
        'About 50%, so space amplification is about 2x',
        'About 10%, because most data stays in L0',
        'It depends only on the memtable size, not on the ratio',
      ],
      answer: 0,
      explain: 'Each level is 10x the one above, so the last level is about 10/11 of the total. Even if every upper-level entry were a stale duplicate, space would be about 1.1x the live data.',
    },
  ],
}
