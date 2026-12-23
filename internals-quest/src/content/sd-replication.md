## The problem

Your Postgres primary serves an online store. Reads grow to 40,000 a second and one machine can't keep up. Worse, if that machine's disk dies, the store is down until someone restores last night's backup, and every order since then is gone.

Replication fixes both: copies of the data on other machines take read load and stand ready to take over. But a copy is always a little behind, and that delay leaks into the product: a customer updates their address, reloads, and sees the old one. And taking over is harder than it sounds: if two machines both think they are the primary, they accept conflicting writes.

## How it works

**Leader-follower** (also called primary-replica) is the default. All writes go to the leader. It writes them to its log (the WAL in Postgres, the binlog in MySQL) and streams that log to followers, which replay it.

```text
              writes                    reads
  app ──────────────────▶ [ leader ] ◀──────── app (needs fresh data)
                             │ WAL stream
              ┌──────────────┼──────────────┐
              ▼ sync ack     ▼ async        ▼ async
        [ follower AZ-b ] [ follower AZ-c ] [ follower other region ]
              ▲               ▲                 ▲
              └──── reads ────┴──── reads ──────┘   (may be behind)
```

- **Synchronous**: the leader waits for a follower to confirm before acknowledging the commit. No acknowledged write is lost if the leader dies. Each commit pays a round trip, and if that follower is down, commits stall.
- **Asynchronous**: the leader acknowledges right away. Fast, but writes still in flight are lost on failover.
- **Semi-synchronous**: one follower (usually in another availability zone) is synchronous, the rest async. This is the common production setting.

**Replication lag** is how far behind a follower is. Usually milliseconds; under load, seconds or minutes. It causes three classic bugs:

| Bug | What the user sees | Fix |
|---|---|---|
| Missing your own write | Saved settings revert on reload | Read-your-writes: read from the leader for a short window, or until the replica passes the write's log position |
| Time going backwards | A comment appears, then vanishes | Monotonic reads: pin each user to one replica |
| Effect before cause | A reply shows before its question | Consistent prefix: keep related writes in one partition, or track causal dependencies |

**Multi-leader**: each region has its own leader and replicates to the others asynchronously. Writes are local and fast, and a region can keep working when cut off. The cost is **write conflicts**: two regions edit the same row. You resolve them with last-write-wins (loses data), a merge function, or CRDTs (data types designed to merge automatically).

**Leaderless** (Dynamo, Cassandra): the client writes to several replicas and reads from several, using quorums (see the CAP & consistency models level). No failover step, because there is no leader. Stale replicas are fixed by **read repair** (a read notices an old copy and updates it) and **anti-entropy** (background comparison using Merkle trees).

**Failover** in a leader-follower system:

1. **Detect**: the leader misses heartbeats for longer than a timeout.
2. **Elect**: pick the follower with the most of the log. A consensus service (etcd, ZooKeeper) or the database's own orchestrator makes sure only one is chosen.
3. **Reroute**: point clients at the new leader (DNS, a proxy, or a service registry).
4. **Fence**: make sure the old leader can't accept writes. Give each leader an **epoch number** and have storage reject writes from an old epoch, or cut its power (STONITH: "shoot the other node in the head").

Skip step 4 and you get **split brain**: two leaders, both accepting writes, and no clean way to merge them.

## Trade-offs

| Pattern | Writes | Conflicts | Failover | Wins when |
|---|---|---|---|---|
| Single leader, async | Fast; one place | None | Can lose recent writes | Read-heavy apps in one region |
| Single leader, semi-sync | +1–2 ms | None | No acknowledged loss | The default for transactional data |
| Multi-leader | Local in every region | Yes, must resolve | Per region | Global apps where users mostly edit their own data |
| Leaderless | Any replica | Yes, per key | None needed | Very high write availability; simple key-value data |

## Numbers worth knowing

Typical, order of magnitude:

- Healthy async lag in one region: **under 100 ms**. Cross-region: **70–200 ms** of network alone, plus apply time.
- Sync replica in another AZ: about **1–2 ms** added per commit. In another region: **70 ms or more** per commit, which is why cross-region copies are usually async.
- **Data lost on async failover = write rate × lag.** At 2,000 writes/s and 500 ms lag: 2,000 × 0.5 = **1,000 acknowledged writes** gone.
- **Lag backlog** after a burst: if the leader writes 20k rows/s for 10 minutes and a follower applies 15k rows/s, the backlog is 5k × 600 = **3 million rows**. Once writes drop to 5k/s, it drains at 10k rows/s: **300 s**.
- Failure-detection timeouts are usually **10–30 seconds**. Shorter timeouts cause false failovers during GC pauses or load spikes.

## In the interview

When you add read replicas, say the lag out loud and handle it. In 30 seconds: "Writes go to one leader with a synchronous standby in a second AZ, so we lose nothing on failover. Reads go to async replicas. Right after a user writes, their reads go to the leader for a few seconds so they see their change. Failover is automatic through the orchestrator, and the old leader is fenced by epoch."

Follow-ups:

- **"What if the sync standby dies?"** Commits would block. Either name several candidate standbys (Postgres allows "any 1 of these 2"), or fall back to async and page someone, accepting a short window of possible loss.
- **"Why not multi-leader everywhere?"** Conflicts. For orders and payments, one leader is much simpler to reason about. Multi-leader fits data owned by one user at a time.
- **"How do you fail over without split brain?"** One elector via consensus, epochs on every write, and the storage layer rejects stale epochs.

## Common mistakes

- Adding read replicas and never mentioning lag or read-your-writes.
- Saying async replication is "durable" without stating the loss window.
- Describing failover as "the replica takes over" with no detection, election or fencing.
- Choosing multi-leader for data that needs a single order, like account balances.
- Setting a very short failure timeout and causing failover storms under load.

## Where it shows up

- **Design a URL shortener**: read replicas take cache misses; lag is harmless because links never change.
- **Design a news feed**: follower replicas serve timelines; a few seconds of lag is invisible.
- **Design a chat app**: messages for one conversation go through one partition leader to keep order.
- **Design file storage**: metadata uses a leader with a sync standby; blobs are replicated or erasure-coded across zones.
- **Postgres / MySQL**: streaming replication with sync or async standbys.
- **Cassandra / DynamoDB**: leaderless or per-partition replication with quorums.
- **CouchDB and offline-first apps**: multi-leader, with every device acting as a leader.
