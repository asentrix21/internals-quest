import type { Level } from '../../types.ts'

export const levels: Level[] = [
  {
    id: 'sd-cap',
    track: 'sd',
    module: 'sd-data',
    title: 'CAP & consistency models',
    blurb: 'Say exactly which guarantee each operation needs, and what it costs',
    lesson: [
      'When replicas can’t talk (a **partition**), each operation must either refuse to answer (**C**onsistent) or answer with possibly stale data (**A**vailable).',
      '- **PACELC** adds the everyday case: **E**lse, with no partition, you trade **L**atency against **C**onsistency. That is the trade you make on every request.',
      '- Models, strongest first: **linearizable** (one copy, real-time order), **sequential** (one agreed order, not real time), **causal** (effects never before causes), **eventual** (replicas converge once writes stop).',
      '- Per-client guarantees: **read-your-writes** and **monotonic reads**. They are often all the product needs, and much cheaper than linearizability.',
      '- Quorums: N replicas, write to W, read from R. **R + W > N** makes read and write sets overlap, so a read reaches the latest acknowledged write (sloppy quorums and concurrent writes can still break this).',
    ],
    quizSize: 5,
  },
  {
    id: 'sd-replication',
    track: 'sd',
    module: 'sd-data',
    title: 'Replication patterns',
    blurb: 'Pick leader-follower, multi-leader or leaderless, and survive failover',
    lesson: [
      'Replication keeps copies of the same data on several nodes for availability, read scaling and locality.',
      '- **Leader-follower**: writes go to one leader; followers replay its log (Postgres WAL streaming, MySQL binlog). **Sync** waits for a follower before the ack (no loss, slower); **async** doesn’t (fast, can lose recent writes on failover).',
      '- **Replication lag** causes visible bugs: your own write missing, data going backwards between refreshes, an answer before its question.',
      '- **Multi-leader** (a leader per region) and **leaderless** (Dynamo-style quorums) accept writes in many places, so concurrent writes conflict and must be resolved.',
      '- **Failover** is the risky part: detect the dead leader, promote the most up-to-date follower, and **fence** the old one so you never run two leaders (**split brain**).',
    ],
    quizSize: 5,
  },
  {
    id: 'sd-event-sourcing',
    track: 'sd',
    module: 'sd-data',
    title: 'Event sourcing & CQRS',
    blurb: 'Store what happened, derive what is, and know when not to',
    lesson: [
      'Event sourcing stores **every change as an immutable event** (`FundsDeposited`, `FundsWithdrawn`). Current state is a fold over the events.',
      '- **Projections** (read models) consume the log. Add or rebuild one by replaying from the start.',
      '- **Snapshots** cap replay cost: load the latest snapshot, then apply only the events after it.',
      '- Events live forever, so plan **schema evolution**: add optional fields, version event types, upcast old events on read.',
      '- **CQRS** splits the write model (commands, invariants) from read models (queries), which are usually eventually consistent. Publish events reliably with the **outbox** (see the Queues level).',
      '- It is overkill for plain CRUD that needs no history, audit or replay.',
    ],
    quizSize: 5,
  },
]
