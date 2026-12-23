## The problem

You run a booking site with copies of the database in Virginia and Frankfurt. The transatlantic link drops for 40 seconds. A customer in Frankfurt tries to book seat 14C, which someone in Virginia booked two seconds ago, but Frankfurt hasn't heard about it yet.

Frankfurt has two choices. It can **refuse** the booking until it can reach Virginia (consistent, but unavailable for that user). Or it can **accept** it and sort out the double booking later (available, but the two sides disagree). No amount of engineering removes this choice while the link is down. That is the CAP theorem.

Most of the time the link is fine, and a quieter version of the same trade applies on every request: wait for the other region to confirm (slow, correct) or answer from the local copy (fast, maybe stale).

## How it works

**CAP** says that during a network **P**artition, a replicated system must give up either **C**onsistency (here meaning linearizability) or **A**vailability (every live node answers). Partitions aren't optional on real networks, so the real question is what each operation does when one happens.

**PACELC** extends it: if **P**artitioned, choose **A** or **C**; **E**lse choose **L**atency or **C**onsistency. A Dynamo-style store is PA/EL. Spanner is PC/EC: it pays latency for consistency all the time.

Consistency models, strongest first:

| Model | Promise | Example of a violation it prevents |
|---|---|---|
| Linearizable | Behaves like one copy; once a write is acknowledged, every later read sees it | Two clerks see different balances at the same moment |
| Sequential | Everyone sees the same order of operations, though not necessarily real-time order | Two readers disagree on which of two posts came first |
| Causal | If B depends on A, nobody sees B without A | A reply visible before its question |
| Read-your-writes | You always see your own writes | You save your bio, reload, and the old one is back |
| Monotonic reads | You never see time go backwards | A comment appears, then vanishes on refresh |
| Eventual | Replicas converge once writes stop | (prevents nothing in the meantime) |

Read-your-writes and monotonic reads are **per-client** guarantees. They are cheap and usually enough for user-facing pages.

**Quorums** are how leaderless stores tune this. With N replicas, a write waits for W acks and a read asks R replicas and takes the newest version:

```text
            write (W = 2)                    read (R = 2)
client ──▶ [A] ✓   [B] ✓   [C] ✗      client ──▶ [A]     [B] ✓   [C] ✓
             └── new value on A, B               B has the new value
                                                 overlap: R + W = 4 > N = 3
```

Because R + W > N, any read set and any write set share at least one replica, so the read sees the latest acknowledged write. With R = W = 1 you get speed and availability, but reads can miss writes.

Overlap is necessary, not sufficient. **Sloppy quorums** (writing to stand-in nodes during a failure), two concurrent writes, or a write that reached only some nodes before failing can still produce stale or conflicting reads. True linearizability needs read repair before returning, or a consensus protocol such as Raft or Paxos.

## Trade-offs

| Choice | You get | You give up | Wins for |
|---|---|---|---|
| CP (consensus, single leader) | One truth, invariants like uniqueness | Availability on the minority side; cross-replica latency on writes | Money, inventory, seat claims, usernames, locks |
| AP (leaderless or multi-leader) | Always accepts writes, low latency | Conflicts to merge; stale reads | Carts, likes, presence, session data, metrics |
| Per-client guarantees on AP | A sane UI for the writer | Global agreement | Profiles, settings, feeds |

Mix them: one system can run strong writes for checkout and eventual reads for the catalogue.

## Numbers worth knowing

Order-of-magnitude figures, typical for cloud setups:

- Same availability zone round trip: **~0.5 ms**. Cross-AZ in one region: **~1–2 ms**. US East to Europe: **~70–90 ms**. US to Asia: **~150–200 ms**.
- A consensus write needs at least one round trip to a majority. Three replicas in three regions 70 ms apart: the leader plus its nearest peer form a majority, so **≥ 70 ms per write**. Keep the majority in one region (three AZs) and it drops to about **2 ms**.
- Quorum availability, assuming independent failures and 99% uptime per replica: N = 3, W = 2 gives 0.99³ + 3 × 0.99² × 0.01 ≈ **99.97%**. N = 5, W = 3 gives about **99.999%**. Real failures are correlated (same rack, same deploy), so treat these as ceilings.
- Fault tolerance of a majority quorum: N = 3 survives **1** failure, N = 5 survives **2**.

## In the interview

Bring it up when you introduce a second copy of data (a replica, a cache, a second region). In 30 seconds: "Most of this can be eventually consistent. The one invariant that can't is X, so that write goes through a single leader with a conditional update. Everything else reads from replicas, and the user who wrote something reads their own write from the leader for a few seconds."

Follow-ups:

- **"What happens to checkout during a region split?"** The region without a majority rejects orders and shows a retry message; browsing keeps working from local replicas. We chose that because overselling costs more than a minute of lost orders.
- **"Why not make everything strongly consistent?"** Latency and availability. Every strong read pays a coordination round trip, and a partition takes the minority side down. We pay that only where a stale value causes harm.
- **"How do you get read-your-writes on replicas?"** Store the write's log position (LSN) in the session; read from a replica only once it has applied that position, otherwise read the leader.

## Common mistakes

- Saying "we pick CA". There is no CA on a network that can partition.
- Treating "consistency" in CAP as the C in ACID. CAP's C is linearizability; ACID's C is about invariants inside one database.
- Making the whole system strongly consistent instead of naming the one or two operations that need it.
- Claiming R + W > N gives linearizability with no caveats.
- Using last-write-wins on wall-clock timestamps for data where a lost update matters.

## Where it shows up

- **Design a URL shortener**: links are immutable, so replica lag is harmless and reads stay eventually consistent.
- **Design a chat app**: per-conversation ordering and read-your-writes matter more than global order.
- **Design a news feed**: eventual consistency is the right default; nobody notices a post arriving two seconds late.
- **Design file storage**: metadata commits need a strong, versioned write; file content is immutable and safe to cache anywhere.
- **Amazon Dynamo / Cassandra**: AP with tunable N, R, W.
- **Google Spanner**: externally consistent (linearizable) transactions using TrueTime, paying commit latency.
- **ZooKeeper / etcd**: CP stores used for leader election and locks.
