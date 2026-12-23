import type { Question } from '../../types.ts'

// Quiz questions for db-app, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'db-schema-normalization': [
    {
      q: 'PostgreSQL 16, READ COMMITTED, `customers.email` has no unique index. Two requests run this at the same time for the same email. What is in the table afterwards?',
      code: `-- each request, in its own transaction:
BEGIN;
SELECT count(*) FROM customers WHERE email = 'a@x.com';  -- both see 0
INSERT INTO customers (email) VALUES ('a@x.com');
COMMIT;`,
      options: [
        'Two rows with the same email',
        'One row: the second INSERT fails because the first transaction already checked',
        'One row: the second transaction blocks on the SELECT until the first commits',
        'No rows: both transactions roll back with a serialization failure',
      ],
      answer: 0,
      explain: 'Plain SELECTs take no locks that block each other, so both checks pass and both inserts succeed. Only a unique index makes the second INSERT wait and then fail with `duplicate key value violates unique constraint`.',
    },
    {
      q: 'Which normal form does this table break, and why?',
      code: `CREATE TABLE orders (
  id             bigint PRIMARY KEY,
  customer_id    bigint NOT NULL,
  customer_email text   NOT NULL,
  total_cents    bigint NOT NULL
);`,
      options: [
        '3NF: `customer_email` depends on `customer_id`, a non-key column, not on the order',
        '1NF: `customer_email` holds more than one value',
        '2NF: `customer_email` depends on only part of the primary key',
        'BCNF but not 3NF: `total_cents` is a determinant',
      ],
      answer: 0,
      explain: 'That is a transitive dependency (`id -> customer_id -> customer_email`). Change a customer email and every past order is stale. 2NF is about composite keys, and this table has a single-column key.',
    },
    {
      q: 'The primary key is `(order_id, product_id)`. Which column breaks 2NF?',
      code: `CREATE TABLE order_items (
  order_id      bigint,
  product_id    bigint,
  quantity      int    NOT NULL,
  product_name  text   NOT NULL,
  PRIMARY KEY (order_id, product_id)
);`,
      options: [
        '`product_name`: it depends only on `product_id`, part of the key',
        '`quantity`: it depends on the whole key',
        '`order_id`: it is a foreign key inside a primary key',
        'None of the columns; a composite key always satisfies 2NF',
      ],
      answer: 0,
      explain: 'A partial dependency on one column of a composite key breaks 2NF. `product_name` belongs in `products`. `quantity` depends on both the order and the product, which is exactly what 2NF wants.',
    },
    {
      q: 'PostgreSQL 16. What does the final query return?',
      code: `CREATE TABLE users (email text UNIQUE);
INSERT INTO users VALUES (NULL);
INSERT INTO users VALUES (NULL);
SELECT count(*) FROM users;`,
      options: [
        '2: NULLs are not equal to each other, so both rows are allowed',
        '1: the second INSERT fails with a unique violation',
        '0: UNIQUE implies NOT NULL, so both INSERTs fail',
        '1: the second NULL is silently merged with the first',
      ],
      answer: 0,
      explain: 'By default unique constraints treat NULLs as distinct. PostgreSQL 15+ lets you write `UNIQUE NULLS NOT DISTINCT` to allow at most one NULL; add `NOT NULL` if the column must be filled.',
    },
    {
      q: 'Accounts are soft-deleted. Which statement fails?',
      code: `CREATE UNIQUE INDEX accounts_email_live
  ON accounts (lower(email)) WHERE deleted_at IS NULL;

INSERT INTO accounts (email, deleted_at) VALUES ('a@x.com', now());  -- 1
INSERT INTO accounts (email, deleted_at) VALUES ('A@x.com', NULL);   -- 2
INSERT INTO accounts (email, deleted_at) VALUES ('a@X.com', NULL);   -- 3`,
      options: [
        'Statement 3: it collides with statement 2 on `lower(email)` among live rows',
        'Statement 2: it collides with the deleted row from statement 1',
        'None: the index is case-sensitive, so all three emails differ',
        'Statement 1: the index rejects rows that have a `deleted_at`',
      ],
      answer: 0,
      explain: 'Only rows matching the `WHERE deleted_at IS NULL` predicate are in the partial index, so the deleted row never conflicts. Rows 2 and 3 both index as `a@x.com` and both are live.',
    },
    {
      q: 'PostgreSQL 16, `orders` has 50M rows. `DELETE FROM customers WHERE id = 7` is slow even though `customers.id` is the primary key. Most likely cause?',
      code: `CREATE TABLE orders (
  id          bigint PRIMARY KEY,
  customer_id bigint NOT NULL REFERENCES customers(id),
  created_at  timestamptz NOT NULL
);
CREATE INDEX ON orders (created_at);`,
      options: [
        'The FK check scans `orders` for rows referencing customer 7, because nothing indexes `orders.customer_id`',
        'Deleting from a table with a primary key always rewrites the table',
        'The `created_at` index must be updated for every order of the customer',
        'PostgreSQL locks every row of `orders` with ACCESS EXCLUSIVE during the delete',
      ],
      answer: 0,
      explain: 'The foreign key fires a referential check against the child table on every parent delete. PostgreSQL never creates that child-side index for you (MySQL InnoDB does); add `CREATE INDEX ON orders (customer_id)`.',
    },
    {
      q: 'Compared with a `bigint` identity primary key, what is the main cost of a random UUIDv4 primary key on a large, write-heavy table?',
      options: [
        'Wider keys and inserts scattered over the whole B-tree: more page splits, a bigger index and a worse cache hit rate',
        'UUID columns cannot be indexed with a B-tree, so lookups use a hash index',
        'Each insert has to check every existing UUID for collisions',
        'UUID primary keys cannot be referenced by foreign keys',
      ],
      answer: 0,
      explain: 'Sequential ids always append to the rightmost leaf page, so the hot part of the index is small. Random UUIDs touch any leaf, so the whole index must stay cached; on 1M rows the UUID primary key index was nearly twice the size. UUIDv7 (time-ordered) avoids most of this.',
    },
    {
      q: 'Why does a wide primary key (say a 36-character text UUID) hurt MySQL InnoDB even more than PostgreSQL?',
      options: [
        'InnoDB stores the table in the primary key B-tree, and every secondary index entry carries the primary key',
        'InnoDB has to rewrite the table on every insert with a text key',
        'InnoDB cannot index text columns longer than 8 bytes',
        'InnoDB copies the primary key into the redo log once per secondary index scan',
      ],
      answer: 0,
      explain: 'InnoDB secondary indexes point to rows by primary key value, so a wide key inflates every index. PostgreSQL secondary indexes point to a heap tuple id (6 bytes), whatever the primary key looks like.',
    },
    {
      q: 'You are tempted to make `email` the primary key of `users`. What is the strongest argument against it?',
      options: [
        'Emails change; every foreign key referencing the user then has to change too',
        'Text columns cannot be primary keys in PostgreSQL',
        'A natural key cannot also have a UNIQUE constraint',
        'Primary keys must be numeric for B-tree indexes to work',
      ],
      answer: 0,
      explain: 'Natural keys are meaningful, and meaningful things change. Use a surrogate `bigint` primary key that never changes and put a unique index on `lower(email)`.',
    },
    {
      q: '`order_items` stores `unit_price_cents` even though `products` already has a price. Is that a normalization mistake?',
      options: [
        'No: the price at the time of sale is a different fact from the current list price',
        'Yes: it is a 2NF violation and should be removed',
        'Yes: it breaks 1NF because the price appears twice',
        'No, but only because integer columns are exempt from normalization',
      ],
      answer: 0,
      explain: 'Normalization removes duplicated facts. The product price changes over time; the price on a past order must not. Copying it into the line is correct modelling, not denormalization.',
    },
    {
      q: 'Ten requests add a comment to the same post at the same moment, READ COMMITTED. Which keeps `comments_count` correct?',
      code: `-- A (application code)
count = SELECT comments_count FROM posts WHERE id = 1;
UPDATE posts SET comments_count = :count + 1 WHERE id = 1;

-- B
UPDATE posts SET comments_count = comments_count + 1 WHERE id = 1;`,
      options: [
        'B: each UPDATE takes the row lock and re-reads the latest committed value',
        'A: reading first makes the increment explicit and safe',
        'Both: READ COMMITTED serializes writes to the same row',
        'Neither: only SERIALIZABLE can keep a counter correct',
      ],
      answer: 0,
      explain: 'In A, several requests read the same old value and write the same new one: lost updates. In B, a waiting UPDATE re-evaluates against the newly committed row version, so every increment counts. This is what Rails `counter_cache` does.',
    },
    {
      q: 'What does this return in PostgreSQL 16, and what does it say about storing money?',
      code: `SELECT 0.1::float8 + 0.2::float8 = 0.3::float8 AS float_ok,
       0.1::numeric + 0.2::numeric = 0.3       AS numeric_ok;`,
      options: [
        '`float_ok` false, `numeric_ok` true: store money as integer cents or `numeric`, never float',
        'Both true: PostgreSQL rounds float8 to 15 digits before comparing',
        'Both false: decimal fractions are never exact in a database',
        '`float_ok` true, `numeric_ok` false: numeric drops trailing digits',
      ],
      answer: 0,
      explain: 'Binary floating point cannot represent 0.1 exactly, so the sum is 0.30000000000000004. `numeric` is exact decimal arithmetic; integer cents (`bigint`) are exact and fast.',
    },
    {
      q: 'A `tags` column stores `ruby,java,sql`. Finding posts tagged `java` uses `WHERE tags LIKE \'%java%\'`. What is the design problem?',
      code: `CREATE TABLE posts (id bigint PRIMARY KEY, tags text);
SELECT id FROM posts WHERE tags LIKE '%java%';`,
      options: [
        '1NF: a list in one column. It also matches `javascript` and can\'t use a B-tree index; use a `post_tags` table',
        '3NF: `tags` depends on another non-key column',
        'Nothing; `LIKE` with a leading wildcard uses the primary key index',
        '2NF: `tags` depends on part of the key',
      ],
      answer: 0,
      explain: 'Several values packed into one column break 1NF. A child table `post_tags(post_id, tag)` with a unique index gives exact matches, foreign keys and indexed lookups. A `text[]` with a GIN index is the deliberate alternative.',
    },
    {
      q: 'Comments can belong to a post or a photo. Why is Rails-style `commentable_type` + `commentable_id` a weak schema?',
      options: [
        'The database cannot put a foreign key on `commentable_id`, so orphans and wrong types go unchecked',
        'PostgreSQL rejects text columns that hold class names',
        'It forces every query on comments to scan both parent tables',
        'Polymorphic columns cannot be indexed',
      ],
      answer: 0,
      explain: 'A foreign key references exactly one table. Alternatives: one nullable FK per parent with `CHECK (num_nonnulls(post_id, photo_id) = 1)`, or a separate join table per parent.',
    },
    {
      q: 'What happens with this insert?',
      code: `CREATE TABLE invoices (
  id            bigint PRIMARY KEY,
  amount_cents  bigint NOT NULL CHECK (amount_cents >= 0),
  status        text   NOT NULL CHECK (status IN ('draft', 'sent', 'paid'))
);
INSERT INTO invoices VALUES (1, -500, 'draft');`,
      options: [
        'It fails with a check constraint violation and no row is stored',
        'It succeeds; CHECK constraints are only checked by `VALIDATE CONSTRAINT`',
        'It succeeds but the amount is clamped to 0',
        'It succeeds with a warning because the status is valid',
      ],
      answer: 0,
      explain: 'CHECK constraints are evaluated on every inserted or updated row, whichever app, script or console wrote it. Rails validations run only inside ActiveRecord callbacks; the database check catches everything.',
    },
  ],
  'db-zero-downtime-migrations': [
    {
      q: 'PostgreSQL 16. Session A started a 5-minute report. B runs the ALTER. What happens to C\'s simple primary-key lookup?',
      code: `-- A
BEGIN; SELECT sum(total_cents) FROM orders;   -- still running / open

-- B
ALTER TABLE orders ADD COLUMN flag boolean;

-- C (issued after B)
SELECT * FROM orders WHERE id = 1;`,
      options: [
        'C waits: its ACCESS SHARE request queues behind B\'s pending ACCESS EXCLUSIVE until A finishes',
        'C runs immediately: ACCESS SHARE is compatible with A\'s lock',
        'C runs immediately and B fails with a deadlock error',
        'C sees the new column as NULL because B already updated the catalog',
      ],
      answer: 0,
      explain: 'Lock requests queue in order. C\'s lock is compatible with A but conflicts with B, which is waiting ahead of it, so C waits too. Every new query piles up the same way. `SET lock_timeout = \'2s\'` in B makes it give up and release the queue.',
    },
    {
      q: 'PostgreSQL 16, `orders` has 200M rows. How long does this take, roughly?',
      code: `ALTER TABLE orders ADD COLUMN status text NOT NULL DEFAULT 'new';`,
      options: [
        'Milliseconds once it gets the lock: the default is stored in the catalog and no rows are rewritten',
        'Minutes to hours: every row is rewritten to store the new value',
        'Milliseconds, but each existing row returns NULL until a backfill runs',
        'It fails: NOT NULL columns cannot be added to tables that have rows',
      ],
      answer: 0,
      explain: 'Since PostgreSQL 11 a non-volatile default is saved as the column\'s "missing value"; existing rows return it without being touched. It still needs a brief ACCESS EXCLUSIVE lock, so keep `lock_timeout`.',
    },
    {
      q: 'Same 200M-row table, PostgreSQL 16. What does this statement do?',
      code: `ALTER TABLE orders ADD COLUMN public_id uuid NOT NULL DEFAULT gen_random_uuid();`,
      options: [
        'Rewrites the whole table under ACCESS EXCLUSIVE, because the default is volatile and each row needs its own value',
        'Stores one UUID in the catalog and gives every existing row that same value',
        'Adds the column instantly and computes UUIDs lazily on first read',
        'Fails because volatile functions are not allowed in defaults',
      ],
      answer: 0,
      explain: 'The catalog shortcut only works when one value fits every existing row. `gen_random_uuid()` is volatile, so PostgreSQL rewrites the table, blocking reads and writes. Add the column nullable, backfill in batches, then add NOT NULL safely.',
    },
    {
      q: 'This Rails migration runs against PostgreSQL. What happens?',
      code: `class AddIndexOnOrdersUserId < ActiveRecord::Migration[7.1]
  def change
    add_index :orders, :user_id, algorithm: :concurrently
  end
end`,
      options: [
        'It fails: `CREATE INDEX CONCURRENTLY` cannot run inside the migration\'s transaction; add `disable_ddl_transaction!`',
        'It builds the index concurrently inside the migration transaction',
        'Rails silently drops `CONCURRENTLY` and builds a normal index',
        'It builds the index but leaves it INVALID until the next deploy',
      ],
      answer: 0,
      explain: 'Rails wraps each PostgreSQL migration in a transaction, and PostgreSQL refuses `CREATE INDEX CONCURRENTLY` in a transaction block. In Liquibase the equivalent fix is `runInTransaction="false"` on the changeSet.',
    },
    {
      q: 'This fails on duplicate data. What state is the table left in?',
      code: `CREATE UNIQUE INDEX CONCURRENTLY orders_ref_uniq ON orders (external_ref);
-- ERROR:  could not create unique index "orders_ref_uniq"
-- DETAIL: Key (external_ref)=(R-17) is duplicated.`,
      options: [
        'An INVALID index `orders_ref_uniq` remains; it is not used for reads but is still maintained on writes. Drop it, fix the data, retry',
        'Nothing remains; a failed CREATE INDEX always rolls back completely',
        'A valid non-unique index remains and is used by the planner',
        'The table is left locked until someone runs `REINDEX`',
      ],
      answer: 0,
      explain: 'A concurrent build commits its catalog entry early so it can work in phases, so a failure leaves the index marked INVALID. Find it in `\\d orders`, `DROP INDEX CONCURRENTLY`, dedupe, and build again.',
    },
    {
      q: 'Old rows still contain NULLs. After step 1, what happens at step 2?',
      code: `-- step 1
ALTER TABLE orders ADD CONSTRAINT orders_user_id_nn
  CHECK (user_id IS NOT NULL) NOT VALID;
-- step 2: touch an old row that has user_id = NULL
UPDATE orders SET note = 'x' WHERE id = 42;`,
      options: [
        'It fails: NOT VALID only skips checking existing rows at creation; any new or updated row must satisfy the check',
        'It succeeds: NOT VALID constraints are only enforced after `VALIDATE CONSTRAINT`',
        'It succeeds and sets `user_id` to a default to satisfy the check',
        'It waits until `VALIDATE CONSTRAINT` finishes',
      ],
      answer: 0,
      explain: 'The new row version produced by the UPDATE is checked like any write. Backfill the NULLs (or deploy code that sets them) before rows get updated, or those updates start failing.',
    },
    {
      q: 'PostgreSQL 16. After the check below is validated, what does the last statement cost?',
      code: `ALTER TABLE orders ADD CONSTRAINT orders_user_id_nn
  CHECK (user_id IS NOT NULL) NOT VALID;
-- ... batched backfill ...
ALTER TABLE orders VALIDATE CONSTRAINT orders_user_id_nn;
ALTER TABLE orders ALTER COLUMN user_id SET NOT NULL;`,
      options: [
        'A brief ACCESS EXCLUSIVE lock and no table scan: the validated check already proves there are no NULLs',
        'A full table scan under ACCESS EXCLUSIVE, same as without the check',
        'A table rewrite, because NOT NULL changes the row format',
        'Nothing: VALIDATE CONSTRAINT already set the column NOT NULL',
      ],
      answer: 0,
      explain: 'Since PostgreSQL 12, `SET NOT NULL` skips the scan when a valid CHECK constraint proves the column is never NULL. The scan happened during `VALIDATE CONSTRAINT`, which only takes SHARE UPDATE EXCLUSIVE and lets reads and writes continue.',
    },
    {
      q: 'What is `SET lock_timeout = \'2s\'` for in a migration?',
      options: [
        'If the DDL cannot get its lock within 2 s it errors out instead of waiting, so it never blocks the queries queued behind it for long',
        'It limits how long the whole migration may run',
        'It releases the lock automatically 2 s after the DDL acquires it',
        'It makes the DDL skip rows that other transactions have locked',
      ],
      answer: 0,
      explain: '`lock_timeout` bounds time spent *waiting* for a lock; `statement_timeout` bounds total statement time. A failed attempt is cheap: retry it later. strong_migrations can set both for you.',
    },
    {
      q: 'You want to rename `orders.total` to `total_cents` with rolling deploys. Which order is safe?',
      options: [
        'Add `total_cents`; write both; backfill; read `total_cents`; stop writing `total`; drop `total`',
        '`RENAME COLUMN` in the migration, then deploy the code that uses the new name',
        'Deploy code using `total_cents`, then run `RENAME COLUMN`',
        'Add `total_cents`, drop `total` in the same migration, then backfill',
      ],
      answer: 0,
      explain: 'During a rolling deploy old and new code run together, so each intermediate schema must suit both. A rename breaks whichever version uses the other name; expand/contract never does.',
    },
    {
      q: 'PostgreSQL 16, `events.id` is `int` and close to 2^31. Why is this a bad fix on a 1-billion-row table?',
      code: `ALTER TABLE events ALTER COLUMN id TYPE bigint;`,
      options: [
        'It rewrites the table and its indexes while holding ACCESS EXCLUSIVE, blocking all reads and writes for the duration',
        'It fails because primary key columns cannot change type',
        'It is instant but leaves old rows as int until they are updated',
        'It only rewrites the index, so writes are blocked but reads continue',
      ],
      answer: 0,
      explain: 'int to bigint changes the on-disk size, so every row is rewritten. The safe path: add a `bigint` column, sync it with a trigger, backfill in batches, build a unique index concurrently, then swap in a short transaction.',
    },
    {
      q: 'Why backfill 100M rows in batches of a few thousand rather than one `UPDATE`?',
      options: [
        'Each short transaction holds few row locks, writes WAL in small pieces so replicas keep up, and can be paused or resumed',
        'PostgreSQL limits an UPDATE to 1M rows per statement',
        'A single UPDATE takes an ACCESS EXCLUSIVE lock on the table',
        'Batches skip writing WAL, so they are faster',
      ],
      answer: 0,
      explain: 'One giant UPDATE locks every touched row until commit, creates 100M dead tuples at once, and can push replicas minutes behind. A single UPDATE takes ROW EXCLUSIVE on the table, not ACCESS EXCLUSIVE; the harm comes from row locks, bloat and WAL volume.',
    },
    {
      q: 'Rails migration on PostgreSQL (one transaction). How long is the ACCESS EXCLUSIVE lock from `add_column` held?',
      code: `def up
  add_column :orders, :region, :text
  execute "UPDATE orders SET region = 'eu'"   # 30 minutes
end`,
      options: [
        'About 30 minutes: locks are held until the migration transaction commits, after the UPDATE',
        'Milliseconds: the lock is released as soon as `add_column` finishes',
        'Zero: `add_column` on PostgreSQL takes no lock',
        'Only while the UPDATE runs, because the ALTER lock is downgraded',
      ],
      answer: 0,
      explain: 'Locks taken in a transaction are released at commit. Here the cheap ALTER blocks all reads and writes on `orders` for the whole backfill. Put the backfill in its own migration with `disable_ddl_transaction!` and batch it.',
    },
    {
      q: 'You remove a column with Hibernate in production. Which order avoids errors during a rolling deploy?',
      options: [
        'Deploy code with the field removed from the entity first, then drop the column in a later migration',
        'Drop the column first; Hibernate ignores missing columns at runtime',
        'Drop the column and remove the field in the same release; the deploy order does not matter',
        'Set `ddl-auto=update` so Hibernate drops the column when the new code starts',
      ],
      answer: 0,
      explain: 'Hibernate lists every mapped column in its SELECT and INSERT statements, so old instances fail as soon as the column disappears. Rails has the same problem with its cached column list; `self.ignored_columns` is the first step there.',
    },
    {
      q: 'Liquibase on PostgreSQL. What is wrong with this changeSet?',
      code: `<changeSet id="42" author="app">
  <sql>CREATE INDEX CONCURRENTLY orders_created_idx ON orders (created_at)</sql>
</changeSet>`,
      options: [
        'Liquibase runs changeSets in a transaction by default, so PostgreSQL rejects CONCURRENTLY; add `runInTransaction="false"`',
        'Liquibase cannot run raw SQL inside a changeSet',
        'The index name must start with `idx_` for Liquibase to track it',
        'Nothing; Liquibase detects CONCURRENTLY and commits first',
      ],
      answer: 0,
      explain: 'Each changeSet runs in a transaction unless `runInTransaction="false"`. Such a changeSet is not atomic, so if it fails half-way you may have to drop an INVALID index by hand before rerunning.',
    },
    {
      q: 'Which lock does `ALTER TABLE orders VALIDATE CONSTRAINT orders_user_fk` take on `orders` in PostgreSQL 16?',
      options: [
        'SHARE UPDATE EXCLUSIVE: normal reads and writes continue while it scans',
        'ACCESS EXCLUSIVE: no reads or writes until the scan finishes',
        'SHARE: reads continue but writes are blocked',
        'No lock at all',
      ],
      answer: 0,
      explain: 'That is the point of splitting `ADD CONSTRAINT ... NOT VALID` (brief, strong lock) from `VALIDATE CONSTRAINT` (long scan, weak lock). For a foreign key the referenced table only gets ROW SHARE during validation.',
    },
  ],
  'db-nosql-families': [
    {
      q: 'DynamoDB table `orders` has partition key `order_id` and no indexes. What happens?',
      code: `aws dynamodb query --table-name orders \\
  --key-condition-expression "customer_id = :c" \\
  --expression-attribute-values '{":c": {"S": "42"}}'`,
      options: [
        'A ValidationException: a key condition must use the table\'s partition key; add a GSI on `customer_id` or Scan',
        'It returns the customer\'s orders by reading only their partition',
        'It silently runs as a Scan and returns the matching items',
        'It returns an empty result because `customer_id` is not a key',
      ],
      answer: 0,
      explain: 'Query only works on key attributes of the table or of an index. You either design for the pattern (a GSI with `customer_id` as its partition key) or pay for a Scan that reads every item.',
    },
    {
      q: 'A GSI for an admin screen uses this key. Under heavy order traffic, what goes wrong?',
      code: `GSI1:
  partition key = status        -- 'pending' | 'paid' | 'shipped'
  sort key      = created_at`,
      options: [
        'Hot partition: almost all writes share a few key values, so they hit a few partitions and get throttled',
        'GSIs cannot use string partition keys',
        'Queries return items in random order because the sort key is a timestamp',
        'Each status change rewrites every item in the index',
      ],
      answer: 0,
      explain: 'Throughput is limited per partition, and three distinct values cannot spread load. Add a shard suffix (`pending#0` to `pending#9`) and query the shards in parallel, or pick a higher-cardinality key.',
    },
    {
      q: 'You write an item, then immediately Query a GSI for it. What can you expect?',
      options: [
        'The item may not be there yet: GSIs are updated asynchronously and only support eventually consistent reads',
        'It is always there: writes complete only after all GSIs are updated',
        'It is there if you pass `ConsistentRead=true` on the GSI query',
        'It is never there until the next index rebuild',
      ],
      answer: 0,
      explain: 'Strongly consistent reads are available on the base table and on local secondary indexes, not on GSIs. Read the base table by key when you need read-your-writes.',
    },
    {
      q: 'A table is already in production. You need a second sort order on the same partition key. Which statement is true?',
      options: [
        'You cannot add an LSI to an existing table; add a GSI with the same partition key and a different sort key',
        'Add an LSI with `UpdateTable`; it backfills in the background',
        'Change the table\'s sort key in place with `UpdateTable`',
        'DynamoDB sorts by any attribute if you pass `ScanIndexForward=false`',
      ],
      answer: 0,
      explain: 'Local secondary indexes must be defined at table creation. A GSI can be added any time, at the cost of eventual consistency. `ScanIndexForward=false` only reverses the existing sort key order.',
    },
    {
      q: 'Cassandra. Which query does Cassandra reject (without ALLOW FILTERING)?',
      code: `CREATE TABLE user_events (
  user_id    uuid,
  created_at timestamp,
  kind       text,
  PRIMARY KEY ((user_id), created_at)
) WITH CLUSTERING ORDER BY (created_at DESC);`,
      options: [
        '`SELECT * FROM user_events WHERE created_at > \'2026-12-01\';`',
        '`SELECT * FROM user_events WHERE user_id = ? LIMIT 20;`',
        '`SELECT * FROM user_events WHERE user_id = ? AND created_at > \'2026-12-01\';`',
        '`SELECT * FROM user_events WHERE user_id = ? ORDER BY created_at ASC;`',
      ],
      answer: 0,
      explain: 'Without the partition key Cassandra cannot know which nodes hold the data, so a range on the clustering column alone would scan the cluster. With `user_id` given, ranges and ordering on `created_at` are a single-partition read.',
    },
    {
      q: 'Same Cassandra table. Why is `WHERE user_id = ? LIMIT 20` cheap?',
      code: `PRIMARY KEY ((user_id), created_at)
WITH CLUSTERING ORDER BY (created_at DESC)

SELECT kind, created_at FROM user_events
WHERE user_id = ? LIMIT 20;`,
      options: [
        'The partition key routes to the replicas holding that user, and rows are stored sorted newest first, so it reads the first 20',
        'Cassandra keeps the 20 latest rows in a separate cache table',
        'LIMIT pushes a full scan to every node, which is fast in parallel',
        'The clustering column is hashed, so lookups are O(1)',
      ],
      answer: 0,
      explain: 'Partition key = where; clustering columns = order within the partition. This is the "design the table for the query" rule: a user\'s newest events are one contiguous read.',
    },
    {
      q: 'PostgreSQL 16 with a GIN index `USING gin (payload jsonb_path_ops)`. Which query can use the index?',
      code: `-- 1
SELECT id FROM events WHERE payload @> '{"type": "invoice.paid"}';
-- 2
SELECT id FROM events WHERE payload->>'type' = 'invoice.paid';`,
      options: [
        'Only 1: `jsonb_path_ops` supports containment (`@>`), not `->>` equality',
        'Only 2: GIN indexes are for text equality',
        'Both: the planner rewrites `->>` into `@>`',
        'Neither: jsonb columns cannot be indexed',
      ],
      answer: 0,
      explain: 'GIN `jsonb_path_ops` supports `@>`, `@?` and `@@`. For query 2 you would need an expression index such as `CREATE INDEX ON events ((payload->>\'type\'))`, or promote `type` to a real column.',
    },
    {
      q: 'Document store (e.g. MongoDB). A post can collect millions of comments. Embed the comments in the post document or reference them?',
      options: [
        'Reference them in their own collection: they are unbounded and would blow past the document size limit and make every post read heavy',
        'Embed them: one read returns the post and every comment, which is always faster',
        'Embed them and rely on the database to split large documents automatically',
        'Store them in a graph database, since documents cannot hold arrays',
      ],
      answer: 0,
      explain: 'Embed data that is read with the parent and bounded in size (an order\'s lines). Reference data that grows without limit or is shared. MongoDB caps a document at 16 MB.',
    },
    {
      q: 'Which workload most clearly argues for staying relational?',
      options: [
        'Account balances and inventory where a transfer must update several rows atomically and finance runs ad-hoc reports',
        'Session tokens looked up by id with a 30-minute TTL',
        'Billions of sensor readings per day, always read by device and time range',
        'A product catalog where each category has different optional attributes',
      ],
      answer: 0,
      explain: 'Multi-row invariants, joins and ad-hoc queries are what relational databases do best. Sessions fit key-value, sensor data fits wide-column, and varied attributes fit a document or a `jsonb` column.',
    },
    {
      q: 'DynamoDB. Two requests run this put for the same new username at the same time. What happens?',
      code: `PutItem
  TableName: users
  Item: { PK: "USERNAME#ada", user_id: "u-17" }
  ConditionExpression: "attribute_not_exists(PK)"`,
      options: [
        'One succeeds; the other gets ConditionalCheckFailedException',
        'Both succeed; the later write overwrites the earlier one',
        'Both fail because the condition is evaluated before either write',
        'Both succeed and DynamoDB stores two versions of the item',
      ],
      answer: 0,
      explain: 'Conditional writes are atomic per item, so only one put sees the key absent. Without the condition the second put would silently overwrite. This "uniqueness item" pattern is how you enforce a unique non-key attribute, combined with the user item in `TransactWriteItems`.',
    },
    {
      q: 'Which DynamoDB write is the equivalent of Rails `lock_version` (optimistic locking)?',
      code: `UpdateItem
  Key: { PK: "ORDER#9001", SK: "ORDER" }
  UpdateExpression: "SET #s = :new, version = :next"
  ConditionExpression: "version = :expected"`,
      options: [
        'This one: the update applies only if the stored version still equals the one you read, otherwise it fails and you retry',
        'None needed; DynamoDB serializes all writes to an item, so lost updates cannot happen',
        'It requires a `TransactWriteItems` call; single UpdateItem cannot be conditional',
        'This one, but it locks the item until you commit',
      ],
      answer: 0,
      explain: 'It is the same idea as `UPDATE ... WHERE id = ? AND lock_version = ?` matching zero rows. There is no lock held between your read and write; the condition detects that someone else wrote in between.',
    },
    {
      q: 'A Scan with `FilterExpression: amount > :x` returns 10 items out of a 2 GB table. What do you pay for?',
      options: [
        'Reading the whole table: the filter is applied after items are read',
        'Only the 10 matching items',
        'Nothing beyond one request: filters run on an index',
        'Only the items whose size is below 1 KB',
      ],
      answer: 0,
      explain: 'FilterExpression trims the response, not the work. Capacity is consumed for every item scanned. If this query matters, design a key or GSI for it.',
    },
    {
      q: 'Social app: "people within 3 hops of me who also follow this account". Which store fits that query shape best?',
      options: [
        'A graph database: each hop follows stored adjacency instead of another join or index lookup',
        'A key-value store keyed by user id',
        'A wide-column store with one partition per account',
        'A columnar warehouse',
      ],
      answer: 0,
      explain: 'Variable-depth traversals are what graph stores are built for. PostgreSQL can do it with a recursive CTE over an edges table, which is fine for shallow graphs but costs a join per hop.',
    },
    {
      q: 'Cassandra with replication factor 3. Writes and reads both use QUORUM. Why does a read see the latest acknowledged write?',
      options: [
        'Write quorum (2) + read quorum (2) > 3 replicas, so every read set overlaps every write set in at least one replica',
        'QUORUM makes Cassandra route all reads to the leader replica',
        'QUORUM writes are synchronous to all three replicas',
        'Cassandra locks the partition between the write and the read',
      ],
      answer: 0,
      explain: 'With R + W > N, at least one replica in any read set has the newest value, and the newest timestamp wins. With ONE/ONE (1 + 1 < 3) a read can hit a replica that has not received the write.',
    },
    {
      q: 'Single-table DynamoDB design. What is the main cost of storing the customer\'s name on every order item so "list my orders" needs no second read?',
      code: `PK=USER#42  SK=ORDER#2026-12-19#9017  { total: 1200, customer_name: "Ada" }
PK=USER#42  SK=ORDER#2026-12-01#9001  { total:  800, customer_name: "Ada" }
PK=USER#42  SK=PROFILE                { name: "Ada", email: "..." }`,
      options: [
        'When the name changes, every order item must be updated too: fan-out writes and a window of inconsistency',
        'DynamoDB rejects duplicate attribute values within a partition',
        'Items in the same partition cannot have different attribute sets',
        'Queries on PK=USER#42 become Scans once items are duplicated',
      ],
      answer: 0,
      explain: 'Denormalization moves cost from reads to writes. Copy data that rarely changes or that is a historical fact (name at order time), and keep a single source of truth for what does change.',
    },
  ],
}
