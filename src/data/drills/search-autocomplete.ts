import type { Drill } from '../drills.ts'

export const drill: Drill = {
  id: 'search-autocomplete',
  module: 'sd-cases',
  title: 'Design search autocomplete',
  brief:
    'Design the typeahead box of a large search engine: as the user types, show the 10 most popular queries that start with what they have typed so far. Suggestions must appear fast enough to feel instant on every keystroke, reflect what people search for (including news breaking today), and never show offensive or legally removed queries.',
  steps: [
    {
      title: 'Clarify requirements',
      minutes: 5,
      prompt: 'List the functional and non-functional requirements you would agree with the interviewer. What exactly is ranked, how fresh must it be, and what latency counts as "instant"?',
      hints: [
        'Prefix match only, or also typo tolerance and words in the middle?',
        'Personalised suggestions, or the same for everyone?',
        'If suggestions are an hour out of date, does anyone notice?',
      ],
      model: `**Functional**
- For each prefix the user types, return up to **10 suggestions** that **start with** the prefix, ranked by popularity.
- Popularity is based on **recent search counts** with older searches weighted less, plus a fast path so a query trending in the last hour can appear.
- Remove **offensive, dangerous and legally removed** queries, with removals effective within minutes.
- English first, lowercase-insensitive; design so other languages and scripts can be added.

**Non-functional**
- **Latency:** suggestions should appear within about **100 ms** of a keystroke; server-side p99 around **10 ms**.
- **High availability, graceful failure:** if autocomplete is down, the search box still works without suggestions. It must never block searching.
- **Freshness:** the main index can be hours old; trending queries within about 15 minutes.
- **Read-heavy:** every keystroke reads; writes are the offline rebuild.

**Out of scope**, said out loud: spelling correction and fuzzy match, personalised history (we can merge it on the client later), ranking the actual search results.`,
    },
    {
      title: 'Estimate the scale',
      minutes: 5,
      prompt: 'Assume 1 billion searches a day, about 20 characters typed per search, and that the client sends a request every few keystrokes. Estimate requests per second at peak, the size of the suggestion index, and the volume of query logs.',
      hints: [
        'Not every keystroke becomes a request: debouncing and caching cut it down.',
        'How many prefixes does one 20-character query create?',
        'Store query ids and scores per prefix, not full strings, and see what that does to the size.',
      ],
      model: `- **Requests:** 20 characters per search, with debouncing about **6 requests per search**. 1B × 6 = 6B requests a day; 6B / 86,400 ≈ **70,000 per second** on average. Peak at about 2×: **~140,000/s**.
- **Distinct queries kept:** most queries are rare (typos, one-offs). Keep the top **100 million** queries by decayed count. Strings: 100M × ~20 bytes = **2 GB**.
- **Prefixes:** each query has at most 20 prefixes, so at most 100M × 20 = **2 billion** prefix entries; shared prefixes ("how to …") bring it down. Assume about **1 billion distinct prefixes**.
- **Index size:** per prefix, a top-10 list of (4-byte query id, 4-byte score) = 80 bytes, plus the key and overhead ≈ **128 bytes**. 1B × 128 B = **128 GB**. That fits in RAM across a handful of machines.
- **Short prefixes are tiny and hot:** with 37 symbols (a–z, 0–9, space) there are 37³ ≈ **50,000** prefixes of 3 characters. They take a large share of the traffic and are perfect to cache at the edge.
- **Serving capacity:** an in-memory lookup is microseconds; assume a conservative 20,000 requests/s per node including network overhead. If browser and CDN caches absorb about half, origin peak is 140k × 0.5 = **70,000/s**, about 4 nodes' worth. Run 4 shards × 3 replicas = 12 nodes, with room to spare.
- **Query logs:** 1B searches × ~100 bytes (query, time, locale, coarse region) = **100 GB a day**. A batch job over a week of logs reads ~700 GB: routine for Spark.

**Latency budget** (keystroke to suggestions on screen), about **100 ms**:

| Part | Budget |
|---|---|
| Client debounce (waits only while the user is typing fast) | ~50 ms |
| Network round trip to the nearest edge or region | ~30 ms |
| Server lookup and response | ~10 ms |
| Render | ~10 ms |

50 + 30 + 10 + 10 = 100 ms. The server's share is small, so the design must be **one in-memory lookup per request**: no database, no scan.

Takeaway to say out loud: *a read-only, in-memory key lookup at ~140k/s, fed by an offline pipeline; the hard parts are precomputing top-k, caching and freshness*.`,
    },
    {
      title: 'Define the API',
      minutes: 4,
      prompt: 'Write the suggestion endpoint, its caching headers, and what the client does to avoid wasted or out-of-order requests.',
      hints: [
        'Which responses can a CDN cache, and for how long?',
        'The user types "ca", then "cat". The "ca" response arrives last. What should the UI show?',
        'Where do the search logs that feed the ranking come from?',
      ],
      model: `\`\`\`http
GET /v1/suggest?q=how%20to%20m&lang=en&limit=10
→ 200
Cache-Control: public, max-age=300
{ "q": "how to m", "suggestions": ["how to make pancakes", "how to meditate", "…"] }
→ 200 { "suggestions": [] }    # unknown prefix, also cacheable
→ 429 if a client floods the endpoint
\`\`\`

- **One GET, cacheable:** the response depends only on \`(q, lang)\`, so browsers and the CDN can cache it for a few minutes. Normalise \`q\` before using it as a cache key (lowercase, trim, collapse spaces) so "How To M" and "how to m" share an entry.
- **Client behaviour:**
  - **Debounce** about 50 ms so fast typists send fewer requests.
  - **Cancel** the in-flight request when a new keystroke arrives (\`AbortController\`), and **drop responses whose \`q\` is not the current text**, so a slow "ca" never overwrites "cat".
  - **Keep a small local cache** per prefix. If "ca" returned fewer than 10 suggestions, "cat" results are a subset: filter locally with no request.
- **Logging:** the autocomplete API logs nothing for ranking. The **search** endpoint logs the final submitted query (and whether a suggestion was clicked) to Kafka; that is what the pipeline counts. Counting every prefix request would rank half-typed words.`,
    },
    {
      title: 'Design the data model',
      minutes: 4,
      prompt: 'What does the offline pipeline store, and what does the serving tier store? Which store fits each?',
      hints: [
        'The serving data changes only when a new build is published.',
        'What is the one lookup a request has to make?',
        'You need to remove a query within minutes without waiting for a rebuild.',
      ],
      model: `**Offline (batch, columnar files in object storage)**
\`\`\`sql
search_log(ts, query_normalised, lang, region, clicked_suggestion)     -- raw, partitioned by day
query_counts(lang, query, day, count)                                   -- daily aggregate
query_scores(lang, query, score, build_id)                              -- decayed score, top 100M per lang
\`\`\`

**Online (in memory on serving nodes, built offline)**
\`\`\`text
prefix_index:   (lang, prefix)  →  [ (query_id, score) × 10 ]     ~128 GB, sharded by prefix range
query_strings:  query_id        →  "how to make pancakes"          ~2 GB, on every node
denylist:       query_id / pattern set                             small, pushed in near real time
\`\`\`

- The online index is **read-only** and replaced as a whole per build: no locks, no in-place updates, trivially replicated. Each build is a set of immutable files tagged with a \`build_id\`; nodes load a new build next to the old one and switch atomically.
- Storing **query ids** in the top-k lists instead of strings keeps each list at ~80 bytes; the string table is small enough to copy to every node.
- The **denylist** is separate and applied at serve time, so a removal takes effect when the denylist is pushed (minutes), not at the next rebuild. Removed queries are also dropped from the next build.
- Why not a general database or search engine? A key-value lookup in RAM is microseconds; Elasticsearch's completion suggester works, but adds milliseconds and operational weight for features (fuzzy match, filters) we've scoped out.`,
    },
    {
      title: 'Trie vs prefix index, and top-k',
      minutes: 7,
      prompt: 'Compare a trie searched at request time, a trie with top-k cached at each node, and a flat prefix → top-k map. How do you compute the top 10 for every prefix, and how do you score queries?',
      hints: [
        'What does a trie lookup for the prefix "a" cost if you have to search the whole subtree?',
        'Top-k for a node can be built from the top-k of its children.',
        'A query searched a million times last year and never since: should it beat today\'s news?',
      ],
      model: `| Structure | Lookup cost | Memory | Updates | Verdict |
|---|---|---|---|---|
| **Trie, search subtree per request** | O(p) to find the node, then visit the whole subtree and keep the best 10 | Smallest | Easy | Far too slow for short prefixes: the subtree under "a" has millions of queries |
| **Trie with top-k cached at each node** | O(p) walk, then read the cached list | Trie nodes + 10 entries each | Changing one count updates lists on the path to the root | Good, but pointer-heavy and awkward to shard |
| **Flat map: prefix → top-k** | One hash lookup, O(1) after hashing the prefix | Key strings duplicated (~128 GB total) | Rebuilt offline | **Chosen**: simplest to serve, shard and replicate |
| **Search engine (edge n-grams)** | Index lookup plus scoring, milliseconds | Large | Incremental | Use when you need fuzzy match or filters |

**Recommend:** build a trie **offline**, compute top-k per node there, then **flatten** it into the prefix → top-k map that the serving tier loads. The trie is the algorithm; the map is the serving format.

**Computing top-k for every prefix** (in the batch job):
- Insert all 100M scored queries into a trie. Each query's own score sits at its terminal node.
- Post-order traversal: a node's top-10 = the best 10 among its own query (if any) and its children's top-10 lists. Merging small lists with a size-10 min-heap is O(children × 10 × log 10) per node. The whole build is linear in the number of nodes.
- Cap prefix length at about **20 characters**. For longer prefixes, the server takes the 20-character list and filters it by the full prefix; long prefixes are rare and specific.
- The batch can be distributed: partition queries by their first two characters, build each sub-trie on a separate worker, and compute the few top-level prefixes ("a", "b", …) from the workers' outputs.

**Scoring**
- Use **exponentially decayed counts**: score = Σ count(day) × 0.5^(age in days / 7), a one-week half-life. Last year's spike fades; steady favourites stay.
- Add a **trending boost** from a streaming job (next step), so today's news can appear before the next batch.
- Apply filters before ranking: denylist, minimum count (privacy: a query searched by only a handful of people may contain personal data and must never be suggested), and normalisation.`,
    },
    {
      title: 'Draw the high-level design',
      minutes: 8,
      prompt: 'Sketch the components and walk through two paths: a keystroke turning into suggestions, and a day of searches turning into a new index.',
      hints: [
        'How many hops does a keystroke make before it hits memory?',
        'How does a new build reach the serving nodes without a moment of downtime?',
        'Where does the trending path join the batch path?',
      ],
      model: `\`\`\`text
  READ PATH (per keystroke)
  browser (debounce, local cache) ─▶ CDN edge (cache per normalised prefix, ~5 min)
                                          │ miss
                                          ▼
                                   suggest service (stateless)
                                   │   routes by prefix range
                                   ▼
                     index shard 1..4 (3 replicas each, all in RAM)
                     + query_strings + denylist + trending overlay
                                   │
                                   ▼  top 10 (merge trending, drop denylisted)

  WRITE PATH (offline)
  search service ─▶ Kafka: searches ─┬─▶ object storage (raw logs by day)
                                     │        │ daily / hourly
                                     │        ▼
                                     │   Spark: normalise, filter, count, decay,
                                     │   build trie, top-k per prefix, flatten
                                     │        │
                                     │        ▼
                                     │   build artifacts (build_id) ─▶ serving nodes
                                     │                                 load, verify, switch
                                     └─▶ stream job (Flink): counts per 5-min window
                                              ─▶ trending overlay (small, pushed every few minutes)
\`\`\`

- **Keystroke:** the browser checks its local cache, then the CDN. On a miss, the suggest service looks up which shard owns the prefix range, reads the top-10 list from that shard's memory, merges in any trending queries for the prefix, drops denylisted ones, maps ids to strings and returns. One network hop inside the data centre, one memory lookup.
- **Rebuild:** logs land in object storage through Kafka. A batch job recomputes scores and the prefix index, writes immutable files tagged with a \`build_id\`, and runs checks (size within a few percent of the last build, known prefixes present). Serving nodes download it, load it beside the current one, and switch with an atomic pointer swap; replicas roll one at a time. A bad build is rolled back by switching the pointer back.
- **Trending:** a streaming job counts searches in 5-minute windows and flags queries growing much faster than their baseline. Their prefixes go into a small overlay map that every node merges at read time. The next batch absorbs them normally.
- Everything on the read path is stateless or read-only, so it scales by adding replicas.`,
    },
    {
      title: 'Deep dives',
      minutes: 8,
      prompt: 'Pick the areas most likely to break in production: caching per prefix, sharding and hot prefixes, freshness and trending, content filtering and privacy, and failure handling.',
      hints: [
        'Does sharding by first letter give you even shards?',
        'A query is reported as defamatory. How fast can it disappear, and from where?',
        'Personalised suggestions and a shared CDN cache do not mix. Why?',
      ],
      model: `- **Caching per prefix:** three layers. The **browser** keeps recent prefixes for the session; the **CDN** caches each normalised \`(lang, prefix)\` for about 5 minutes, which absorbs the very hot short prefixes; the **serving nodes** are themselves an in-memory index, so there is no separate cache tier to invalidate. A 5-minute CDN TTL bounds how long a removed query can linger at the edge; for urgent legal removals, also **purge** the affected prefixes from the CDN.
- **Sharding:** split by **prefix range chosen by traffic**, not one shard per letter: "s" and "c" are far bigger and busier than "x" or "q". The build job writes a small range map (e.g. \`[a, ca) → shard 1\`, \`[ca, ho) → shard 2\` …) that the suggest service loads with the build. Each shard is replicated 3× across zones. Hot single prefixes ("w", "how to") are served from the CDN almost entirely.
- **Freshness:** the batch index is hours old by design; the trending overlay covers breaking events within minutes. Guard the trending path: require a minimum number of distinct users per query before it can trend, so a script can't push a query into everyone's suggestions.
- **Filtering and privacy:** filter at three points: before counting (normalise, drop queries with emails or phone numbers), in the build (denylist, minimum count), and at serve time (the live denylist). Serve-time filtering means a removal is effective as soon as the denylist reaches the nodes, without waiting for a rebuild.
- **Personalisation (if asked):** personalised suggestions can't share a public CDN entry. Keep the public response cacheable and merge the user's own recent searches **on the client**, or call a separate per-user endpoint that is not CDN-cached.
- **Failure handling:** if a shard's replicas are all down, return an empty list for its prefixes, fast; the UI hides the box. Clients use a short timeout (about 150 ms) and never block typing or submitting the search. A failed or suspicious build never goes live because the old build keeps serving until the new one passes checks.
- **Multiple languages:** separate indexes per language (the key includes \`lang\`), with Unicode normalisation (NFKC, case folding) so equivalent strings share a prefix.`,
    },
    {
      title: 'Trade-offs and wrap-up',
      minutes: 4,
      prompt: 'Summarise your design in four sentences, then name the main trade-offs and what you would change at 10× the traffic or with personalisation.',
      hints: [
        'What did you give up by precomputing everything?',
        'Where does staleness show up, and how did you bound it?',
      ],
      model: `**Summary:** an offline pipeline counts submitted searches with time decay, filters them, builds a trie, computes the top 10 per prefix and flattens it into an immutable prefix → top-k map. Serving nodes hold that map in memory, sharded by traffic-balanced prefix ranges and replicated, so each request is one memory lookup. Browsers and a CDN cache responses per normalised prefix, which takes most of the load off the origin. A streaming job adds trending queries within minutes, and a live denylist removes bad queries at serve time.

**Trade-offs:**
- **Precomputed top-k** gives microsecond lookups and simple scaling, at the cost of a large index and suggestions that are hours old outside the trending overlay.
- **Flat prefix map over a live trie** wastes memory on duplicated keys but is far easier to shard, replicate and swap atomically.
- **CDN caching** cuts origin load by about half but means a removal can linger up to the TTL unless purged.
- **Prefix match only**: no typo tolerance; a search engine index would add it at a latency cost.

**At 10×:** more replicas per shard and more edge caching (traffic grows, the index does not grow 10×). With personalisation: keep the shared index for the public top-k, add a small per-user history store keyed by user id, and blend the two on the client or in a non-cached personal endpoint. For many languages, build and deploy indexes per language so each can be sized and rebuilt independently.`,
    },
  ],
  rubric: [
    'Clarified ranking, freshness, latency target and filtering before designing',
    'Estimated peak requests per second, with debouncing and caching factored in',
    'Sized the index from the number of prefixes and the top-k entry size, and showed it fits in memory',
    'Gave a latency budget and concluded the server must do one in-memory lookup',
    'Defined a cacheable GET endpoint, and handled debounce, cancellation and out-of-order responses on the client',
    'Compared searching a trie at request time with precomputed top-k per prefix',
    'Explained how top-k per prefix is computed (bottom-up merge in the trie)',
    'Built the index offline from search logs, with time-decayed scores',
    'Shipped new builds as immutable artifacts with an atomic swap and rollback',
    'Added a trending path for freshness, with protection against manipulation',
    'Cached per normalised prefix at the browser and CDN, and sharded by traffic-balanced prefix ranges',
    'Filtered offensive, removed and private queries, including a serve-time denylist',
    'Failed gracefully: search works with no suggestions if autocomplete is down',
  ],
}
