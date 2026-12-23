import type { Drill } from '../drills.ts'

export const drill: Drill = {
  id: 'news-feed',
  module: 'sd-cases',
  title: 'Design a news feed',
  brief:
    'Design the home timeline of a service like Twitter or Instagram: users follow other users, post text and photos, and open a feed of recent, ranked posts from the people they follow. The feed must load fast for hundreds of millions of people, including those who follow accounts with tens of millions of followers.',
  steps: [
    {
      title: 'Clarify requirements',
      minutes: 5,
      prompt: 'List the functional and non-functional requirements you would agree with the interviewer. Is the feed chronological or ranked, and how fresh must it be?',
      hints: [
        'Is it fine if a new post shows up in followers\' feeds 10 seconds later?',
        'Which is more frequent: posting or reading the feed?',
        'Are there accounts with 100 million followers?',
      ],
      model: `**Functional**
- Users **post** (text, up to a few images or a video) and **follow** other users (one-way, like Twitter).
- The **home feed** shows posts from followed accounts, **ranked** (relevance first, recency strongly weighted), with infinite scroll.
- **Likes and comment counts** shown on each post.

**Non-functional**
- **Reads dominate**: people open the feed far more often than they post.
- **Fast feed loads**: p99 under ~300 ms for the first page.
- **Eventual consistency is fine**: a new post may take seconds to reach followers. A deleted post must disappear quickly though.
- **Highly skewed graph**: most users have a few hundred followers; some have **100M+**. The design must not fall over when they post.
- **Highly available**: a stale feed beats an error page.

**Out of scope**, said out loud: search, the explore/recommendations tab, ads insertion (mention it slots into ranking), direct messages.`,
    },
    {
      title: 'Estimate the scale',
      minutes: 5,
      prompt: 'Assume 300 million daily active users who open the feed 10 times a day, 50 million new posts a day, and 200 followers on average. Estimate feed reads per second, posts per second, feed-entry writes if you push every post to every follower, cache size, and post and media storage.',
      hints: [
        'A day is 86,400 seconds.',
        'Fan-out on write multiplies posts by followers.',
        'A feed cache only needs post ids, not whole posts.',
      ],
      model: `- **Feed reads:** 300M × 10 = **3 billion a day**. 3B / 86,400 s ≈ **35,000 per second**; peak ~3× ≈ **100k/s**.
- **Posts:** 50M / 86,400 s ≈ **600 per second**; peak ~1.5k/s. Reads outnumber posts about 60 to 1.
- **Fan-out on write:** 50M posts × 200 followers = **10 billion feed inserts a day** ≈ 10B / 86,400 ≈ **116k inserts per second**. Heavy but spread evenly, so a sharded cache can absorb it.
- **The celebrity problem:** one post from a 100M-follower account is **100M inserts**. At ~1M inserts/s of spare capacity that is **100 seconds**, and such accounts post several times a day. This number is what forces the hybrid design.
- **Pull instead:** building the feed on read means querying ~200 followed accounts per load: 200 × 35k/s ≈ **7 million queries per second**. That's why pure pull is too expensive at this read rate.
- **Feed cache:** keep the newest **200 entries** per active user. A Redis sorted-set entry costs ~100 bytes with overhead: 200 × 100 B = 20 KB per user; 300M × 20 KB = **6 TB**. About 60 nodes at 100 GB each: large but ordinary.
- **Post metadata:** ~1 KB per post: 50M × 1 KB = **50 GB a day**, ≈ **18 TB a year**.
- **Media:** if 20% of posts have a 500 KB photo: 10M × 500 KB = **5 TB a day** before resized variants. Object storage plus a CDN.

Takeaway to say out loud: *read-heavy, with a skewed follow graph; precompute feeds for the many, and handle the few huge accounts differently*.`,
    },
    {
      title: 'Define the API',
      minutes: 4,
      prompt: 'Write the endpoints for posting, following, liking and reading the feed. How does pagination work when new posts keep arriving at the top?',
      hints: [
        'What goes wrong with ?page=2 when five new posts arrive between requests?',
        'What does the feed response include, and what does the client fetch separately?',
      ],
      model: `\`\`\`http
POST /v1/posts                      { "text": "…", "mediaKeys": ["…"] }   → 201 { "postId": "1823…" }
POST /v1/media/uploads              → 201 { "mediaKey": "…", "uploadUrl": "<presigned URL>" }
POST /v1/users/{id}/follow          → 204
DELETE /v1/users/{id}/follow        → 204
POST /v1/posts/{id}/like            → 204   (idempotent: liking twice is still one like)

GET /v1/feed?limit=20&cursor=eyJzIjoi…
→ 200 { "items": [ { "postId": "…", "author": { … }, "text": "…", "media": [ { "url": "https://cdn…" } ],
                     "likeCount": 1204, "likedByMe": false } ],
        "nextCursor": "eyJzIjoi…" }
\`\`\`

- **Cursor, not offset.** With offsets, new posts at the top shift everything down and page 2 repeats items from page 1. A cursor encodes **where the last page ended** (the last post id, or a position in a ranked snapshot), so the next page starts exactly after it.
- The cursor is **opaque** (base64 of server state) so we can change what's inside without breaking clients.
- The feed response is **hydrated**: author names, media CDN URLs and counts come back in one call, so the client doesn't make 20 follow-up requests.`,
    },
    {
      title: 'Design the data model',
      minutes: 4,
      prompt: 'What do you store, where, and keyed by what? Cover posts, the follow graph, the per-user feed and counters.',
      hints: [
        'You need both "who do I follow" and "who follows me". Is that one table or two?',
        'If post ids are time-ordered, what can the feed sort by?',
        'A viral post gets 100k likes a second. Is that one row?',
      ],
      model: `\`\`\`sql
-- Posts: sharded by post_id (MySQL shards or Cassandra). Snowflake ids: 64-bit, time-ordered.
posts(post_id bigint primary key, author_id bigint, text text, media_keys list<text>, created_at timestamp, deleted boolean)
user_posts(author_id, post_id, primary key ((author_id), post_id)) with clustering order by (post_id desc)

-- Follow graph, stored both ways, each partitioned by its first column
following(follower_id, followee_id, created_at, primary key ((follower_id), followee_id))
followers(followee_id, follower_id, created_at, primary key ((followee_id), follower_id))

-- Feed cache: Redis sorted set per user, newest 200 entries
--   key  feed:{userId}   member = postId   score = postId (time-ordered) or rank score
\`\`\`

- **Snowflake ids** (timestamp + machine + sequence) are unique without coordination and **sort by time**, so the feed can sort by id and the cursor can be an id.
- **Two follow tables**: fan-out needs "all followers of X" (\`followers\`), and pull or rebuild needs "everyone X follows" (\`following\`). Writing two rows per follow is cheap and saves a full scan.
- **The feed stores ids only.** Post bodies live once in the posts store and a cache; copying them into 200 followers' feeds would make every edit or delete touch 200+ places.
- **Counters live apart** from the post row (a \`post_counters\` table or Redis hash). Likes update far more often than posts change, and they don't need the same consistency.`,
    },
    {
      title: 'Building the feed',
      minutes: 7,
      prompt: 'Compare fan-out on write and fan-out on read, then design the hybrid. Where does ranking happen, and how do you rank without making the feed slow?',
      hints: [
        'Who pays the cost of a post in each model: the author or the readers?',
        'How many celebrities does a typical user follow?',
        'Ranking 500 candidates with a model takes time. What can you precompute?',
      ],
      model: `| | Fan-out on write (push) | Fan-out on read (pull) |
|---|---|---|
| On post | Insert the post id into every follower's feed | Nothing beyond storing the post |
| On read | Read one precomputed list | Query everyone you follow, merge, sort |
| Read latency | Very low | High (200 queries per load) |
| Write cost | Followers × posts (116k/s here) | None |
| Breaks on | Celebrities (100M inserts per post) | High read rate (7M queries/s here) |
| Wasted work | Feeds of users who never log in | None |

**Hybrid**
- **Normal authors** (say under ~100k followers): **push**. A fan-out worker reads the post event from Kafka, pages through the author's \`followers\`, and does \`ZADD feed:{follower}\` then trims to 200 entries. Skip followers inactive for 30+ days; their feeds get rebuilt when they return.
- **Celebrities** (over the threshold): **don't fan out**. At read time, merge the user's precomputed feed with the recent posts of the celebrities they follow (read from \`user_posts\`, which is heavily cached because millions read it). A typical user follows a handful of celebrities, so the read adds a few cache lookups, not 200 queries.
- The threshold is a tuning knob, not a law. Pick it so fan-out lag stays under a few seconds.

**Ranking**, as a pipeline on read:
1. **Candidates:** ~500 post ids from the precomputed feed plus celebrity posts.
2. **Features:** batch-fetch what the model needs (author affinity, post age, engagement so far, media type). Expensive features, like affinity scores, are **precomputed offline** and cached per user.
3. **Score** with a lightweight model (e.g. gradient-boosted trees), then **re-rank** for diversity (no five posts in a row from one author) and remove posts that were deleted, blocked or already seen.
4. **Hydrate** the top 20: batch-get posts, authors and counters from cache.
- Ranking is why the cursor is a **snapshot**: store the ranked list for this session in Redis for ~10 minutes and let the cursor be a position in it. Otherwise re-ranking between pages would reshuffle and repeat posts.`,
    },
    {
      title: 'Draw the high-level design',
      minutes: 8,
      prompt: 'Sketch the components and walk through two paths: a normal user posting a photo, and a user opening their feed.',
      hints: [
        'Which path is synchronous for the user, and which runs in the background?',
        'Where do celebrity posts enter the read path?',
      ],
      model: `\`\`\`text
 clients ─▶ CDN (media) ◀── object storage (S3, resized variants)
    │
    ▼
 load balancer ─▶ API servers (stateless)
                    │                         │
          post path │                         │ feed path
                    ▼                         ▼
             post service               feed service
              │       │                   │      │      │
              ▼       ▼                   ▼      ▼      ▼
         posts DB   Kafka: post-created  feed   ranking  post / user / counter
       (+ cache)        │               cache   service      caches
                        ▼              (Redis)    │
                 fan-out workers ──ZADD──▶ │       ▼
                   │                      │    feature store
                   ▼                      │
              followers graph             └─ merge celebrity posts (user_posts cache)

 likes ─▶ Kafka: engagement ─▶ counter aggregator ─▶ counters (Redis + DB)
\`\`\`

- **Post a photo:** the app uploads bytes straight to S3 with a presigned URL; a worker makes thumbnails. The app then calls \`POST /posts\` with the media key. The post service writes the post, returns 201, and publishes \`post-created\`. Fan-out workers push the id into followers' feeds in the background, seconds later. The author never waits for fan-out.
- **Open the feed:** the feed service reads \`feed:{userId}\` (or rebuilds it from \`following\` if missing), merges recent celebrity posts, asks the ranking service to score candidates, snapshots the ranked list, hydrates the first 20 from caches, and returns them with a cursor. Media loads from the CDN.
- Everything on the request path is **cache reads**. The databases sit behind caches and mainly serve misses and background jobs.`,
    },
    {
      title: 'Deep dives',
      minutes: 8,
      prompt: 'Pick the areas most likely to break at scale: hot keys, counters, deletes and privacy, cache loss, and fan-out lag. Explain how you handle each.',
      hints: [
        'A celebrity post is read by 10 million people in a minute. Where does that load land?',
        'Do you need an exact like count on screen?',
        'A user blocks someone, or a post is deleted after fan-out already happened.',
      ],
      model: `- **Hot keys:** a celebrity's post object and \`user_posts\` list are read by millions at once, and all of that lands on one cache shard. Fix it with a small **in-process cache** on feed servers (a few seconds' TTL), **replicating** hot keys across several cache nodes (\`post:123#1…#8\`, pick one at random), and **request coalescing** so a miss triggers one fetch, not thousands.
- **Counters:** a viral post can get 100k likes a second, and one database row can't take that. Likes go to Kafka as events; an aggregator sums them per post per second and applies **one increment** to the counter. Shown counts are slightly behind and rounded ("1.2M"), which nobody minds. \`likedByMe\` comes from a per-user like set, which is what must be exact.
- **Deletes and privacy:** fan-out already copied the id into many feeds, so don't chase it. **Filter at read time**: hydration drops deleted posts, and ranking drops blocked or muted authors. Because feeds hold only ids, a delete is one write to the post row plus a cache invalidation.
- **Losing the feed cache:** feeds are derived data. A missing \`feed:{userId}\` is rebuilt by pulling recent posts from the people the user follows (the pull path), once, then cached. Losing a whole Redis node means a burst of rebuilds, so rate-limit rebuilds and serve a slightly worse feed (recent posts from top followed accounts) while they run.
- **Fan-out lag:** monitor the time from \`post-created\` to the last \`ZADD\`. If an author with 90k followers posts during a spike, lag grows; partition fan-out work by follower id so many workers share one big author, and lower the celebrity threshold under load.
- **New follow / unfollow:** on follow, backfill a few recent posts from that author into the feed; on unfollow, filter at read time and let entries age out.`,
    },
    {
      title: 'Trade-offs and wrap-up',
      minutes: 4,
      prompt: 'Summarise your design in four sentences, then name the main trade-offs and what you would change at 10× the users.',
      hints: [
        'What does the hybrid cost in complexity?',
        'What did you give up by storing only ids in the feed?',
      ],
      model: `**Summary:** posts are stored once with time-ordered Snowflake ids, and media goes through object storage and a CDN. For normal authors, a Kafka-driven fan-out pushes post ids into each active follower's Redis feed; celebrities are not fanned out and are merged in at read time. The feed service ranks a few hundred candidates with precomputed features, snapshots the result, hydrates the top page from caches, and pages with an opaque cursor. Counters are aggregated from an event stream, and deletes and blocks are filtered at read time.

**Trade-offs:**
- **Hybrid fan-out** gives fast reads and bounded writes, but two code paths and a threshold to tune.
- **Ids only in feeds** makes deletes and edits cheap, at the cost of a hydration step on every read.
- **Eventual consistency**: a post reaches followers seconds later and counts lag slightly, in exchange for a feed that stays up and fast.
- **Ranked snapshot cursors** keep pages consistent, but a user who scrolls for an hour sees a slightly stale ordering.
- **Skipping inactive users** saves most fan-out writes, but their first feed load after a break is slower.

**At 10×:** run the read path in several regions with local feed caches (cross-region replication of post events is fine at seconds of lag); move ranking candidates and features into a dedicated low-latency store; tier feeds so only very active users keep a full precomputed feed in memory; and push more hot content to the CDN edge.`,
    },
  ],
  rubric: [
    'Asked about ranked vs chronological, freshness and the follower distribution before designing',
    'Estimated feed reads per second, posts per second and fan-out inserts per second, with the arithmetic shown',
    'Used the numbers to show why pure push breaks for celebrities and pure pull breaks for reads',
    'Used cursor-based pagination and explained why offsets break',
    'Stored feeds as post ids, with time-ordered ids, and kept post bodies in one place',
    'Stored the follow graph in both directions',
    'Designed the hybrid: push for normal authors, merge celebrity posts at read time',
    'Skipped or deferred fan-out for inactive users',
    'Described a ranking stage (candidates, features, scoring, hydration) that stays within the latency budget',
    'Kept media on object storage and a CDN, uploaded directly by the client',
    'Handled hot keys and high-rate counters without a single hot row',
    'Handled deletes, blocks and cache loss, then closed with trade-offs and scaling',
  ],
}
