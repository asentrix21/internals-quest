import type { Level } from '../../types.ts'

export const levels: Level[] = [
  {
    id: 'sd-request-path',
    track: 'sd',
    module: 'sd-basics',
    title: 'How a request travels: DNS, TCP, TLS, HTTP',
    blurb: 'Count the round trips between a click and the first byte',
    lesson: [
      'Before your server sees a request, the client pays for DNS, a TCP handshake and a TLS handshake. Each costs round trips, and round trips cost distance.',
      '- **DNS** turns a name into an IP. Answers are cached for the record’s **TTL**, so a change takes up to one TTL to reach everyone.',
      '- **TCP** costs 1 RTT to open. **TLS 1.3** adds 1 RTT (TLS 1.2 added 2). Then the request itself is 1 more RTT.',
      '- **Reuse connections** (keep-alive, pools, HTTP/2 multiplexing) so you pay the handshakes once, not per request.',
      '- **HTTP/3** runs over **QUIC** on UDP: transport and TLS handshake in one RTT, and no TCP head-of-line blocking.',
      '- Light in fibre covers about 200 km per ms, so the only real fix for distance is to terminate connections closer to the user.',
    ],
    quizSize: 5,
  },
  {
    id: 'sd-estimates',
    track: 'sd',
    module: 'sd-basics',
    title: 'Back-of-the-envelope estimates',
    blurb: 'Turn users into QPS, storage and bandwidth in under two minutes',
    lesson: [
      'Estimates decide the design: one database or many, cache or not, one region or several. Round hard and keep one significant figure.',
      '- A day is **86,400 s ≈ 10⁵ s**, so **1 million per day ≈ 12 per second**. A month ≈ 2.6M s; a year ≈ 3 × 10⁷ s.',
      '- **QPS** = daily users × actions per user ÷ 10⁵. **Peak** ≈ 2–3× average.',
      '- **Storage** = items per day × bytes per item × days kept × replicas. **Bandwidth** = QPS × response size.',
      '- Latency ladder: memory **100 ns**, SSD read **~100 µs**, same-datacenter round trip **~0.5 ms**, cross-continent round trip **~100–150 ms**.',
      '- Powers of two: 2¹⁰ ≈ thousand (KB), 2²⁰ ≈ million (MB), 2³⁰ ≈ billion (GB), 2⁴⁰ ≈ trillion (TB).',
    ],
    quizSize: 5,
  },
  {
    id: 'sd-api-design',
    track: 'sd',
    module: 'sd-basics',
    title: 'API design: REST, pagination & versioning',
    blurb: 'Write endpoints an interviewer would ship',
    lesson: [
      'The API is the contract the rest of the design hangs off, so write it early and keep it boring.',
      '- **Resources are nouns**: `POST /orders`, `GET /orders/{id}`, `GET /users/{id}/orders`. The HTTP method is the verb.',
      '- **Status codes**: `201` created, `202` accepted for async work, `400` bad input, `401` not logged in, `403` not allowed, `404`, `409` conflict, `429` slow down, `503` try later.',
      '- **Paginate with a cursor** (`?cursor=…&limit=20`) on large or changing lists; offset pagination gets slow and skips or repeats rows.',
      '- **Version** breaking changes (`/v1/…`), add fields freely. Retried `POST`s need an `Idempotency-Key` (see the Idempotency & retries level).',
      '- **REST** for public APIs, **gRPC** between internal services, **GraphQL** when many clients need different shapes of the same data.',
    ],
    quizSize: 5,
  },
]
