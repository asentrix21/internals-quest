## The problem

A digital wallet keeps a `balances` table: one row per account, updated in place. A customer disputes a charge from three weeks ago. Support asks: what was the balance before and after, and which request changed it? The table can't say. It only knows the balance **now**. Every update erased the one before it.

Meanwhile the analytics team wants spending per merchant category, the fraud team wants a feed of every movement in real time, and the mobile app wants a fast "recent activity" list. Each wants a different shape of the same facts.

Event sourcing turns this around: store the facts (what happened), and derive every shape you need (what is) from them.

## How it works

Each change is an **event**: an immutable record in the past tense, appended to a **stream** per aggregate (here, per account).

```text
stream account-42
 v1  AccountOpened     { currency: "EUR" }
 v2  FundsDeposited    { amountMinor: 10000 }
 v3  FundsWithdrawn    { amountMinor: 2500 }
 v4  FundsWithdrawn    { amountMinor: 1000 }      balance = fold(events) = 6500
```

**Commands** (`Withdraw 30 EUR`) are checked against current state, then turned into events. To handle a command: load the stream, fold it into state, check the invariant (enough funds?), append the new event with **optimistic concurrency** (`expectedVersion = 4`). If someone else appended first, the append fails and the command retries against the new state.

**Projections** subscribe to the log and build read models:

```text
                  commands                         queries
  client ──▶ [ command handler ] ──append──▶ [ event store ] 
                   │ load + check               │  (ordered log)
                   └────────────────────────────┤
                       ┌────────────────────────┼─────────────────────┐
                       ▼                        ▼                     ▼
              [ balances view ]      [ activity list view ]   [ fraud stream ]
               (Postgres table)        (Elasticsearch)          (Kafka topic)
                       ▲                        ▲
  client ──── queries ─┴────────────────────────┘
```

That split is **CQRS** (Command Query Responsibility Segregation): the write model enforces rules, the read models answer queries. Read models are usually **eventually consistent**: they trail the log by milliseconds to seconds.

**Snapshots** stop replay cost from growing forever. Every N events, save the folded state with its version. Loading becomes: read the latest snapshot, apply the events after it.

**Schema evolution**: events are permanent, so code must read every version ever written.
- Add fields as optional with defaults.
- For a breaking change, write a new event type or version (`PaymentCaptured.v2`) and **upcast** old events on read: a small function converts v1 to v2 before handlers see it.
- Never edit stored events in place.

**Publishing reliably**: if the event store and the message broker are separate systems, use the **transactional outbox** or change data capture so an event can't be stored without being published (the basics are in the Queues, async work & the outbox level). Projections must be **idempotent**: store the last applied position in the same transaction as the read-model update, and skip anything at or below it.

## Trade-offs

| Approach | You get | You pay | Use when |
|---|---|---|---|
| CRUD, current state only | Simple, one model, strong reads | No history; one shape for every query | Most services |
| CRUD + audit table | Who changed what | Audit can drift from the real write | Admin data, compliance light |
| CQRS without event sourcing | Read models shaped per query | Async read models to run | Heavy or varied read patterns |
| Event sourcing + CQRS | Full history, replay, time travel, new views over old data | Versioned events, projections, snapshots, eventual reads, a team that knows the pattern | Ledgers, orders, workflows, anything audited |

It is **overkill** when the domain is plain CRUD, nobody asks "how did we get here?", and there is one obvious way to read the data.

## Numbers worth knowing

Order-of-magnitude estimates; plug in your own rates.

- **Storage**: 10 million events a day × 500 bytes = 5 GB a day; × 365 ≈ **1.8 TB a year** before replication. Appends are sequential writes, among the cheapest operations a database does.
- **Replay time**: 2 billion events at 50,000 events/s = 40,000 s ≈ **11 hours**. Build a new projection beside the old one and switch when it catches up.
- **Snapshot interval**: with a snapshot every 100 events, a load applies at most 99 events after the snapshot. An aggregate with 10,050 events applies 50.
- **Projection lag** in a healthy system: **tens to hundreds of milliseconds**. Alert on it like replication lag.

## In the interview

Raise it when the requirements include audit, "as of" queries, undo, or several very different read patterns. In 30 seconds: "Orders are event sourced: every state change is an appended event with optimistic concurrency per order. Projections build the order list, the warehouse view and analytics. They lag by under a second, so the confirmation page reads the command's result rather than the projection."

Follow-ups:

- **"How do you delete personal data?"** Keep personal data out of events where possible and reference it by id. Otherwise **crypto-shred**: encrypt per-user fields with a per-user key stored elsewhere, and delete the key.
- **"A projection has a bug. Now what?"** Fix the code, build a new projection from offset zero next to the old one, compare, then switch reads over.
- **"Isn't this slow to read?"** Reads never touch the event log; they hit projections built for each query. Only command handling loads a stream, and snapshots keep that short.

## Common mistakes

- Event sourcing the whole system, including CRUD settings screens, instead of the one domain that needs history.
- Naming events as commands or CRUD (`UpdateOrder`) instead of facts (`OrderShipped`).
- Checking invariants in a projection, which is too late; check them on the write side with a versioned append.
- Forgetting that read models lag, and showing a user a page that is missing what they did.
- No plan for event versioning, so the first breaking change blocks every replay.
- Writing to the database and the broker separately, with no outbox.

## Where it shows up

- **Design a notification system**: the delivery log is an append-only record of status events per message.
- **Design a chat app**: messages are an append-only log per conversation; read models build inboxes and unread counts.
- **Design file storage**: each namespace keeps a journal of file changes that clients replay from a cursor to sync.
- **Design a news feed**: posts are events fanned out into precomputed timelines, a projection by another name.
- **Banking ledgers and accounting**: double-entry bookkeeping is event sourcing on paper.
- **Git**: commits are immutable events; the working tree is a projection.
- **EventStoreDB / Axon**: purpose-built event stores with per-stream optimistic concurrency.
