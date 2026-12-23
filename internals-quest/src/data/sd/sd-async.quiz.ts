import type { Question } from '../../types.ts'

// Quiz questions for sd-async, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'sd-kafka': [
    {
      q: 'Order events must be processed in order per order, but different orders can run in parallel. How do you produce them?',
      options: [
        'One partition for the whole topic',
        'A random key so load spreads evenly',
        'Key each record by `order_id`',
        'Key each record by event type',
      ],
      answer: 2,
      explain: 'Same key → same partition → ordered. One partition orders everything but kills parallelism; random keys lose per-order order.',
    },
    {
      q: 'Analytics, fraud and search each need every `user.updated` event, read at their own pace, with replay after bugs. Which setup fits?',
      options: [
        'One Kafka topic with a separate consumer group per team',
        'One SQS queue that all three teams poll',
        'One Kafka consumer group shared by all three teams',
        'Direct HTTP calls from the producer to each team',
      ],
      answer: 0,
      explain: 'Each group gets its own offsets and sees every record. A shared queue or group splits the events between teams.',
    },
    {
      q: 'You need a durable table of each user’s latest profile that a new service can rebuild from the start. Which topic setting fits?',
      options: [
        'Time retention of 1 hour',
        'Log compaction keyed by `user_id`',
        'A single partition with `acks=0`',
        'Retention by size of 1 GB',
      ],
      answer: 1,
      explain: 'Compaction keeps at least the latest value per key indefinitely, so the topic is a replayable snapshot of current state.',
    },
    {
      q: 'A topic must absorb 100 MB/s, and one consumer instance processes 10 MB/s. What is the minimum partition count for one consumer group to keep up?',
      options: ['1', '10', '100', '1,000'],
      answer: 1,
      explain: '100 / 10 = 10 consumers, and each needs its own partition. In practice you add headroom for growth.',
    },
    {
      q: 'A topic receives 50 MB/s, with 7-day retention and replication factor 3. Roughly how much disk does the cluster need?',
      options: ['about 9 TB', 'about 30 TB', 'about 90 TB', 'about 900 TB'],
      answer: 2,
      explain: '50 MB/s × 604,800 s = 30.24 TB, × 3 replicas ≈ 91 TB.',
    },
    {
      q: 'A consumer group has a lag of 1.2 million records and consumes 4,000 records/s more than the arrival rate. How long until it catches up?',
      options: ['about 5 seconds', 'about 30 seconds', 'about 5 minutes', 'about 5 hours'],
      answer: 2,
      explain: '1,200,000 / 4,000 = 300 s, which is 5 minutes.',
    },
    {
      q: 'A topic has 12 partitions. To go faster, the team runs 20 consumers in the same group. What happens?',
      options: [
        '12 consumers get one partition each and 8 sit idle',
        'All 20 share the load evenly',
        'Kafka creates 8 new partitions automatically',
        'The group fails to start',
      ],
      answer: 0,
      explain: 'A partition is assigned to at most one consumer in a group, so partition count caps parallelism.',
    },
    {
      q: 'A producer uses `acks=1`. The leader acknowledges a write and crashes before any follower copies it. What happens?',
      options: [
        'The write is safe on the followers',
        'The producer retries automatically and the write always survives',
        'Kafka blocks all writes until the old leader returns',
        'A follower becomes leader without the record, so the acknowledged write is lost',
      ],
      answer: 3,
      explain: '`acks=1` waits only for the leader. Use `acks=all` with `min.insync.replicas=2` for durability.',
    },
    {
      q: 'One tenant produces half of all traffic, and the topic is keyed by `tenant_id`. What goes wrong?',
      options: [
        'Kafka rejects the tenant’s records',
        'One partition and its consumer become a hot spot and lag, while other partitions are idle',
        'Records from that tenant get reordered across partitions',
        'Compaction deletes the tenant’s data',
      ],
      answer: 1,
      explain: 'All of a key’s records go to one partition. Salt the key or give the tenant its own topic if strict per-tenant order isn’t needed.',
    },
    {
      q: 'You increase a keyed topic from 10 to 20 partitions. What do you give up?',
      options: [
        'Existing data is deleted',
        'Consumers can no longer commit offsets',
        'Many keys now map to a different partition, so per-key ordering breaks across the change',
        'Throughput drops by half',
      ],
      answer: 2,
      explain: 'The partition is chosen by hashing the key modulo the partition count. Pick a generous count up front.',
    },
    {
      q: 'You choose Kafka over SQS for background job processing such as sending emails. What do you give up?',
      options: [
        'Built-in per-message delays, per-message retries and freely adding workers without partition limits',
        'Durability',
        'The ability to have more than one consumer',
        'Ordering within a key',
      ],
      answer: 0,
      explain: 'Kafka has no per-message delay or ack/redelivery per message; you build retry topics, and partitions cap parallelism.',
    },
    {
      q: 'What do you give up by keying every record to a single partition to get global ordering?',
      options: [
        'Durability',
        'Replay',
        'Consumer groups',
        'Parallelism: one consumer per group can read it, capping throughput at what one partition and one consumer handle',
      ],
      answer: 3,
      explain: 'Global order means one partition. Most designs need only per-entity order, which scales with keys.',
    },
    {
      q: 'The interviewer asks: "Does Kafka guarantee message ordering?"',
      options: [
        'Yes, across the whole topic',
        'Within a partition only; records with the same key are ordered, different partitions are not',
        'No ordering at all',
        'Only when there is one consumer group',
      ],
      answer: 1,
      explain: 'Ordering is per partition. Choose the key so that everything needing order shares a partition.',
    },
    {
      q: 'The interviewer asks: "A consumer bug corrupted a week of search index updates. How do you recover?"',
      options: [
        'Ask producers to resend everything',
        'Restore the index from a database backup and accept lost updates',
        'Fix the bug, reset the consumer group’s offsets to before the bug, and reprocess from the retained log',
        'Delete the topic and start over',
      ],
      answer: 2,
      explain: 'Kafka keeps records until retention expires, so a fixed consumer can replay. This is a key reason to choose a log.',
    },
    {
      q: 'The interviewer asks: "Why replication factor 3 with `min.insync.replicas=2`, rather than 2 replicas?"',
      options: [
        'With 3 replicas and min 2 in sync, losing one broker still leaves two in-sync copies, so acknowledged writes are safe and writes keep working',
        'Kafka requires an odd number of replicas',
        'It makes consumers three times faster',
        'With 2 replicas you can’t use `acks=all`',
      ],
      answer: 0,
      explain: 'With RF 2 and min ISR 2, one broker loss stops writes; with min ISR 1, it risks data loss. RF 3 avoids both.',
    },
  ],
  'sd-delivery': [
    {
      q: 'A wallet consumer credits balances from `payment.settled` events. Which design avoids double credits after redelivery?',
      options: [
        'Commit the Kafka offset before crediting',
        'Insert `event_id` into a unique-keyed `processed_events` table and credit the balance in the same DB transaction',
        'Check a Redis set for the event id after crediting',
        'Use a larger consumer poll interval',
      ],
      answer: 1,
      explain: 'Dedup key and side effect commit atomically, so a redelivered event hits the unique constraint. Committing first loses events instead.',
    },
    {
      q: 'A presence service streams "user is online" pings every 10 s. Losing a few is harmless; duplicates waste work. Which semantics fit?',
      options: ['Exactly-once with Kafka transactions', 'At-least-once with a dedup table', 'Two-phase commit', 'At-most-once'],
      answer: 3,
      explain: 'The next ping replaces a lost one, so the cheapest semantics win. Dedup and transactions add cost for no benefit.',
    },
    {
      q: 'An order service must publish `order.created` if and only if the order row commits. Which pattern?',
      options: [
        'Write the order, then publish to Kafka in the same request',
        'Publish to Kafka, then write the order',
        'Transactional outbox: write the event to an `outbox` table in the same transaction, and a relay publishes it',
        'Publish with `acks=0` for speed',
      ],
      answer: 2,
      explain: 'Both direct orders are a dual write that can half-fail. The outbox makes the event part of the DB transaction.',
    },
    {
      q: 'A consumer processes 2,000 events/s and commits offsets every 5 s. It crashes right before a commit. Up to how many events are redelivered?',
      options: ['about 400', 'about 2,000', 'about 10,000', 'about 100,000'],
      answer: 2,
      explain: '5 s × 2,000 events/s = 10,000 events since the last commit.',
    },
    {
      q: 'You dedupe 1,000 events/s with a 24-hour window, at about 50 bytes per stored key. Roughly how big is the dedup store?',
      options: ['about 40 MB', 'about 400 MB', 'about 4 GB', 'about 40 GB'],
      answer: 2,
      explain: '1,000 × 86,400 = 86.4 million keys × 50 B ≈ 4.3 GB.',
    },
    {
      q: 'An outbox relay polls the table every 500 ms. About how much latency does polling add to an event on average?',
      options: ['about 25 ms', 'about 250 ms', 'about 2.5 s', 'about 25 s'],
      answer: 1,
      explain: 'An event lands at a random point in the interval, so it waits half of 500 ms on average, up to 500 ms.',
    },
    {
      q: 'A consumer reads an event, calls a payment gateway (which charges the card), then crashes before committing its offset. No idempotency key was sent. What happens?',
      options: [
        'The event is redelivered and the card is charged a second time',
        'Kafka rolls back the charge',
        'The event is lost and the card is never charged',
        'The gateway detects the duplicate automatically',
      ],
      answer: 0,
      explain: 'Kafka can’t undo an external call. Pass an idempotency key derived from the event id so the gateway dedupes.',
    },
    {
      q: 'An outbox relay publishes a row to Kafka, then crashes before marking it sent. What happens next, and what protects consumers?',
      options: [
        'The event is lost; nothing protects consumers',
        'The database rolls back the order',
        'Kafka rejects the second copy because the topic is compacted',
        'The relay republishes the row on restart; consumers dedupe by the event’s stable `event_id`',
      ],
      answer: 3,
      explain: 'The relay is at-least-once. A stable event id, set when the row is written, lets consumers drop the duplicate.',
    },
    {
      q: 'A client retries a failed publish, but the app generates a new `event_id` on each attempt. What breaks?',
      options: [
        'Nothing; ids only matter for logging',
        'Kafka rejects the second record',
        'Consumers see two different ids for the same logical event, so dedup can’t catch the duplicate',
        'The consumer group rebalances',
      ],
      answer: 2,
      explain: 'The id must identify the logical event, not the attempt. Create it once and reuse it on every retry.',
    },
    {
      q: 'What do you give up by choosing at-least-once delivery over at-most-once?',
      options: [
        'Messages can arrive more than once, so every consumer must handle duplicates',
        'Messages can be lost',
        'Ordering within a partition',
        'The ability to use consumer groups',
      ],
      answer: 0,
      explain: 'At-least-once trades possible loss for possible duplicates, which you absorb with idempotent consumers.',
    },
    {
      q: 'You use Kafka transactions with `read_committed` consumers for a Kafka-to-Kafka stream job. What do you give up?',
      options: [
        'Durability of committed records',
        'Ordering within a partition',
        'Some latency and throughput: transaction commits add round trips, and consumers wait for transactions to commit',
        'The ability to use more than one partition',
      ],
      answer: 2,
      explain: 'Batching many records per transaction amortises the cost. The guarantee still covers only Kafka reads and writes.',
    },
    {
      q: 'Why do most designs avoid two-phase commit between the database and the message broker?',
      options: [
        'It is not possible in theory',
        'It is slower to write than an outbox table',
        'Brokers don’t support transactions of any kind',
        'It couples the availability of both systems, holds locks across a network round trip, and many brokers don’t support it',
      ],
      answer: 3,
      explain: 'The outbox gets the same atomicity with one local transaction and an asynchronous, retryable relay.',
    },
    {
      q: 'The interviewer asks: "Kafka supports exactly-once. So you don’t need idempotent consumers, right?"',
      options: [
        'Right; with `enable.idempotence=true` no consumer ever sees a duplicate',
        'Kafka’s exactly-once covers reads and writes inside Kafka; once a consumer touches a database or an external API, that side effect must be idempotent itself',
        'Exactly-once only works with one partition',
        'Kafka removed exactly-once support',
      ],
      answer: 1,
      explain: 'Transactions can’t roll back an email or a card charge. End-to-end exactly-once needs idempotent side effects.',
    },
    {
      q: 'The interviewer asks: "What does Kafka’s idempotent producer actually prevent?"',
      options: [
        'Duplicates written to a partition when the producer retries a send, detected by producer id and sequence number',
        'Consumers processing a record twice',
        'The application calling `send` twice for the same event',
        'Duplicates across different topics',
      ],
      answer: 0,
      explain: 'It dedupes producer-side network retries per partition. Duplicate sends by your own code and consumer redelivery are separate problems.',
    },
    {
      q: 'The interviewer asks: "Events can arrive duplicated and out of order. How does the consumer keep the latest state correct?"',
      options: [
        'Sort events by arrival time',
        'Process each event twice to be safe',
        'Store a version with each entity and apply an event only if its version is newer (`WHERE version < :v`)',
        'Use at-most-once delivery',
      ],
      answer: 2,
      explain: 'Version checks drop both duplicates and stale events. Per-key partitioning also keeps one entity’s events in order.',
    },
  ],
}
