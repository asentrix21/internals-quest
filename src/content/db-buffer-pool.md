## The idea

The "How a database stores rows" level said the database reads **pages**, not rows, and keeps them in the **buffer pool**. This level is how that cache is run: which pages stay, and when a change reaches the disk.

Every read and write in PostgreSQL goes through `shared_buffers`, a fixed array of 8 KB slots in shared memory (default **128 MB**). InnoDB has the same thing, the **InnoDB buffer pool** (`innodb_buffer_pool_size`, also 128 MB by default, 16 KB pages). A query asks the buffer manager for page N of a table and gets a **hit** (already in memory) or a **read** (loaded into a slot first).

When you `UPDATE` a row, only the page in memory changes. That page is now **dirty**: newer than its copy on disk. Commit does not write it; commit only flushes the WAL record (the "Write-ahead log" level). The page is written later, by someone else.

## How it works inside

```text
   backend: "give me orders page 812"
        │
        ▼
  [buffer mapping hash] ── found ──▶ pin slot, usage_count++ ──▶ HIT
        │ not found
        ▼
  clock-sweep: walk the slots, decrement usage_count,
  stop at an unpinned slot with usage_count = 0 (the victim)
        │  victim dirty? ──▶ write it out first (its WAL must be flushed before)
        ▼
  read page 812 from the file (OS page cache or disk) ──▶ READ
```

**Eviction.** PostgreSQL uses **clock-sweep**: each slot has a `usage_count` (0 to 5) that goes up on every access and down each time the sweep passes it. Pages used often survive several sweeps. InnoDB uses an **LRU list with a midpoint**: new pages enter the "old" part (about the last 3/8) and are promoted to the "young" part only if touched again after `innodb_old_blocks_time` (1 s). Both stop one big scan from pushing out the hot pages.

PostgreSQL adds **ring buffers**: a sequential scan of a table larger than a quarter of `shared_buffers` reuses a private 256 KB ring instead of filling the cache; `VACUUM` and bulk writes (`COPY`, `CREATE TABLE AS`) get their own rings. A full scan of a 69 MB table (128 MB `shared_buffers`, three parallel processes) left just 96 of its pages cached: 32 per process.

**Who writes dirty pages:**

- The **checkpointer**. Every `checkpoint_timeout` (5 min), or sooner when WAL reaches `max_wal_size` (1 GB), it writes every dirty page, spread over `checkpoint_completion_target` (0.9) of the interval, then records that WAL before that point is no longer needed for recovery.
- The **background writer**, ahead of the clock-sweep, so backends find clean victims.
- **Backends themselves**, when their victim is dirty: the slow path.

After a checkpoint, the first change to a page logs the **whole page** in WAL (`full_page_writes`), so a page torn by a crash mid-write can be rebuilt. InnoDB uses a **doublewrite buffer** instead: pages go to a separate area first, then to their real place.

**Double buffering.** PostgreSQL reads files through the operating system, so a page can sit in `shared_buffers` *and* in the OS page cache. Hence the usual advice of about 25% of RAM for `shared_buffers`, leaving the rest to the OS cache. A `read` in `EXPLAIN` may be a fast copy from the OS cache, not a disk seek. InnoDB usually runs with `innodb_flush_method = O_DIRECT` on Linux, bypassing the OS cache, so it is given most of the RAM (often 50–75% on a dedicated server).

## Code you will write

You will mostly read these numbers, not tune them.

```sql
-- Hits vs reads for one query
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM orders WHERE id = 42;
--   Buffers: shared hit=4 read=5      cold, after a restart
--   Buffers: shared hit=6             run again: all in memory

-- Cache hit ratio for the database (watch the trend, not one value)
SELECT blks_hit, blks_read,
       round(100.0 * blks_hit / nullif(blks_hit + blks_read, 0), 1) AS hit_pct
FROM pg_stat_database WHERE datname = current_database();

-- What is in the cache right now (needs CREATE EXTENSION pg_buffercache)
SELECT count(*) FILTER (WHERE isdirty) AS dirty, count(*) AS cached
FROM pg_buffercache WHERE relfilenode = pg_relation_filenode('orders');

-- Checkpoint and writer activity (PostgreSQL 16; moved to pg_stat_checkpointer in 17)
SELECT checkpoints_timed, checkpoints_req, buffers_checkpoint, buffers_clean, buffers_backend
FROM pg_stat_bgwriter;
```

Many `checkpoints_req` versus `checkpoints_timed` means WAL fills `max_wal_size` before the timer: checkpoints are too frequent, each starting a new round of full-page images.

## Coming from Rails

| Rails | What the buffer pool sees |
|---|---|
| `Order.find(42)` | A few index pages and one heap page; after the first call, all hits |
| `Order.find_each` | Primary-key range scans in batches of 1,000; reads every page of the table, mostly once |
| `update_all` in a data migration | Millions of dirty pages and a WAL burst; forces requested checkpoints |
| `in_batches` + `update_all` with a pause | Same writes, spread out so the checkpointer and replicas keep up |
| Reporting query on the primary | Can evict the hot pages your web requests need |
| `connects_to` with a reading role | Each replica has its **own** buffer pool, warmed by its own traffic |

Where it breaks: ActiveRecord's query cache holds result sets for one request. It is not the buffer pool; clearing it does not make the next query go to disk.

## Gotchas

- **Reads can dirty pages.** The first scan after a bulk load sets hint bits (commit status cached on each row), so a `SELECT` shows `dirtied=` and causes writes.
- **Restart means a cold cache.** p99 latency jumps until the working set is back. Use `pg_prewarm` (its autoprewarm worker reloads the previous contents if the module is in `shared_preload_libraries`). InnoDB saves the page ids of the hottest 25% of its buffer pool at shutdown and reloads them at startup by default.
- **`effective_cache_size` allocates nothing.** It only tells the planner how much caching to assume.
- **Checkpoint spikes.** If writes stall every few minutes, check `checkpoints_req` and consider raising `max_wal_size`.

## Interview questions

- **Why doesn't commit write the data page?** Durability comes from the WAL, which is written sequentially and fsynced at commit. Data pages are written later in bulk, which turns many random writes into fewer, batched ones.
- **How does PostgreSQL stop one big scan from flushing the cache?** Sequential scans of tables larger than a quarter of `shared_buffers` use a small ring buffer; clock-sweep with usage counts also favours frequently used pages.
- **Why is `shared_buffers` only ~25% of RAM?** PostgreSQL also relies on the OS page cache, so pages can be cached twice; leaving RAM to the OS works better than one huge pool.
- **What happens at a checkpoint?** All pages dirty at its start are written and fsynced, then the redo starting point moves forward, so recovery replays less WAL and old WAL can be recycled.

## Try it

Start PostgreSQL, create a 200,000-row `orders` table and `CREATE EXTENSION pg_buffercache`. Restart the server and run `EXPLAIN (ANALYZE, BUFFERS)` for a primary-key lookup twice: note `read` turning into `hit`. Then run `UPDATE orders SET status = 'shipped' WHERE id <= 1000`, count dirty buffers for `orders` in `pg_buffercache`, run `CHECKPOINT`, and count again (it should be 0).
