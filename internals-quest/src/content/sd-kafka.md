## The problem

A ride-hailing app emits a location update from every active driver every 4 seconds. Several teams want that stream: dispatch matches riders, pricing computes surge, fraud looks for impossible jumps, and analytics stores everything for a data warehouse. Each consumer reads at its own pace, and analytics wants to replay last week after a bug fix.

A classic work queue (see the Queues, async work & the outbox level) deletes a message once one worker acks it. That fits "send this email" but not "many independent readers, replay on demand, millions of events a second". This is the job of an **event log** such as Apache Kafka.

## How it works

Kafka stores each **topic** as an append-only **log**, split into **partitions**. A producer appends a record; the broker gives it the next **offset** in that partition. Records are not deleted when read. They stay until **retention** removes them.

```text
topic: driver-locations (3 partitions)       key = driver_id → hash → partition

 P0 │ 0 │ 1 │ 2 │ 3 │ 4 │ 5 │ 6 │ ◀─ append
 P1 │ 0 │ 1 │ 2 │ 3 │ 4 │ ◀─ append
 P2 │ 0 │ 1 │ 2 │ 3 │ 4 │ 5 │ ◀─ append

consumer group "dispatch"         consumer group "analytics"
 c1 ◀─ P0  (committed offset 6)    a1 ◀─ P0, P1, P2  (committed offsets 2, 1, 3)
 c2 ◀─ P1  (committed offset 4)
 c3 ◀─ P2  (committed offset 5)
```

**Keys and ordering.** The producer hashes the record key to pick a partition, so all updates for `driver_id=42` land in one partition, in order. Kafka guarantees order **within a partition only**. There is no global order across partitions.

**Consumer groups.** Consumers sharing a `group.id` split the partitions: each partition goes to exactly one consumer in the group. Different groups read independently, each with its own offsets. Adding a consumer triggers a **rebalance** that moves partitions around. A group can't usefully have more consumers than partitions; the extras sit idle.

**Offsets.** Each group commits the offset it has processed up to, stored in an internal topic (`__consumer_offsets`). After a crash, the replacement consumer resumes from the last committed offset. Replay means resetting offsets to an earlier point or time. **Consumer lag** is the gap between the newest offset and the committed one, and it is the key health metric.

**Retention and compaction.** Time or size retention deletes old segments (a common default is 7 days). **Log compaction** keeps at least the latest record per key and drops older ones, which turns a topic into a durable table of current state, such as each user's latest profile. A record with a null value (a **tombstone**) deletes the key.

**Replication.** Each partition has a leader and followers on other brokers; the **replication factor** (RF) is usually 3. Followers that are caught up form the **in-sync replica set (ISR)**. With `acks=all` and `min.insync.replicas=2`, a write is acknowledged only once at least two in-sync replicas have it, so losing one broker loses no acknowledged data, and writes keep working.

## Trade-offs

| | Kafka (log) | RabbitMQ / SQS (queue) |
|---|---|---|
| After consumption | Record stays until retention | Message deleted on ack |
| Many independent readers | Yes, one consumer group each | Needs one queue per reader (fan-out exchange, SNS → SQS) |
| Replay | Reset offsets | Gone once acked |
| Ordering | Per partition, by key | Weak, or FIFO with throughput limits |
| Per-message routing, delays, priorities | Limited; build with extra topics | Built in (routing keys, delays, TTLs) |
| Parallelism | Capped by partition count | Add workers freely |
| Throughput | Very high, sequential disk I/O | Lower, per-message bookkeeping |
| Ops cost | Higher: partitions, rebalances, brokers | Lower, especially managed SQS |

Choose Kafka for event streams with several consumers, replay, ordered per-entity processing, or very high throughput. Choose a plain queue for task distribution: jobs, retries, per-message delays and a simple worker pool.

The partition count is the real decision. Too few caps parallelism; too many adds open files, longer failovers and slower rebalances. Adding partitions later changes `hash(key) % partitions`, which breaks per-key ordering for existing keys.

## Numbers worth knowing

Order-of-magnitude, typical figures:

- One partition sustains roughly 10 MB/s of produce on modest hardware; a broker handles hundreds of MB/s.
- **Partition count**: if the topic needs 100 MB/s and one consumer processes 10 MB/s, you need at least 100 / 10 = 10 partitions. Plan for growth, so pick something like 30.
- **Storage**: 50 MB/s × 604,800 s (7 days) = 30.24 TB, × RF 3 ≈ 91 TB of disk.
- **Lag in time**: 1.2 million records of lag ÷ 4,000 records/s of consumer throughput = 300 s, a 5-minute delay.
- End-to-end latency is usually single-digit to tens of milliseconds, driven by producer batching (`linger.ms`) and `acks`.

## In the interview

Say it when you introduce Kafka in a design: "Events go to a Kafka topic keyed by `conversation_id`, so each conversation stays ordered in one partition. Each downstream service is its own consumer group and reads at its own pace. RF 3 with `acks=all` and `min.insync.replicas=2` means a broker loss doesn't drop acknowledged events. 7-day retention lets us replay after a consumer bug."

Follow-ups:

- **"One customer produces 50% of traffic. What happens?"** Their key lands in one partition, which becomes a hot spot and its consumer lags. Salt the key (`customer_id + bucket`) if strict ordering per customer isn't needed, or give that tenant its own topic.
- **"How do you scale consumers?"** Add consumers up to the partition count. Beyond that, add partitions (accepting the reordering during the change) or parallelise inside a consumer per key.
- **"Kafka vs SQS for sending emails?"** SQS: each email is an independent job, needs per-message retries and delays, and nobody replays it.

## Common mistakes

- Claiming Kafka gives global ordering. It is per partition only.
- Running more consumers than partitions and expecting more throughput.
- Using a random or null key when per-entity ordering matters.
- Using Kafka as a delay or priority queue without extra topics.
- Forgetting that adding partitions remaps keys.
- Setting `acks=1` and claiming no data loss; the leader can fail before followers copy the write.

## Where it shows up

- **Design a chat app**: messages published to Kafka partitioned by `conversation_id` for ordered delivery.
- **Design a news feed**: post-created and engagement events drive fan-out and counter aggregation.
- **Design a notification system**: per-channel, per-priority topics plus retry topics and a DLQ.
- **LinkedIn**: built Kafka for activity streams and metrics pipelines.
- **Uber**: streams trip and location events through Kafka to many consumers.
- **Change data capture (Debezium)**: streams database changes into compacted Kafka topics.
