import type { Level } from '../../types.ts'

export const levels: Level[] = [
  {
    id: 'db-schema-normalization',
    track: 'db',
    module: 'db-app',
    title: 'Schema design & normalization',
    blurb: '1NF to 3NF in practice, when to denormalize, natural vs surrogate keys, UUID vs bigint, constraints',
    lesson: [
      'Normalize so each fact lives in **one place**: 1NF one value per column, 2NF no partial-key dependencies, 3NF no column depending on another non-key column.',
      '- Denormalize on purpose for a measured read path (counters, read models) and give every copy an owner that keeps it in sync.',
      '- Surrogate `bigint` identity as the primary key, plus a `UNIQUE` constraint on the natural key. UUIDv4 keys are twice as wide and insert randomly across the B-tree.',
      '- Constraints (`NOT NULL`, `CHECK`, `UNIQUE`, `FOREIGN KEY`) are the last line of defence: only the database sees every writer and every concurrent transaction.',
      '- PostgreSQL does **not** index foreign key columns for you (InnoDB does), and `UNIQUE` allows many NULLs unless you say `NULLS NOT DISTINCT`.',
    ],
    quizSize: 5,
  },
  {
    id: 'db-zero-downtime-migrations',
    track: 'db',
    module: 'db-app',
    title: 'Zero-downtime migrations',
    blurb: 'Expand/contract, lock queues, lock_timeout, CONCURRENTLY, NOT VALID constraints and batched backfills',
    lesson: [
      'Old and new app versions share one database during a deploy: **expand**, migrate and backfill, switch reads, then **contract**.',
      '- Most `ALTER TABLE`s take ACCESS EXCLUSIVE briefly; the real danger is queueing behind a long transaction while every query queues behind you. Always `SET lock_timeout`.',
      '- PG 11+: `ADD COLUMN ... DEFAULT <constant>` is catalog-only. Volatile defaults and most type changes **rewrite** the table.',
      '- `CREATE INDEX CONCURRENTLY` (no transaction, may leave an INVALID index) and `CHECK ... NOT VALID` then `VALIDATE CONSTRAINT` avoid long locks.',
      '- Backfill in small batches, each its own transaction. Renames and drops are multi-deploy: dual-write, switch, then remove the old column after the code stops using it.',
    ],
    quizSize: 5,
  },
  {
    id: 'db-nosql-families',
    track: 'db',
    module: 'db-app',
    title: 'NoSQL families & access patterns',
    blurb: 'Key-value, document, wide-column and graph stores; DynamoDB keys, hot partitions, when SQL still wins',
    lesson: [
      'Four families: **key-value** (Redis), **document** (MongoDB, `jsonb`), **wide-column** (Cassandra, DynamoDB), **graph** (Neo4j).',
      '- Relational: model the data, query anything later. NoSQL: **list the access patterns first**, then pick keys so each is one lookup or range read.',
      '- Partition key is hashed to choose a partition; sort key orders items inside it. A Query needs the partition key; anything else is a Scan.',
      '- Low-cardinality partition keys create **hot partitions**. GSIs are async copies with eventually consistent reads; LSIs must exist at table creation.',
      '- Relational is still right for many relationships, ad-hoc reporting and multi-row invariants; Postgres `jsonb` covers a lot of document needs.',
    ],
    quizSize: 5,
  },
]
