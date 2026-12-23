## The problem

A user in Sydney opens your checkout page. Your servers sit in Virginia, about 200 ms away as a round trip. Your code answers in 20 ms, yet the page takes over a second. Where did the time go?

Most of it went on setup. Before your controller runs, the browser must find your IP, open a TCP connection and agree TLS keys. Each step costs round trips, and a round trip from Sydney costs 200 ms. A design that ignores this cannot explain why "add a CDN" or "reuse connections" helps, which is half of every latency discussion in the interview.

## How it works

```text
 browser          resolver / DNS             server (or edge)
    |  1. DNS: api.shop.com? |                       |
    |----------------------->|  (cached for the TTL) |
    |<-------- 203.0.113.7 --|                       |
    |                                                |
    |  2. TCP: SYN ------------------------------->  |   1 RTT
    |  <------------------------------- SYN-ACK      |
    |  ACK + 3. TLS ClientHello ------------------>  |   1 RTT (TLS 1.3)
    |  <---------------- ServerHello, cert, Finished |
    |  4. HTTP: GET /checkout -------------------->  |   1 RTT
    |  <------------------------------ 200 OK, HTML  |
```

1. **DNS.** The browser asks a recursive resolver, which walks root, TLD and authoritative servers if it has no cached answer. Answers carry a **TTL**; until it expires, resolvers and clients reuse the cached IP. That is why DNS changes are slow to take effect, and why GeoDNS and anycast can send different users to different datacenters.
2. **TCP.** SYN, SYN-ACK, ACK: one round trip before data can flow. A new connection then starts in **slow start**, with a small congestion window (about 10 packets, ~14 KB) that roughly doubles each round trip. Big responses on cold connections take several extra RTTs.
3. **TLS.** The client and server agree keys and the server proves its identity with a certificate. **TLS 1.3** needs one round trip; TLS 1.2 needed two. Session resumption skips the expensive part on repeat visits, and **0-RTT** sends data in the first flight, at the cost of possible replay.
4. **HTTP.** The request and response take one more round trip. **HTTP/1.1** sends one request at a time per connection, so browsers open about six per host. **HTTP/2** multiplexes many streams over one connection. **HTTP/3** runs over **QUIC** on UDP: it merges the transport and TLS handshakes into one RTT and recovers lost packets per stream, so one loss no longer stalls every stream.

Along the way the request usually passes a CDN edge and a load balancer, each of which can terminate TLS and hold warm connections onward.

## Trade-offs

| Choice | Wins when | Costs |
|---|---|---|
| Short DNS TTL (30–60 s) | Fast failover and migrations | More lookups, more resolver load |
| Long DNS TTL (hours) | Stable endpoints, fewer lookups | Slow to move traffic in an emergency |
| New connection per request | Rare, one-off calls | 2 RTTs of handshakes every time, CPU on TLS |
| Connection pool / keep-alive | Any repeated traffic between services | Idle timeouts must line up; stale connections |
| TLS terminated at the LB or edge | Saving backend CPU, L7 routing | Internal hop is plain text unless re-encrypted |
| HTTP/2 | Many small requests from browsers | TCP head-of-line blocking on lossy links |
| HTTP/3 (QUIC) | Mobile and lossy networks, new connections | UDP is sometimes blocked; newer tooling |

## Numbers worth knowing

Typical, order-of-magnitude figures:

- Light in fibre: about **200,000 km/s**, so 1 ms buys about 200 km one way, or 100 km of round trip.
- New York to London, ~5,600 km: minimum RTT = 2 × 5,600 / 200,000 = **56 ms**; real routes give 70–80 ms.
- Same datacenter round trip: about **0.5 ms**. Cross-continent: **100–150 ms**.
- Uncached DNS lookup: tens of ms; cached: close to zero.
- New HTTPS request at 100 ms RTT with TCP + TLS 1.3: 1 + 1 + 1 = **3 RTTs = 300 ms** before the first byte. TLS 1.2 makes it 400 ms. HTTP/3 makes it 200 ms. A reused connection makes it 100 ms.
- The Sydney example: 3 round trips × 200 ms = 600 ms of pure distance (800 ms with TLS 1.2), before any rendering or extra API calls.

## In the interview

Bring it up when you draw the client: "Users are global, so the handshakes dominate latency. I'll terminate TLS at a CDN edge near users and keep pooled connections from the edge to our region." That one sentence justifies the CDN and the load balancer layout.

Follow-ups you can expect:

- **"Walk me through what happens when I type a URL."** DNS (cached, then resolver, then authoritative), TCP handshake, TLS handshake, HTTP request through the edge and load balancer to an app server, response, then the browser parses HTML and fetches sub-resources, mostly from the CDN.
- **"How would you fail over a region quickly?"** Keep DNS TTLs short (around 60 s) on the global name and use health-checked GeoDNS or anycast. Clients that cache longer still recover, because the old endpoint keeps serving or redirects.
- **"Why is your service-to-service call slow even though both sit in the same region?"** Probably a new TLS connection per call. Use a pool with keep-alive, and check that the server's idle timeout is longer than the client's.

## Common mistakes

- Counting only server time and ignoring the 2–3 RTTs of setup on new connections.
- Treating DNS changes as instant. Every cached answer lives until its TTL.
- Opening a new connection per downstream call inside a hot path.
- Saying "HTTP/2 fixes head-of-line blocking" without noting TCP still has it; HTTP/3 removes it.
- Forgetting that a faster server cannot beat the speed of light; only moving the endpoint closer can.
- Using TLS 0-RTT for non-idempotent requests like payments, which an attacker could replay.

## Where it shows up

- **Design a URL shortener**: the redirect is one tiny response, so connection setup and DNS dominate its latency.
- **Design a chat app**: long-lived WebSockets pay the handshakes once, then reconnect costs matter on mobile.
- **Design a news feed**: media and the first page load ride on CDN edges near users.
- **Design a notification system**: channel workers call APNs, FCM and email providers, where reusing connections keeps send rates high.
- Google, Cloudflare and Meta: early adopters of QUIC and HTTP/3 for mobile users.
- Every major CDN: anycast addresses so the nearest edge answers the TCP handshake.
