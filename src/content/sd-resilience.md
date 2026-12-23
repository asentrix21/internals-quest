## The problem

A checkout service calls five dependencies: cart, pricing, inventory, payments and a fraud scorer. One afternoon the fraud scorer slows from 50 ms to 10 seconds. It doesn't fail. It stops answering quickly.

Checkout has 200 worker threads and serves 200 requests a second. Every request now waits on fraud. Within a second, all 200 threads are parked on sockets, health checks time out, the load balancer marks checkout unhealthy, and the whole store is down. A slow, non-critical dependency took out the critical path.

Slow is worse than down. A dead service fails fast; a slow one holds your resources hostage. This level covers the tools that stop one sick component from spreading: timeouts, retries done right, circuit breakers, bulkheads, load shedding and graceful degradation. For idempotency keys and why retries need them, see the Idempotency & retries level.

## How it works

**Timeouts** bound how long you wait. Set them per call, from the dependency's real latency (a little above its p99), not a library default of 30 seconds or infinity. Better still, propagate a **deadline**: the edge sets "this request must finish by T", and each hop passes the remaining budget down. A service with 50 ms left doesn't start a 200 ms call.

**Retries** fix transient faults: a dropped packet, a restarted pod. Retry only idempotent or idempotency-keyed operations, only on retryable errors (timeouts, 503, connection reset), and with **exponential backoff plus jitter**: wait `random(0, base × 2^attempt)`, capped. Jitter spreads clients out so they don't return in a synchronised wave.

**Retry storms** happen when every layer retries. Three layers with three attempts each turn one user request into 3 × 3 × 3 = 27 calls on the bottom service, exactly when it is struggling. Retry at one layer, usually the one closest to the user or the client library, and use a **retry budget** (say, retries may add at most 10% extra traffic).

**Circuit breakers** stop calling a dependency that is clearly failing.

```text
            failures > threshold
   ┌────────┐ ─────────────────▶ ┌────────┐
   │ CLOSED │                    │  OPEN  │  calls fail fast,
   │ (pass) │ ◀──┐               │        │  no network call
   └────────┘    │               └────────┘
        ▲        │ trial ok          │ cooldown elapses
        │        │                   ▼
        │        │              ┌───────────┐
        └────────┴───────────── │ HALF-OPEN │  let a few
                  trial fails → │           │  trial calls through
                  back to OPEN  └───────────┘
```

Fail fast frees your threads and gives the dependency room to recover. In Java, Resilience4j provides breakers, retries, bulkheads and time limiters as decorators.

**Bulkheads** isolate resources per dependency, like watertight compartments in a ship. Give fraud its own pool of 20 threads or 20 concurrent permits. When fraud hangs, only those 20 block; cart and payments keep working.

**Load shedding** rejects work you can't finish in time. When the queue is past a limit, return 503 at once instead of accepting a request that will time out anyway. Shed low-priority traffic (prefetch, analytics) before checkout.

**Graceful degradation** decides what to return when a dependency is off: skip recommendations, show cached prices, approve small orders and score fraud later. This is a product decision, so name it explicitly.

## Trade-offs

| Tool | Protects against | Cost | Wins when |
|---|---|---|---|
| Tight timeout | Slow dependency holding threads | False failures if set below real p99 | Always; every remote call needs one |
| Retry with backoff | Brief, transient faults | Extra load; duplicate risk on non-idempotent calls | Faults are rare and short |
| Circuit breaker | Sustained failure, wasted calls | Tuning; may block a recovered service briefly | A dependency is down for seconds to minutes |
| Bulkhead | One dependency starving all threads | Idle reserved capacity | Several dependencies of mixed importance |
| Load shedding | Overload collapse | Some users see 503 | Traffic exceeds capacity, e.g. a spike |
| Fallback | Feature unavailable | Stale or partial results; more code paths | The feature is optional or cacheable |

Retries and breakers pull in opposite directions: retries push harder, breakers back off. Use both, with the breaker outside the retry so open breakers stop retries too.

## Numbers worth knowing

- **Little's law**: threads in use = arrival rate × latency. At 200 req/s and 50 ms that is 200 × 0.05 = 10 threads. At 5 s it is 200 × 5 = 1,000, far beyond a 200-thread pool.
- **Availability in series**: five dependencies at 99.9% each give 0.999^5 ≈ 99.5% if all are required. Ten give about 99.0%. Fallbacks break the chain.
- **Backoff schedule**: base 100 ms, doubling, five retries waits 100 + 200 + 400 + 800 + 1,600 = 3,100 ms before jitter. Cap the total.
- **Retry amplification**: attempts per layer raised to the number of layers; 3 layers × 3 attempts = 27×, 4 attempts = 64×.
- Typical breaker settings (order of magnitude): open at 50% failures over a window of 20+ calls, cool down 10–30 s.

## In the interview

When you draw any synchronous call between services, say in one breath: "Every call here has a timeout below the caller's budget, retries only at the edge with backoff and jitter, and a circuit breaker with a fallback. The fraud call gets its own bulkhead, so a slow fraud service can't take checkout down."

Follow-ups:

- **"How do you pick the timeout?"** Start from the dependency's p99 plus headroom, then check it fits inside the caller's deadline. If the caller has 1 s and makes two sequential calls, they can't both have 800 ms.
- **"Your service is overloaded. What happens?"** Shed early with 503 and `Retry-After`, prioritise critical endpoints, and autoscale. Don't let queues grow unbounded, or every request becomes slow.
- **"The dependency recovers. How does traffic come back?"** Half-open lets a few trial calls through; on success the breaker closes. Jittered client backoff stops a thundering herd on recovery.

## Common mistakes

- Using library default timeouts, which are often infinite or 30+ seconds.
- Retrying at every layer, which multiplies load during an outage.
- Retrying non-idempotent writes, or retrying 400s that will never succeed.
- Backoff without jitter, so all clients return at the same instant.
- Adding a circuit breaker with no fallback plan, so "open" still means a broken page.
- Treating slow and down as the same failure; slow is the one that exhausts pools.

## Where it shows up

- **Design a notification system**: circuit breakers for provider failover, retry topics with backoff and jitter.
- **Design a news feed**: degrade by serving a cached or unranked feed when ranking is slow.
- **Design a chat app**: client reconnects with jittered backoff after a gateway restart.
- **Netflix**: popularised circuit breakers and fallbacks across its microservices (Hystrix, now Resilience4j).
- **AWS SDKs**: retry with exponential backoff and jitter by default.
- **gRPC**: deadlines propagate across hops as part of the protocol.
