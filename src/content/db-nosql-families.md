## The idea

"NoSQL" is four different families, each trading away some relational features (joins, ad-hoc queries, multi-row transactions, a fixed schema) for something specific: horizontal scale, predictable latency, or a better fit for one data shape.

| Family | Examples | Model | Good at |
|---|---|---|---|
| Key-value | Redis, DynamoDB (at its simplest) | `key -> opaque value` | Sessions, caches, rate limits, carts |
| Document | MongoDB, Postgres `jsonb` | `key -> nested JSON document` | Aggregates read and written whole |
| Wide-column | Cassandra, ScyllaDB, DynamoDB, Bigtable | `partition key -> sorted rows` | Huge write volume, time series, per-user timelines |
| Graph | Neo4j, Neptune | Nodes and edges | Many-hop traversals: "friends of friends who bought X" |

The rule that ties them together: **in a relational database you design the schema for the data and write any query later. In NoSQL you design the schema for the queries.** List your access patterns first ("get a user's last 20 orders", "get an order by id"), then pick keys so each pattern is a single lookup or a single range read on one partition.

## How it works inside

Distributed key-value and wide-column stores share one mechanism: hash the **partition key** to pick a node, then keep rows inside the partition **sorted by a sort / clustering key**.

```text
DynamoDB table "app"   PK = partition key, SK = sort key

hash(PK) ─▶ partition 1 ─┬─ PK=USER#42  SK=ORDER#2026-12-01#9001 {...}
                         ├─ PK=USER#42  SK=ORDER#2026-12-19#9017 {...}
                         └─ PK=USER#42  SK=PROFILE                {...}
            partition 2 ─── PK=USER#77  SK=...
            partition 3 ─── PK=ORDER#9001 SK=ORDER  {...}

Query  PK = USER#42 AND begins_with(SK, 'ORDER#')   one partition, a range read
Scan   (no key)                                     reads every partition: avoid
```

What follows from that design:

- **A Query needs the full partition key** (equality) and optionally a condition on the sort key (`=`, `<`, `BETWEEN`, `begins_with`). Anything else is a `Scan` with a filter, which reads and bills for everything it skips.
- **Hot partitions.** Each partition has a throughput ceiling (in DynamoDB roughly 3,000 read units and 1,000 write units per second). A low-cardinality key like `status` or today's date funnels traffic to one partition. Choose high-cardinality keys, or add a shard suffix (`DATE#2026-12-21#7`).
- **Secondary indexes are copies.** A DynamoDB global secondary index (GSI) re-partitions items by different keys, is updated asynchronously and supports only eventually consistent reads. A local secondary index (LSI) shares the partition key, must be defined when the table is created, and limits each partition key's item collection to 10 GB.
- **No joins.** You denormalize: store the data each query needs together (single-table design puts several entity types under one partition key), and pay for it with fan-out writes when shared data changes.
- **Limited transactions.** DynamoDB offers `TransactWriteItems` (up to 100 items) and conditional writes (`attribute_not_exists(PK)`, `version = :v`) for optimistic locking. Cassandra offers lightweight transactions (Paxos, much slower) and tunable consistency (`QUORUM` reads plus `QUORUM` writes overlap).

**Document stores** keep each aggregate (an order with its lines and shipping address) as one document, so the common read is one fetch with no join. MongoDB caps a document at 16 MB and has supported multi-document ACID transactions since 4.0. Embed data that is read with the parent and bounded in size; reference data that is shared or grows without limit.

**Graph databases** store adjacency directly, so each hop follows a pointer instead of an index lookup: good for deep traversals, poor at bulk aggregation.

## Code you will write

Before reaching for a document store, remember Postgres has one built in:

```sql
CREATE TABLE events (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  account_id  bigint NOT NULL,
  payload     jsonb  NOT NULL
);
CREATE INDEX events_payload_gin ON events USING gin (payload jsonb_path_ops);

INSERT INTO events (account_id, payload)
VALUES (42, '{"type": "invoice.paid", "amount_cents": 1200, "tags": ["eu"]}');

SELECT id, payload->>'amount_cents' AS amount
FROM events
WHERE payload @> '{"type": "invoice.paid"}';      -- can use the GIN index
```

Keep the fields you filter, join or constrain on as real columns; put the long tail of variable attributes in `jsonb`.

A DynamoDB access-pattern table, written before any code:

```text
Pattern                         Key condition
get order by id                 PK = ORDER#<id>, SK = ORDER
user's orders, newest first     PK = USER#<id>, SK begins_with ORDER#, descending
orders by status (admin)        GSI1: PK = STATUS#<s>#<shard>, SK = <created_at>
```

## Coming from Rails

| Rails habit | NoSQL reality |
|---|---|
| `Order.where(...)` on any column | Only key conditions are cheap; everything else is a Scan or a new index |
| `includes(:line_items)` | No joins: embed the lines, or store them in the same partition |
| `validates ..., uniqueness: true` + unique index | Conditional put (`attribute_not_exists`) on the key; uniqueness on a non-key needs a separate "lock" item in a transaction |
| `lock_version` | Conditional write on a version attribute |
| Migrations | Schemaless storage, but the schema lives in code: old documents need lazy upgrade or a backfill job |
| `Rails.cache` with Redis | Key-value store; set TTLs, assume it can be lost |

Where it breaks: an ORM mindset of "model the entities, query anything later" leads to Scans and hot partitions in DynamoDB. JPA and Hibernate do not apply to these stores; Spring Data has separate modules (MongoDB, Cassandra, Redis) with their own mapping and no lazy loading across documents.

## Gotchas

- **New access pattern, new index or table.** In Cassandra you often create one table per query and write to all of them.
- **Eventual consistency by default.** DynamoDB reads are eventually consistent unless you ask for strong reads (base table and LSI only); GSI reads are always eventually consistent.
- **Unbounded partitions** (all events for one tenant under one key) grow hot and huge. Bucket by time.
- **Large items** cost more per read; DynamoDB caps an item at 400 KB.
- **Relational is still right** for most business data: many relationships, ad-hoc reporting, multi-row invariants (balances, inventory) and a team that knows SQL. Postgres with `jsonb`, partitioning and read replicas goes very far.

## Interview questions

- **How do you design a DynamoDB table?** List the access patterns first, then choose partition and sort keys so each pattern is a single Query; add GSIs for the rest and denormalize instead of joining.
- **What is a hot partition and how do you fix it?** Too much traffic on one partition key exceeds that partition's throughput. Use a higher-cardinality key or add a random or computed shard suffix and fan out reads.
- **Document vs relational for orders?** A document fits if orders are read and written as a whole; relational fits if you query across orders, products and customers or need constraints between them.
- **GSI vs LSI?** A GSI has its own partition key, can be added any time and is eventually consistent; an LSI keeps the base partition key, must be created with the table and allows strong reads.
- **When would you pick Cassandra?** Very high write throughput across data centres with simple, known query patterns, such as time series or activity feeds, where you accept denormalization and tunable consistency.

## Try it

Take the `orders`, `order_items` and `customers` tables from the schema lesson. Write down five access patterns a shop needs. Design a single DynamoDB table (PK, SK, one GSI) that serves all five with Query only, and mark which item attributes are duplicated. Then add a sixth pattern, "revenue per product last month", and decide whether to add an index or export to a relational or columnar store.
