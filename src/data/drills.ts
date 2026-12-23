// System design drills: a 45-minute interview, one step at a time. For each step
// you write your answer first, then compare with the model answer, then mark
// yourself against the rubric at the end.
import { drill as notificationSystem } from './drills/notification-system.ts'
import { drill as chat } from './drills/chat.ts'
import { drill as newsFeed } from './drills/news-feed.ts'
import { drill as fileStorage } from './drills/file-storage.ts'
import { drill as searchAutocomplete } from './drills/search-autocomplete.ts'

export interface DrillStep {
  title: string
  minutes: number
  prompt: string
  hints: string[]
  model: string // markdown
}

export interface Drill {
  id: string
  module: string
  title: string
  brief: string
  steps: DrillStep[]
  rubric: string[]
}

export const DRILLS: Drill[] = [
  {
    id: 'url-shortener',
    module: 'sd-cases',
    title: 'Design a URL shortener',
    brief:
      'Design a service like bit.ly: users submit a long URL and get a short link; anyone opening the short link is redirected to the original.',
    steps: [
      {
        title: 'Clarify requirements',
        minutes: 5,
        prompt: 'List the functional and non-functional requirements you would agree with the interviewer before designing anything.',
        hints: ['Custom aliases? Expiry? Analytics?', 'Which matters more here: read latency or write latency?', 'What happens if two people shorten the same URL?'],
        model: `**Functional**
- Create a short link for a long URL; optional custom alias and expiry.
- Redirect \`GET /{code}\` to the long URL.
- Basic click counts per link (nice to have).

**Non-functional**
- **Reads dominate**: links are created once and opened many times, so assume about 100 reads per write.
- **Redirects must be fast** (p99 well under 100 ms) and **highly available**: a broken link is the product failing.
- Codes must be **unique** and should be **hard to guess** (people shorten private documents).
- Eventual consistency is fine for analytics, but a code must never point to two URLs.

**Out of scope**, said out loud: user accounts UI, link editing, spam reporting workflows.`,
      },
      {
        title: 'Estimate the scale',
        minutes: 5,
        prompt: 'Assume 100 million new links a month. Estimate writes per second, reads per second, storage for 5 years, and how long the code needs to be.',
        hints: ['A month is about 2.6 million seconds.', 'How many characters does base62 give you per position?', 'Plan for 2–3× peak over average.'],
        model: `- **Writes:** 100M / 2.6M s ≈ **40 per second** (peak maybe 100–150/s).
- **Reads:** at 100:1, ≈ **4,000 per second** (peak ~10–15k/s).
- **Storage:** 100M × 12 months × 5 years = **6 billion links**. At ~500 bytes each (URL, code, owner, dates) that's **~3 TB**: one big database or a few shards, nothing exotic.
- **Code length:** base62 (a–z, A–Z, 0–9). 62⁶ ≈ 57 billion and 62⁷ ≈ 3.5 trillion. **7 characters** gives plenty of room, and sparse use of the space makes codes hard to guess.
- **Cache:** if 20% of links get 80% of the traffic, caching the hot set (a few hundred million entries at most, usually far fewer active) in memory is realistic.

Takeaway to say out loud: *this is a read-heavy, latency-sensitive key-value lookup*.`,
      },
      {
        title: 'Define the API',
        minutes: 4,
        prompt: 'Write the endpoints, their inputs and outputs, and which HTTP redirect status you return.',
        hints: ['301 or 302: what does each mean for caching and analytics?', 'What does the create call return on a duplicate custom alias?'],
        model: `\`\`\`http
POST /api/links
{ "url": "https://…", "alias": "spring-sale", "expiresAt": "2027-06-01" }   # alias, expiresAt optional
→ 201 { "code": "aZ3k9Qp", "shortUrl": "https://sho.rt/aZ3k9Qp" }
→ 409 if the alias is taken, 400 if the URL is invalid, 429 if rate limited

GET /{code}
→ 302 Location: https://…   (404 if unknown, 410 if expired)
\`\`\`

- **302 (temporary)** makes every click reach us, so we can count it and can still expire or disable a link. **301 (permanent)** lets browsers cache the redirect: less load, but no analytics and no take-backs. Pick 302 and say why.
- Accept an **idempotency key** on create so client retries don't make two links.`,
      },
      {
        title: 'Design the data model',
        minutes: 4,
        prompt: 'What do you store, what is the primary key, and which kind of database fits?',
        hints: ['What is the one query that has to be fast?', 'Do you need joins or transactions across links?'],
        model: `\`\`\`sql
links(
  code        varchar(10) primary key,   -- the lookup key
  long_url    text not null,
  owner_id    bigint,
  created_at  timestamp not null,
  expires_at  timestamp null
)
\`\`\`

- The hot query is **get by primary key**. No joins, no cross-row transactions.
- So either works: **Postgres/MySQL** (simple, fine at 3 TB with sharding later) or a **key-value store** like DynamoDB or Cassandra (built-in partitioning by key). Say which you'd pick and why: e.g. "Postgres to start, partitioned by code hash when it outgrows one node."
- Click analytics go in a **separate store**, never in this table (no write per redirect on the hot row).`,
      },
      {
        title: 'Generate unique codes',
        minutes: 7,
        prompt: 'How do you create a 7-character code that is unique, without a slow check on every write? Compare at least two approaches.',
        hints: ['Hash the URL and take a prefix?', 'A global counter encoded in base62?', 'What if each server reserves a block of numbers?'],
        model: `| Approach | How | Problems |
|---|---|---|
| **Hash the URL** | MD5/SHA-256 → base62 → first 7 chars | Collisions need a check-and-retry; the same URL always gets the same code (maybe fine, maybe a privacy leak) |
| **Random code** | 7 random base62 chars, insert with "only if absent" | Collisions become more likely as the table fills; each retry is a DB round trip |
| **Counter + base62** | A global counter, encoded in base62 | Unique by construction; but a single counter is a bottleneck, and sequential codes are guessable |
| **Range allocation** ✅ | A coordinator (a DB row or ZooKeeper) hands each app server a block, e.g. 1M ids; the server counts through it in memory | No collisions, no per-write coordination; a crashed server just wastes the rest of its block |

Recommend **range allocation**, and make codes non-sequential by passing the id through a reversible scramble (e.g. multiply by a large number that shares no factor with 62⁷, so odd and not a multiple of 31, modulo 62⁷; or a small Feistel cipher) before base62 encoding. Custom aliases go through a conditional insert (\`INSERT … ON CONFLICT DO NOTHING\`) and return 409 when taken.`,
      },
      {
        title: 'Draw the high-level design',
        minutes: 8,
        prompt: 'Sketch the components and walk through both the create path and the redirect path.',
        hints: ['Where does the cache sit?', 'Which parts are stateless?', 'What does the redirect path touch when the cache hits?'],
        model: `\`\`\`text
client ─▶ CDN / load balancer ─▶ app servers (stateless, many)
                                     │        │
                         ┌───────────┘        └─────────────┐
                         ▼                                  ▼
                  Redis cache (code → URL)          id-range coordinator
                         │ miss                             (hands out blocks)
                         ▼
                  links database (sharded by code, read replicas)

  redirect ──▶ emit click event ─▶ Kafka ─▶ stream job ─▶ analytics store
\`\`\`

- **Create:** validate the URL → take the next id from the local block → scramble + base62 → insert → return the short URL. Optionally warm the cache.
- **Redirect:** look up \`code\` in Redis → on a miss, read a replica and fill the cache → check expiry → **302**. Publish a click event **asynchronously**; never make the redirect wait for analytics.
- App servers hold no state except their id block, so they scale horizontally behind the load balancer.`,
      },
      {
        title: 'Deep dives',
        minutes: 8,
        prompt: 'Pick the three areas most likely to break at scale and explain how you handle each.',
        hints: ['A link goes viral: what gets hot?', 'Expired links: delete them when?', 'Someone scripts a million creates.'],
        model: `- **Caching:** read-through cache with an LRU policy and a TTL. A viral link becomes a **hot key**: keep it in the app servers' local memory for a few seconds, or replicate it across cache nodes. A cache miss storm after a restart is handled by request coalescing (one DB read per key).
- **Database scaling:** shard by **hash of the code** so load spreads evenly; read replicas take the cache misses. Replica lag is harmless here because links are immutable once created.
- **Analytics:** the redirect only publishes an event (Kafka). A stream job aggregates counts per link per minute. That keeps redirect latency flat no matter how busy analytics is.
- **Expiry:** check \`expires_at\` on read (lazy) and return 410; a nightly job deletes old rows in batches. Codes are never reused.
- **Abuse and security:** rate-limit creation per user and IP (token bucket), check URLs against a malware/phishing list, and never let a redirect target our own internal hosts.`,
      },
      {
        title: 'Trade-offs and wrap-up',
        minutes: 4,
        prompt: 'Summarise your design in four sentences, then name the main trade-offs and what you would change at 10× the traffic.',
        hints: ['Say what you chose and what you gave up.', 'Where is the first bottleneck now?'],
        model: `**Summary:** a stateless app tier creates codes from pre-allocated id ranges, scrambled and base62-encoded into 7 characters. Links live in a key-value-shaped table sharded by code, fronted by Redis. Redirects are 302s served from cache, with clicks streamed asynchronously to an analytics store. Expiry is checked on read and cleaned up in batches.

**Trade-offs:** 302 costs more traffic than 301 but keeps analytics and control; range allocation wastes ids on crashes but removes per-write coordination; eventual consistency for analytics in exchange for fast redirects.

**At 10×:** push hot links to the CDN edge with short TTLs, add cache nodes and shards, and run the stack in several regions with the read path served locally (writes can stay in one region, since creation is rare).`,
      },
    ],
    rubric: [
      'Asked about scale, read/write ratio and features before designing',
      'Estimated QPS and storage, and chose a code length from the numbers',
      'Defined create and redirect APIs, and justified 302 vs 301',
      'Picked a data store based on the access pattern (lookup by key)',
      'Compared at least two ways to generate unique codes',
      'Chose a collision-free approach and addressed guessable codes',
      'Put a cache on the redirect path and explained misses',
      'Kept analytics off the redirect path (async events)',
      'Covered sharding or replication for the database',
      'Handled expiry, abuse or rate limiting',
      'Closed with trade-offs and what changes at 10× scale',
    ],
  },
  notificationSystem,
  chat,
  newsFeed,
  fileStorage,
  searchAutocomplete,
]
