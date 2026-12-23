import type { Question } from '../../types.ts'

// Quiz questions for sd-scale, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'sd-load-balancers': [
    {
      q: 'You need `/api/*` to go to the API fleet and `/images/*` to go to an image service, on one domain. Which load balancer?',
      options: ['An L4 load balancer', 'An L7 (HTTP) load balancer', 'DNS round robin', 'A TCP proxy with sticky sessions'],
      answer: 1,
      explain: 'Only an L7 balancer reads the HTTP path. L4 sees IPs and ports, not URLs.',
    },
    {
      q: 'Most requests take 5 ms, but some report requests take 10 s. Round robin leaves a few servers buried. Which algorithm helps most?',
      options: ['Random', 'Round robin with more servers', 'Least outstanding requests (or least connections)', 'Hash by client IP'],
      answer: 2,
      explain: 'Round robin counts requests, not work. Sending new work to the server with the fewest in-flight requests routes around the busy ones.',
    },
    {
      q: 'Each server’s health check runs `SELECT 1` against the shared database. The database has a 20-second blip. What happens?',
      options: [
        'Only the database fails; the servers keep serving cached pages',
        'Every server fails its check at once, so the LB can pull the whole pool and take the site down over a dependency blip',
        'The LB retries the database for you',
        'Nothing; health checks ignore dependencies',
      ],
      answer: 1,
      explain: 'Health checks should answer “can this process serve?” If every instance shares a dependency in its check, one blip empties the pool. Many LBs fail open when all targets are unhealthy, but don’t rely on it.',
    },
    {
      q: 'Peak load is 120,000 requests/s. One server can handle 2,000 requests/s, and you run servers at 50% to leave headroom. How many servers?',
      options: ['About 1,200', 'About 12', 'About 12,000', 'About 120'],
      answer: 3,
      explain: '2,000 × 50% = 1,000 requests/s per server. 120,000 / 1,000 = 120 servers. Spread them across at least 2–3 zones.',
    },
    {
      q: 'A chat system holds 1 million concurrent WebSocket connections. Each gateway server holds 50,000. How many gateways at minimum?',
      options: ['200', '2', '20', '2,000'],
      answer: 2,
      explain: '1,000,000 / 50,000 = 20. Add spares so losing one gateway (50k reconnects) doesn’t overload the rest.',
    },
    {
      q: '10 backends share 5,000 requests/s evenly. One dies. Health checks run every 10 s and need 3 failures to mark it down. With no retries, roughly how many requests fail?',
      options: ['About 1,500', 'About 15,000', 'About 150,000', 'About 150'],
      answer: 1,
      explain: 'The dead backend gets 5,000 / 10 = 500 requests/s for about 3 × 10 s = 30 s: 500 × 30 = 15,000. Passive health checks (eject after errors) and a retry on another backend shrink this.',
    },
    {
      q: 'You add sticky sessions so each user’s in-memory session stays on one server. What do you give up?',
      options: [
        'TLS termination',
        'Even load (heavy users pile onto one server), and sessions are lost when that server dies or is deployed',
        'The ability to use HTTP/2',
        'Health checks',
      ],
      answer: 1,
      explain: 'Stickiness turns servers back into pets. Store sessions in Redis or a signed cookie and any server can take any request.',
    },
    {
      q: 'The interviewer asks: “Your load balancer is a single box. What if it dies?”',
      options: [
        'Restart it quickly; LBs rarely fail',
        'Run an active-passive pair sharing a floating IP (or a managed multi-zone LB), and put several LB addresses behind DNS',
        'Have clients connect straight to app servers when it is down',
        'Add more app servers',
      ],
      answer: 1,
      explain: 'Remove the single point of failure at every layer. Cloud LBs are already a redundant fleet across zones; on-premises you use pairs with VRRP/keepalived.',
    },
    {
      q: 'Each app server keeps a large local cache of user data. You want a user’s requests to land on the same server, and adding a server shouldn’t reshuffle everyone. Which routing?',
      options: ['Round robin', 'Least connections', 'Consistent hashing on user id', '`hash(user_id) % N` across the servers'],
      answer: 2,
      explain: 'Consistent hashing moves only about 1/N of users when a server joins. With `% N`, going from 10 to 11 servers remaps about 10/11 ≈ 91% of them and empties every cache.',
    },
    {
      q: 'You deploy by replacing servers. Users see errors as each old server is removed mid-request. What is missing?',
      options: ['Connection draining (deregistration delay): stop sending new requests, let in-flight ones finish, then stop the server', 'A longer DNS TTL', 'Sticky sessions', 'A larger instance size'],
      answer: 0,
      explain: 'Draining takes the server out of rotation first and waits for in-flight requests (often 30–300 s), so nothing is cut off.',
    },
    {
      q: 'Why might you choose an L4 load balancer over L7 for millions of long-lived TCP connections?',
      options: [
        'L4 can route on URL path',
        'L4 forwards packets without parsing HTTP, so it handles far more connections per box at lower latency and cost',
        'L4 terminates TLS and inspects cookies',
        'L4 is the only kind that supports health checks',
      ],
      answer: 1,
      explain: 'Long-lived sockets (chat, games, MQTT) need throughput and connection count, not HTTP routing. Do the smart routing inside the gateway instead.',
    },
    {
      q: 'Your L7 load balancer retries failed requests on another backend. A slow downstream makes 30% of requests time out. What is the risk?',
      options: [
        'Retries multiply load on a struggling system and can turn a slowdown into an outage (a retry storm)',
        'Retries make responses smaller',
        'The LB starts using L4 mode',
        'Health checks stop working',
      ],
      answer: 0,
      explain: 'Cap retries (one, with a retry budget), retry only idempotent requests, and use timeouts and circuit breakers. Retrying a `POST` can also double the work.',
    },
    {
      q: 'Client-side load balancing (each service instance holds the list of healthy peers and picks one) instead of a central LB. What do you trade?',
      options: [
        'You lose the ability to encrypt traffic',
        'You remove a network hop and a central bottleneck, but every client needs service discovery and balancing logic',
        'You can no longer scale past 10 servers',
        'You must use UDP',
      ],
      answer: 1,
      explain: 'gRPC clients and service meshes often do this. It is faster and has no central box to fail, but the logic lives in every client or sidecar.',
    },
    {
      q: 'The interviewer asks: “How does round robin behave when one server is a bigger machine than the rest?”',
      options: [
        'It sends it the same share as the others, so use weighted round robin (or least-load) to give it more',
        'It automatically detects the bigger machine',
        'It sends it all the traffic',
        'It removes it from the pool',
      ],
      answer: 0,
      explain: 'Plain round robin ignores capacity. Weights proportional to capacity, or a load-aware algorithm, fix it.',
    },
    {
      q: 'Users in Europe and Asia should hit their nearest region, and a whole region can fail. What sits in front of the regional load balancers?',
      options: [
        'Another L7 load balancer in one region',
        'Global load balancing: GeoDNS or anycast that routes to the nearest healthy region',
        'A sticky session cookie',
        'A bigger single load balancer',
      ],
      answer: 1,
      explain: 'One global entry point in a single region would bring back the single point of failure. DNS or anycast steering with health checks fails a region over.',
    },
  ],
  'sd-cdn': [
    {
      q: 'Your marketing team appends `?utm_source=…` with hundreds of values to links. The CDN hit ratio drops from 95% to 40%. Why, and the fix?',
      options: [
        'The CDN treats each query string as a separate object; exclude tracking params from the cache key',
        'UTM params disable HTTPS; switch to HTTP',
        'The origin is slow; add more origin servers',
        'TTLs are too long; shorten them',
      ],
      answer: 0,
      explain: 'Same page, hundreds of cache keys, so each variant misses separately. Normalise the key to the params that change the response.',
    },
    {
      q: 'You deploy a new `app.js`, but users keep getting the old one for hours. What is the robust fix?',
      options: [
        'Set a 10-second TTL on all assets',
        'Publish content-hashed names like `app.3f9a1c.js` with a long `max-age` and `immutable`; keep the HTML’s TTL short',
        'Ask users to clear their browser cache',
        'Disable the CDN during deploys',
      ],
      answer: 1,
      explain: 'A new file gets a new URL, so no cache anywhere can serve the old one for it. Only the small HTML page that references it needs a short TTL.',
    },
    {
      q: 'A page includes the logged-in user’s name. After adding a CDN, users see **other** users’ names. What went wrong?',
      options: [
        'The CDN’s TLS certificate is shared',
        'The response was cacheable at the edge; it should send `Cache-Control: private` or `no-store`',
        'DNS is pointing at the wrong POP',
        'The origin shield merged two requests',
      ],
      answer: 1,
      explain: 'The CDN cached the first user’s page and served it to everyone with the same cache key. Personalised responses must never be shared-cacheable.',
    },
    {
      q: 'Total CDN egress is 10 Gbps with a 95% hit ratio. How much traffic reaches the origin?',
      options: ['About 0.05 Gbps', 'About 0.5 Gbps', 'About 5 Gbps', 'About 9.5 Gbps'],
      answer: 1,
      explain: 'Misses are 5%: 10 × 0.05 = 0.5 Gbps. Ignoring that misses can be larger or smaller than average objects, the origin serves a twentieth of the traffic.',
    },
    {
      q: 'You raise the hit ratio from 90% to 99%. By what factor does origin load drop?',
      options: ['About 1.1×', 'About 2×', 'About 10×', 'About 100×'],
      answer: 2,
      explain: 'Misses go from 10% to 1%, which is 10 times fewer origin requests. The last few percent of hit ratio matter most.',
    },
    {
      q: '1 million people watch a live stream at 5 Mbps each. What total egress must the CDN deliver?',
      options: ['About 5 Gbps', 'About 50 Gbps', 'About 500 Gbps', 'About 5 Tbps'],
      answer: 3,
      explain: '10⁶ × 5 × 10⁶ bits/s = 5 × 10¹² bits/s = 5 Tbps. No single origin can send that; it has to fan out from many edge POPs.',
    },
    {
      q: 'A new video is released. 300 POPs each get a first request at once. Without an origin shield, how many requests hit the origin for it (at least)?',
      options: ['1', 'About 3', 'About 300', 'About 30,000'],
      answer: 2,
      explain: 'Each POP misses independently: about 300 origin fetches, more if POPs don’t collapse concurrent misses. A shield routes POP misses through one mid-tier cache, so the origin sees about one.',
    },
    {
      q: 'Which workload suits **push** (upload ahead of time) over **pull** (fetch on first miss)?',
      options: [
        'A large game patch released at a known time to millions of players',
        'A product catalogue of 50 million long-tail images',
        'User avatars that change often',
        'An API response that varies per user',
      ],
      answer: 0,
      explain: 'You know exactly what will be requested and when, so pre-positioning avoids a stampede on release. Long-tail content is better pulled on demand.',
    },
    {
      q: 'The origin goes down for 10 minutes. Which header lets the CDN keep serving cached pages?',
      options: ['`Cache-Control: no-store`', '`Cache-Control: max-age=60, stale-if-error=86400`', '`Vary: *`', '`Pragma: no-cache`'],
      answer: 1,
      explain: '`stale-if-error` allows serving an expired copy when the origin errors. `stale-while-revalidate` similarly hides refresh latency.',
    },
    {
      q: 'You send `Vary: User-Agent` so mobile and desktop get different HTML. What happens to the cache?',
      options: [
        'Nothing; the CDN groups user agents automatically',
        'It fragments: there are thousands of User-Agent strings, so each page is cached many times and hits drop',
        'All responses become private',
        'The CDN stops compressing',
      ],
      answer: 1,
      explain: 'Vary adds the header to the cache key. Normalise to a small device-class header at the edge, or serve one responsive page.',
    },
    {
      q: 'The interviewer asks: “Your API responses are personalised. Is a CDN still useful?”',
      options: [
        'No, a CDN only helps static files',
        'Yes: TLS and TCP end near the user, and the CDN reuses warm connections to the origin, saving round trips even with no caching',
        'Yes, cache them for each user with a 1-day TTL',
        'No, because CDNs can’t forward POST requests',
      ],
      answer: 1,
      explain: 'Handshakes near the user cost a few ms instead of 100+ ms each. Edge security (WAF, DDoS absorption) is a second win.',
    },
    {
      q: 'You rely on purge API calls to update a page after each edit. What is the trade-off versus short TTLs?',
      options: [
        'Purges let you use long TTLs and high hit ratios, but you depend on every purge succeeding and propagating to every POP',
        'Purges make every request miss',
        'Purges are only possible on push CDNs',
        'Purges remove the need for HTTPS',
      ],
      answer: 0,
      explain: 'A failed or slow purge leaves stale content until the TTL ends. Many teams combine a moderate TTL with purges as a backstop, plus versioned URLs for assets.',
    },
    {
      q: 'Paid video files must only be downloadable by subscribers, but you still want edge caching. How?',
      options: [
        'Mark them `no-store`',
        'Use signed URLs or signed cookies with an expiry, checked at the edge; cache the file under a key without the signature',
        'Hide the URLs in JavaScript',
        'Serve them only from the origin',
      ],
      answer: 1,
      explain: 'The edge validates the signature, then serves from one cached copy. Leaving the signature in the cache key would give every user their own cache entry.',
    },
    {
      q: 'A CDN serves 1 Tbps spread evenly over 300 POPs. Roughly what does each POP deliver?',
      options: ['About 30 Gbps', 'About 0.3 Gbps', 'About 300 Gbps', 'About 3 Gbps'],
      answer: 3,
      explain: '1,000 Gbps / 300 ≈ 3.3 Gbps. In practice traffic is uneven, so big-city POPs carry many times the average.',
    },
    {
      q: 'Immediately after a deploy with new asset URLs, the origin is overloaded. What is the most likely cause, and the fix?',
      options: [
        'Every POP is missing on the new URLs at once; use an origin shield and request collapsing, or pre-warm popular assets',
        'The CDN has forgotten the TLS certificate; renew it',
        'Users are hitting the old URLs; delete them',
        'DNS TTLs are too short; raise them',
      ],
      answer: 0,
      explain: 'A cold cache everywhere is a stampede on the origin. Collapsing concurrent misses and a shield tier turn thousands of misses into a few.',
    },
  ],
}
