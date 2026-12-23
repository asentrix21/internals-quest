## The problem

Your API runs on one server. It handles 1,000 requests a second, and evening peaks reach 3,000. You add two more servers, but clients still have one hostname. Something has to spread the traffic, notice when a server dies, and let you deploy without dropping requests.

That something is a load balancer. It is in almost every diagram you will draw, so the interviewer will probe what kind, how it picks a server, and what happens when it fails.

## How it works

```text
                     clients
                        │
               DNS: api.shop.com
                        │
          ┌─────────────┴─────────────┐
          ▼                           ▼
   ┌─────────────┐            ┌─────────────┐
   │  LB (zone A)│            │  LB (zone B)│   redundant pair or managed fleet
   └──────┬──────┘            └──────┬──────┘
          │  health checks every 10 s │
    ┌─────┼──────────┬───────────────┼─────┐
    ▼     ▼          ▼               ▼     ▼
  app1  app2       app3            app4  app5 (unhealthy, out of rotation)
    stateless servers; sessions live in Redis
```

**L4 versus L7.** An **L4** balancer works on TCP or UDP connections. It picks a backend per connection from IP and port and forwards bytes without reading them. It is fast, cheap and works for any protocol, including WebSockets and databases. An **L7** balancer speaks HTTP. It terminates TLS, reads paths, headers and cookies, and can route `/api` and `/images` to different fleets, retry failed requests, add headers and rate-limit. It costs more CPU per request.

**Algorithms.**

- **Round robin**: next server in turn. Good when requests are similar.
- **Weighted round robin**: bigger machines get a larger share.
- **Least connections / least outstanding requests**: send to the server with the least work in flight. Good when request times vary widely.
- **Power of two choices**: pick two servers at random and use the less loaded one. Close to least-loaded without a global view.
- **Hashing on a key** (client IP, user id): the same key goes to the same server, useful for local caches. Use **consistent hashing** so adding a server moves only about 1/N of keys; the Sharding & consistent hashing level shows the ring.

**Health checks.** Active checks call `GET /health` on each server every few seconds; after a few failures in a row the server leaves rotation, and after a few passes it returns. Passive checks eject a server that returns errors on real traffic. Keep the check **shallow**: "can this process serve?" A check that also queries the shared database fails on every server at once when the database blips, and the balancer empties its pool.

**Sessions.** Sticky sessions pin a user to one server with a cookie. They help a legacy app with in-memory sessions, but load becomes uneven and sessions vanish with the server. Prefer stateless servers with sessions in Redis or a signed token.

**Deploys.** **Connection draining** stops new requests to a server, waits for in-flight ones, and only then removes it.

**The balancer as a single point of failure.** Run it as an active-passive pair sharing a floating IP (VRRP), or use a managed cloud LB, which is already a redundant fleet across zones. In front of regions, GeoDNS or anycast picks the nearest healthy region.

## Trade-offs

| | L4 | L7 |
|---|---|---|
| Sees | IPs, ports | Full HTTP request |
| Routing | Per connection | Per request, by path, header, cookie |
| TLS | Passes through (or terminates) | Terminates, can re-encrypt |
| Cost and speed | Very high throughput, low latency | More CPU per request |
| Best for | WebSockets, gaming, databases, huge connection counts | Web APIs, microservice routing, canaries |

| Algorithm | Wins when | Weak when |
|---|---|---|
| Round robin | Uniform, short requests | Mixed fast and slow requests |
| Least outstanding | Variable request times | Very many balancer nodes with stale views |
| Consistent hash | Cache affinity per key | Hot keys overload one server |

## Numbers worth knowing

Typical, order of magnitude:

- **Fleet sizing**: peak 120,000 req/s, 2,000 req/s per server at 50% target load: 120,000 / 1,000 = **120 servers**.
- **Connections**: 1M concurrent WebSockets at 50,000 per gateway = **20 gateways**, plus spares.
- **Detection time**: interval × unhealthy threshold. 10 s × 3 = **30 s**. If a dead server takes 500 req/s for 30 s, that is **15,000 failed requests** without retries.
- **Draining windows**: commonly 30–300 s.
- A software L7 proxy (NGINX, HAProxy, Envoy) on one machine handles tens of thousands of requests per second; L4 handles millions of packets per second.

## In the interview

Put the balancer in the first diagram and say why in one breath: "An L7 load balancer across two zones, least-outstanding-requests, shallow health checks, TLS terminated here, stateless app servers behind it." For socket-heavy systems say L4.

Follow-ups:

- **"What if the load balancer dies?"** No single box: an active-passive pair with a floating IP, or a managed multi-zone LB, and several LB addresses behind DNS.
- **"How do you deploy without errors?"** Rolling deploys with connection draining, and health checks that only pass once the app has warmed up.
- **"Requests for the same user should hit the same cache."** Consistent hashing on user id, with virtual nodes; watch hot users and accept that a server change remaps about 1/N of users.

## Common mistakes

- Drawing one load balancer box and never addressing its failure.
- Deep health checks that test shared dependencies, causing a total outage from one database blip.
- Sticky sessions as the default instead of stateless servers.
- Round robin for workloads with wildly different request durations.
- Unlimited LB retries, which multiply load on a struggling backend and retry non-idempotent `POST`s.
- Using `hash % N` for affinity, so every scale event reshuffles almost every user.

## Where it shows up

- **Design a chat app**: an L4 balancer in front of WebSocket gateways holding a million sockets.
- **Design a URL shortener**: stateless redirect servers behind a load balancer.
- **Design a news feed**: API servers behind a balancer, with the feed service scaled separately.
- **Design a notification system**: a stateless intake API behind a balancer, separate from the channel worker pools.
- AWS ALB and NLB: the managed L7 and L4 options most candidates name.
- Google Maglev: consistent hashing in software L4 balancers at very large scale.
- Envoy: the L7 proxy inside many service meshes, doing client-side style balancing.
