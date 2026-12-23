import type { Level } from '../../types.ts'

export const levels: Level[] = [
  {
    id: 'sd-resilience',
    track: 'sd',
    module: 'sd-reliability',
    title: 'Timeouts, retries & circuit breakers',
    blurb: 'Stop one slow dependency from taking the whole system down',
    lesson: [
      'A slow dependency is worse than a dead one: it holds your threads until the pool runs dry.',
      '- **Timeouts** on every remote call, set from the dependency’s p99 and inside the caller’s deadline.',
      '- **Retries** only for idempotent calls and transient errors, with exponential backoff and **jitter**, at one layer only.',
      '- **Circuit breaker**: closed → open after too many failures (fail fast) → half-open trial calls → closed.',
      '- **Bulkheads** isolate pools per dependency; **load shedding** returns 503 early; **fallbacks** degrade gracefully.',
    ],
    quizSize: 5,
  },
  {
    id: 'sd-observability',
    track: 'sd',
    module: 'sd-reliability',
    title: 'Observability: logs, metrics & traces',
    blurb: 'Find out what is slow and who is hurting, in production',
    lesson: [
      'Metrics say **that** something is wrong, traces say **where**, logs say **why**.',
      '- **Structured logs** (JSON key-values) with a `trace_id` on every line.',
      '- **RED** for services (rate, errors, duration) and **USE** for resources (utilisation, saturation, errors). Latency as **percentiles** from histograms, never averages.',
      '- **Traces**: spans linked by IDs passed in headers (`traceparent`) across every hop; sample, ideally keeping all slow and failed traces.',
      '- **SLO** = target on a user-facing SLI; the **error budget** is what you may miss. Page on budget **burn rate**, not on CPU.',
    ],
    quizSize: 5,
  },
]
