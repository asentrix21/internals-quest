## The idea

A B+ tree updates data **in place**: to change one row it finds the leaf page and rewrites it. That means random writes, and a whole 8 or 16 KB page written to change 100 bytes. A **log-structured merge tree** (LSM tree) never updates in place. It buffers writes in memory, dumps them to disk as sorted, immutable files, and merges those files in the background.

Writes become sequential and cheap; reads (a key may live in several files) and background **compaction** pay the price. LSM trees power RocksDB (and through it MyRocks, TiKV, and CockroachDB's Pebble, which follows the same design), LevelDB, Cassandra, ScyllaDB and HBase. PostgreSQL and InnoDB are B+ tree engines.

## How it works inside

**Write path.**

```text
put(k, v)
  1. append to the write-ahead log (commit log)     sequential, for crash recovery
  2. insert into the memtable                       sorted in memory (a skip list in RocksDB)
  3. memtable full (RocksDB default 64 MB)?
       freeze it, start a new one, flush the frozen one to an SSTable file in L0
```

An **SSTable** (sorted string table) is a file of key-value pairs in key order, split into blocks, with a block index and a **bloom filter** at the end. It is never modified after it is written. A delete writes a **tombstone**, a marker that says "this key is gone"; an update just writes a newer version.

**Read path.** Search newest to oldest and stop at the first hit:

```text
get(k):  memtable -> frozen memtables -> L0 files (newest first; they overlap)
         -> L1 -> L2 -> ... (in leveled compaction, one file per level covers k)
         for each SSTable: bloom filter says "maybe"? -> read index block -> read data block
```

If the first version found is a tombstone, the key doesn't exist, even if older files still hold a value.

A **bloom filter** is a bit array plus k hash functions: insert sets k bits; on lookup, any 0 bit means the key is **definitely not** in the file, all 1s mean it **might** be. With 10 bits per key, the false-positive rate is about 1%. They only answer point lookups; a range scan must look at every level.

**Compaction** merges SSTables: it reads several sorted files, merge-sorts them, keeps the newest version of each key, drops overwritten versions, and writes new files. Two main strategies:

```text
Size-tiered (STCS)                        Leveled (LCS, RocksDB default)
 [s][s][s][s] -> [  M  ]                   L0: [a-z][b-y]           (overlapping)
 [M][M][M][M] -> [     L     ]             L1: [a-f][g-m][n-z]      10x bigger each level,
 merge similar-sized files                 L2: [a-b][c-d] ... [y-z] no overlap within a level
```

| | Size-tiered | Leveled |
|---|---|---|
| Write amplification (bytes written per byte ingested) | Low: each byte is rewritten a few times | High: roughly the fanout (about 10) per level |
| Read amplification (places a read may look) | High: many overlapping files | Low: one file per level |
| Space amplification | Up to about 2x; a big merge needs free space for old and new copies | About 1.1x: ~90% of data sits in the last level |
| Fits | Write-heavy, rarely read (logs, events) | Read-heavy, updates and deletes |

This is the **RUM trade-off**: read, update and space overhead can't all be minimal at once.

**Tombstones** can only be discarded when compaction reaches the oldest data that might hold the key (the bottom level, in leveled). In Cassandra a tombstone also must outlive `gc_grace_seconds` (default 10 days) so that replicas which missed the delete don't bring the value back.

## Code you will write

You choose and tune an LSM store rather than write one. In Cassandra (CQL looks like SQL):

```sql
CREATE TABLE events (
  user_id uuid, ts timestamp, payload text,
  PRIMARY KEY (user_id, ts)
) WITH compaction = {'class': 'TimeWindowCompactionStrategy',
                     'compaction_window_unit': 'DAYS', 'compaction_window_size': 1};

-- read-heavy table with updates: trade write amplification for fewer SSTables per read
ALTER TABLE user_profiles
  WITH compaction = {'class': 'LeveledCompactionStrategy'};
```

Time-window compaction groups SSTables by write time, so whole files expire together with a TTL. In MySQL, MyRocks (`ENGINE=ROCKSDB`) puts the same LSM engine behind ordinary SQL.

## Coming from Rails

Rails apps usually sit on B+ tree engines. You meet LSM storage when a service writes too fast for one relational primary:

| Rails habit | On an LSM store |
|---|---|
| `update_column` / `update_all` rewriting a row | Writes a new version; the old one lives until compaction. |
| `destroy_all` for cleanup | Millions of tombstones that slow every read across that range until compacted. Prefer TTLs or dropping whole partitions. |
| `add_index` for any lookup | Cassandra secondary indexes are limited; you design one table per query pattern instead. |

Where it breaks: patterns that are free on a B+ tree (a queue table you insert into and delete from, frequent updates of one hot row) produce tombstone build-up or heavy compaction on an LSM store.

## Gotchas

- **Write stalls.** If compaction can't keep up, L0 fills with files and RocksDB slows or stops writes. Sustained throughput is limited by compaction, not by the memtable.
- **Tombstone-heavy reads.** A scan over deleted data reads every tombstone; Cassandra warns, and eventually fails the query, past configured thresholds.
- **Size-tiered needs headroom.** A big merge needs free space for the old files and the new one until it finishes.

## Interview questions

- **Why are LSM writes fast?** A write is a sequential log append plus an in-memory insert. Disk writes happen later in large sequential batches (flushes and compactions), never as random in-place page updates.
- **What does a bloom filter guarantee?** No false negatives: "not present" is always right. "Maybe present" can be wrong, at a rate set by bits per key (about 1% at 10 bits).
- **Leveled vs size-tiered compaction?** Leveled keeps each level non-overlapping and 10x larger than the last: low read and space amplification, high write amplification. Size-tiered merges similar-sized files: low write amplification, more files per read, and up to about 2x space.
- **How is a delete handled?** A tombstone is written. Reads that find it first report the key as missing, and compaction removes the tombstone once no older copy can exist below it.
- **When pick an LSM store over a B+ tree?** Very write-heavy workloads (events, metrics, time series). Prefer a B+ tree for read-heavy or update-in-place workloads.

## Try it

On paper, model a small leveled tree: the memtable holds 4 entries and L1 is the bottom level. Write `a=1, b=1, c=1, d=1` (flush to L0), then `b=2, delete c, e=1, f=1` (flush to L0), and compact both L0 files into L1. Write out the L1 file. Then answer `get(c)` before and after the compaction, and count how many SSTables each read touched.
