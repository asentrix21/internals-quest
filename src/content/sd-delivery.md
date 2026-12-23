## The problem

A wallet service consumes `payment.settled` events and credits the user's balance. The consumer reads an event, credits $20, and crashes before committing its offset. The replacement consumer resumes from the old offset and reads the same event again. Without care, the user gets $40.

Now flip it: commit the offset first, then crash before crediting. The event is never processed and the user is $20 short. Every messaging system forces this choice, and "exactly-once" is the phrase candidates reach for without saying what it costs. The basics of at-least-once and the outbox are in the Queues, async work & the outbox level; this one goes deeper.

## How it works

There are three delivery semantics, defined by when the consumer records progress relative to doing the work:

- **At-most-once**: commit, then process. A crash loses the message; never a duplicate. Fine for metrics samples or presence pings.
- **At-least-once**: process, then commit. A crash means redelivery; never a loss. The default for anything that matters.
- **Effectively-once**: at-least-once delivery **plus idempotent processing**, so a duplicate has no extra effect. This is what "exactly-once" means in practice.

```text
at-least-once + idempotent consumer

 Kafka ──▶ consumer ──▶ BEGIN
                         INSERT INTO processed_events(event_id) ─┐ unique key:
                         UPDATE wallets SET balance = balance+20 │ duplicate → conflict
                        COMMIT ◀─────────────────────────────────┘ → skip, ack
            commit offset (after DB commit)

 crash before offset commit → event redelivered → INSERT conflicts → no double credit
```

**Idempotent consumers** come in three forms:

1. **Dedup table**: store each `event_id` with a unique constraint, in the **same transaction** as the side effect. The table and the effect can't disagree.
2. **Natural idempotency**: write absolute state (`SET status = 'SHIPPED'`) instead of deltas, or upsert by a business key.
3. **Version checks**: apply an event only if its version is newer than the stored one (`WHERE version < :v`), which also handles out-of-order delivery.

A Redis `SET key NX` with a TTL works as a dedup store when the side effect isn't in your database, but it can't be atomic with that effect, so a crash between them still leaves a gap.

**The producer side.** A producer that times out waiting for an ack retries, and the broker may write the record twice. Kafka's **idempotent producer** (`enable.idempotence=true`, the default in modern clients) attaches a producer id and a per-partition sequence number; the broker drops retried duplicates. That removes duplicates from producer retries in one producer session, not duplicates from your application sending twice.

**Kafka transactions** go one step further for read-process-write pipelines inside Kafka: a consumer reads from topic A, writes results to topic B, and commits its input offsets, all in one atomic transaction. Downstream consumers with `isolation.level=read_committed` see either all of it or none. This is the "exactly-once semantics" in Kafka Streams. It covers Kafka-to-Kafka only.

**Why end-to-end exactly-once needs idempotent side effects.** The moment a consumer calls something outside the transaction (a payment gateway, an email provider, another service's database), Kafka can't roll that back. If the consumer charges a card and crashes before committing, the event comes back and the card is charged again. The only fix is to make the side effect idempotent: pass an idempotency key derived from `event_id` to the gateway, or record it in the same database transaction.

**The outbox, producer side.** To publish an event if and only if a database change commits, write the event to an `outbox` table in the same transaction, and let a relay (polling or CDC) publish it. The relay can crash after publishing and before marking the row sent, so it publishes **at least once**. Give every event a stable `event_id` so consumers can dedupe.

## Trade-offs

| Semantics | How | Gives up | Use for |
|---|---|---|---|
| At-most-once | Commit before processing | Messages on crash | Telemetry, presence, lossy-tolerant metrics |
| At-least-once | Commit after processing | Duplicates | Default; with idempotent consumers |
| Effectively-once (dedup) | At-least-once + dedup key in same transaction | Storage and a write per event | Money, inventory, anything counted |
| Kafka transactions | Transactional producer + `read_committed` | Latency, throughput, Kafka-only scope | Stream processing, Kafka to Kafka |

Two-phase commit across the broker and the database is the textbook alternative. It is rarely chosen: it couples availability of both systems and many brokers don't support it.

## Numbers worth knowing

- **Duplicates after a crash**: a consumer committing offsets every 5 s at 2,000 events/s can redeliver up to 5 × 2,000 = 10,000 events. Smaller commit intervals cost more commits; they don't remove duplicates.
- **Dedup store size**: 1,000 events/s × 86,400 s = 86.4 million keys per day. At about 50 bytes each, 86.4M × 50 B ≈ 4.3 GB for a 24-hour window. Keep the window longer than the longest redelivery or replay you expect.
- **Outbox latency**: polling every 500 ms adds about 250 ms on average and up to 500 ms; CDC from the write-ahead log is usually lower.
- Kafka transactions add a commit round trip per transaction, so batch many records per transaction to amortise it.

## In the interview

When you put a queue in a design, say: "Delivery is at-least-once, so every consumer is idempotent. Each event has an `event_id`; the consumer records it in a processed-events table in the same transaction as its write. Producers use the outbox pattern so we never publish an event for a rolled-back change. For the payment call, the event id becomes the gateway's idempotency key."

Follow-ups:

- **"Doesn't Kafka have exactly-once?"** For Kafka-to-Kafka processing, yes, through idempotent producers and transactions. Once you touch an external system, you need idempotent side effects.
- **"How long do you keep dedup keys?"** Longer than the maximum redelivery window: retention period if you might replay, otherwise retries plus a margin. Expire them with a TTL or partition the table by day.
- **"What about ordering?"** Duplicates can also arrive out of order. Version checks reject stale updates; per-key partitioning keeps a single entity in order.

## Common mistakes

- Promising exactly-once delivery across services without saying how side effects are deduplicated.
- Storing the dedup key in a different system or transaction from the side effect.
- Committing the offset before the work, then calling it at-least-once.
- Generating a new event id on each retry, which defeats dedup.
- Assuming Kafka transactions cover a database write or an HTTP call.
- Treating delta updates (`balance + 20`) as safe to replay.

## Where it shows up

- **Design a notification system**: `SET dedup:… NX` before calling the provider so a rebalance doesn't send twice.
- **Design a chat app**: `clientMsgId` makes sends idempotent across reconnects.
- **Design a news feed**: likes as idempotent set membership, so a retried like is still one like.
- **Kafka Streams**: exactly-once processing via transactions.
- **Stripe**: idempotency keys on API requests make retries safe.
- **Debezium**: CDC-based outbox relay.
