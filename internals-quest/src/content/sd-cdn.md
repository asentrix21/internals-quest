## The problem

A video-sharing site serves its pages, JavaScript, thumbnails and videos from one region. Users on other continents wait for 150 ms round trips on every connection, and a viral clip pulls 50 Gbps straight from the origin's storage and network. The origin is both slow for far-away users and far too small for peak traffic.

A **content delivery network** fixes both at once: copies of your content sit in hundreds of points of presence (POPs) close to users, and most requests never reach you. The Caching level covers cache-aside inside your datacenter; this level is about caching at the edge of the internet.

## How it works

```text
 user (Paris) ──▶ anycast / GeoDNS ──▶ Paris POP ──hit──▶ response in ~10-20 ms
                                         │ miss
                                         ▼
                                   origin shield (one regional mid-tier cache)
                                         │ miss
                                         ▼
                                   origin (LB ─▶ app servers / object storage)
```

**Request flow.** DNS or anycast sends the user to a nearby POP. The POP builds a **cache key** from the request, looks it up, and on a hit answers directly. On a miss it fetches from the next tier, stores the response if it is cacheable, and serves it. This is a **pull** CDN, the common default.

**Cache keys.** By default the key is roughly scheme + host + path + query string. Anything in the key that does not change the response fragments the cache: tracking params like `utm_source`, random cache-busters, or a `Vary: User-Agent` header with thousands of values. Normalise the key to what matters; add a header to it only when the response truly depends on it (for example `Accept-Encoding`).

**Freshness.** The origin's headers decide how long an object lives:

```http
Cache-Control: public, max-age=31536000, immutable        # /assets/app.3f9a1c.js
Cache-Control: public, max-age=60, s-maxage=300, stale-while-revalidate=30, stale-if-error=86400   # /index.html
Cache-Control: private, no-store                          # /account (personalised)
```

`max-age` applies to browsers and CDNs, `s-maxage` overrides it for shared caches, `stale-while-revalidate` serves the old copy while refreshing in the background, and `stale-if-error` keeps serving when the origin fails.

**Invalidation.** Three tools, best first:

1. **Versioned URLs** for static assets: the build puts a content hash in the filename, so a change is a new URL. Cache forever, never purge.
2. **Short TTLs** for HTML and API responses that change.
3. **Purge** by URL or tag for urgent fixes. It works, but it is an extra moving part that must reach every POP.

**Push versus pull.** In a push model you upload content to the CDN before anyone asks, which suits large, predictable releases such as a game patch or a scheduled video premiere. Pull suits large, long-tail catalogues where you can't predict what will be requested.

**Origin shield.** Without it, every POP misses independently: 300 POPs means about 300 origin fetches for a new object. A shield is one mid-tier cache that all POPs ask first, so the origin sees about one fetch. Combined with **request collapsing** (one fetch per key while others wait), it prevents a cold-cache stampede after a deploy.

**Dynamic content acceleration.** Personalised responses can't be cached, but the CDN still helps: TCP and TLS end near the user (a few ms per handshake instead of 150 ms), and the POP sends the request to the origin over a warm, pooled connection on a well-routed path. Edge security (WAF, DDoS absorption) comes along too. Private content can still be cached using **signed URLs** or cookies checked at the edge.

## Trade-offs

| Choice | Wins when | Costs |
|---|---|---|
| Pull CDN | Big or unpredictable catalogues | First request per POP is slow; cold starts hit origin |
| Push CDN | Known, large releases | You manage uploads and storage; wasted on long tail |
| Long TTL + versioned URLs | Static assets | Needs a build step that hashes names |
| Short TTL | Content that changes often | Lower hit ratio, more origin load |
| Purge on change | Long TTLs on mutable pages | Depends on purges succeeding everywhere |
| Origin shield | Many POPs, expensive origin | One more hop on misses; extra cost |

## Numbers worth knowing

Typical, order of magnitude:

- **Edge latency**: a cache hit from a nearby POP is often 10–30 ms, against 100–150 ms or more for a cross-ocean origin round trip.
- **Origin load from hit ratio**: 10 Gbps of egress at 95% hits sends 10 × 0.05 = **0.5 Gbps** to origin. Going from 90% to 99% cuts misses from 10% to 1%: **10× less** origin load.
- **Live video**: 1M viewers × 5 Mbps = 5 × 10¹² bit/s = **5 Tbps**. Only a CDN can fan that out.
- **Per POP**: 1 Tbps over 300 POPs ≈ **3.3 Gbps** each on average, far more in large cities.
- **Cold start**: 300 POPs × 1 miss = **300 origin fetches** per new object without a shield; about 1 with one.
- **Static asset TTL**: one year (`max-age=31536000`) for hashed names; HTML often 0–5 minutes.

## In the interview

Bring it up whenever you see static assets, media or global users: "Images and JS go through a CDN with content-hashed URLs and year-long TTLs; HTML gets a short TTL; personalised API calls go through the CDN uncached for TLS termination near the user." Then state the origin load using a hit ratio.

Follow-ups:

- **"How do you ship a JS change without stale clients?"** New hashed filename per build; only the HTML that references it has a short TTL.
- **"What happens when the origin goes down?"** `stale-if-error` keeps serving cached pages; dynamic calls fail, so the origin still needs its own redundancy.
- **"A new popular video crushes the origin on release. Fix?"** Origin shield and request collapsing, or push or pre-warm the file to the POPs before the release.

## Common mistakes

- Caching personalised pages without `private`/`no-store`, leaking one user's data to others.
- Purging on every deploy instead of versioning asset names.
- Letting tracking params or `Vary: User-Agent` explode the cache key.
- Saying "the CDN caches everything" and ignoring dynamic, uncacheable traffic.
- No plan for the cold-cache stampede after a deploy or a release.
- Forgetting that a CDN does not replace origin redundancy.

## Where it shows up

- **Design a chat app**: media uploads go to object storage and recipients download through the CDN.
- **Design a news feed**: photos and video variants served from the edge.
- **Design a URL shortener**: hot redirects pushed to the edge with short TTLs.
- Netflix Open Connect: appliances inside ISPs, filled ahead of time (push) during quiet hours.
- Cloudflare, Akamai, Amazon CloudFront: the large shared CDNs; all use anycast or DNS steering to the nearest POP.
