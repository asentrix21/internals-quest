import type { Level } from '../../types.ts'

export const levels: Level[] = [
  {
    id: 'sd-kafka',
    track: 'sd',
    module: 'sd-async',
    title: 'Kafka & event streaming',
    blurb: 'Partitions, offsets and consumer groups, and when a log beats a queue',
    lesson: [
      'Kafka is an append-only **log**: records stay until retention removes them, so many readers can consume and replay.',
      '- A **topic** is split into **partitions**; the record key picks the partition, and order holds **within a partition only**.',
      '- Each **consumer group** tracks its own **offsets**; one partition goes to one consumer in a group, so partitions cap parallelism.',
      '- **Retention** deletes by time or size; **compaction** keeps the latest record per key.',
      '- Durability: replication factor 3, `acks=all`, `min.insync.replicas=2` survives one broker loss.',
    ],
    quizSize: 5,
  },
  {
    id: 'sd-delivery',
    track: 'sd',
    module: 'sd-async',
    title: 'Delivery guarantees: at-least-once & exactly-once',
    blurb: 'Process every message once in effect, even when it arrives twice',
    lesson: [
      'Delivery semantics depend on when the consumer records progress relative to the work.',
      '- **At-most-once**: commit, then process; may lose. **At-least-once**: process, then commit; may duplicate.',
      '- **Effectively-once** = at-least-once + an **idempotent consumer**: dedup by `event_id` in the **same transaction** as the side effect.',
      '- Kafka’s **idempotent producer** and **transactions** give exactly-once for Kafka-to-Kafka pipelines only.',
      '- Any external side effect (charge, email, HTTP call) must be idempotent itself, for example via an idempotency key derived from the event id.',
    ],
    quizSize: 5,
  },
]
