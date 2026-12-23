import type { Question } from '../../types.ts'

// Quiz questions for sd-reliability, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'sd-resilience': [
    {
      q: 'Checkout calls a fraud scorer that is optional for orders under $50. Fraud starts timing out. Which design keeps checkout up and still blocks risky large orders?',
      options: [
        'Retry fraud calls 5 times with no backoff',
        'A circuit breaker on fraud with a fallback: approve small orders and queue them for later scoring, hold large ones',
        'Raise the fraud timeout to 60 s so calls eventually succeed',
        'Remove the fraud check permanently',
      ],
      answer: 1,
      explain: 'The breaker fails fast so threads are freed, and the fallback is a product decision that keeps risk bounded. Longer timeouts make thread exhaustion worse.',
    },
    {
      q: 'A service has three dependencies of very different importance. A hang in the least important one exhausts the shared thread pool. What fixes this directly?',
      options: [
        'A bigger shared thread pool',
        'Bulkheads: a separate, bounded pool or concurrency limit per dependency',
        'Retries with jitter',
        'A read replica',
      ],
      answer: 1,
      explain: 'Bulkheads cap how many threads one dependency can hold. A bigger shared pool only delays the same exhaustion.',
    },
    {
      q: 'Traffic spikes to 3× capacity. Requests queue up, every request now takes 20 s and times out on the client. What should the server do?',
      options: [
        'Keep accepting everything into an unbounded queue',
        'Restart all instances',
        'Increase client timeouts to 60 s',
        'Shed load: cap the queue and return 503 with `Retry-After` immediately for the excess, prioritising critical endpoints',
      ],
      answer: 3,
      explain: 'Serving some requests fast beats serving all of them too late. Unbounded queues turn overload into total failure.',
    },
    {
      q: 'Checkout handles 200 req/s. A dependency’s latency rises from 50 ms to its 2 s timeout. By Little’s law, how many threads are busy waiting on it?',
      options: ['10', '40', '400', '4,000'],
      answer: 2,
      explain: 'In-flight = rate × latency = 200 × 2 s = 400. Before, it was 200 × 0.05 = 10.',
    },
    {
      q: 'A request passes through 3 service layers. Each layer retries a failed call up to 3 total attempts. The bottom service is down. How many calls hit it per user request?',
      options: ['3', '9', '27', '81'],
      answer: 2,
      explain: 'Attempts multiply per layer: 3 × 3 × 3 = 27. This is a retry storm; retry at one layer only.',
    },
    {
      q: 'A page needs 5 backend services, all required, each 99.9% available and failing independently. Roughly what is the page’s availability?',
      options: ['99.99%', '99.9%', '99.5%', '95%'],
      answer: 2,
      explain: '0.999^5 ≈ 0.995, so 99.5%. Series dependencies multiply; fallbacks for optional ones break the chain.',
    },
    {
      q: 'A dependency recovers after an outage, and 10,000 clients all retry with pure exponential backoff (no jitter), all starting at the same moment. What happens?',
      options: [
        'Traffic returns smoothly',
        'Clients retry in synchronised waves that can knock the service down again',
        'The circuit breaker closes permanently',
        'Clients give up after the first retry',
      ],
      answer: 1,
      explain: 'Same start, same schedule, same instants. Jitter spreads the retries out.',
    },
    {
      q: 'An HTTP client uses its library default timeout, which is infinite. The downstream service accepts connections but never responds. What fails?',
      options: [
        'Nothing; the OS closes the socket after a second',
        'The downstream service crashes',
        'The load balancer retries automatically and succeeds',
        'Caller threads block forever, the pool drains, and the caller stops serving all traffic',
      ],
      answer: 3,
      explain: 'Without a timeout, a hung dependency becomes a hung caller. Every remote call needs an explicit timeout.',
    },
    {
      q: 'A circuit breaker is open. The cooldown elapses. What happens next?',
      options: [
        'It goes half-open and lets a few trial calls through; success closes it, failure re-opens it',
        'It closes and lets all traffic through at once',
        'It stays open until an operator resets it',
        'It deletes the failing dependency from service discovery',
      ],
      answer: 0,
      explain: 'Half-open probes recovery with limited traffic, so a still-broken service isn’t flooded.',
    },
    {
      q: 'You set a tight timeout of 100 ms on a dependency whose p99 is 250 ms. What do you give up?',
      options: [
        'Nothing; tighter is always better',
        'About 1% or more of calls fail even though the dependency is healthy, and retries add load',
        'Your service needs more memory',
        'The circuit breaker can no longer open',
      ],
      answer: 1,
      explain: 'More than 1% of healthy calls exceed 100 ms, so you manufacture failures. Set timeouts a little above real p99.',
    },
    {
      q: 'What is the main cost of adding a fallback (for example, cached prices) when the pricing service is down?',
      options: [
        'It doubles the latency of every request',
        'Users may see stale or partial data, and there is another code path to test',
        'It makes the pricing service slower',
        'It removes the need for timeouts',
      ],
      answer: 1,
      explain: 'Degradation trades freshness and completeness for availability, and rarely-used paths rot unless tested.',
    },
    {
      q: 'Why are retries risky for `POST /payments` but fine for `GET /payments/42`?',
      options: [
        'POST requests are slower',
        'GET requests can’t fail',
        'A retried POST may run the charge twice unless it carries an idempotency key; GET has no side effects',
        'HTTP forbids retrying POST',
      ],
      answer: 2,
      explain: 'The first attempt may have succeeded before the timeout. Only idempotent or idempotency-keyed calls are safe to retry.',
    },
    {
      q: 'The interviewer asks: "Your API has a 1 s budget and calls auth, then pricing, then inventory in sequence. How do you set timeouts?"',
      options: [
        'Give each call a 1 s timeout',
        'Propagate a deadline: each hop gets only the remaining budget, and per-call timeouts sit near each dependency’s p99 so they sum to under 1 s',
        'No timeouts; let the client decide',
        'Give each call 5 s to be safe',
      ],
      answer: 1,
      explain: 'Three sequential 1 s timeouts can take 3 s. Deadline propagation stops work that can no longer finish in time.',
    },
    {
      q: 'The interviewer asks: "You have both retries and a circuit breaker on a call. Which wraps which?"',
      options: [
        'Retries outside the breaker, so each retry gets a fresh breaker',
        'It doesn’t matter',
        'Use one or the other, never both',
        'The breaker outside the retries, so an open breaker stops retries too',
      ],
      answer: 3,
      explain: 'With the breaker outside, an open circuit short-circuits the whole retry loop instead of hammering a failing service.',
    },
    {
      q: 'The interviewer asks: "Why not retry at every layer to maximise success?"',
      options: [
        'Retries at every layer multiply load on the failing service exactly when it is weakest; retry at one layer with a retry budget',
        'Retries only work at the database layer',
        'It is fine as long as each layer uses jitter',
        'Because retries are always unsafe',
      ],
      answer: 0,
      explain: 'Jitter spreads retries in time but doesn’t reduce their count; 3 layers × 3 attempts is still 27× load.',
    },
  ],
  'sd-observability': [
    {
      q: 'Users report occasional slow uploads in a system of 40 microservices. Which signal tells you which service the time is spent in?',
      options: ['CPU metrics per host', 'Distributed traces of the slow requests', 'Average latency per service', 'The load balancer access log'],
      answer: 1,
      explain: 'A trace shows the span tree for one request, so the slow span stands out. Averages hide the slow minority.',
    },
    {
      q: 'You want to keep every failed or slow trace while storing only a small fraction of normal ones. Which sampling approach fits?',
      options: [
        'Head-based sampling at 1%',
        'No sampling; store everything',
        'Sampling by user id hash',
        'Tail-based sampling, deciding after the trace completes',
      ],
      answer: 3,
      explain: 'Head sampling decides before knowing the outcome, so it drops most errors. Tail sampling sees latency and status first.',
    },
    {
      q: 'You need a pager alert for a user-facing API. Which is the best primary alert?',
      options: [
        'CPU above 80% on any host',
        'Disk above 70%',
        'Error-budget burn rate on the availability or latency SLO is high',
        'Any single 500 error',
      ],
      answer: 2,
      explain: 'Alert on symptoms users feel. CPU can be high with happy users; a single 500 pages people for noise.',
    },
    {
      q: 'An SLO is 99.9% availability over 30 days. How much full downtime does the error budget allow?',
      options: ['About 4 minutes', 'About 43 minutes', 'About 7 hours', 'About 3 days'],
      answer: 1,
      explain: '30 × 24 × 60 = 43,200 minutes × 0.001 = 43.2 minutes.',
    },
    {
      q: 'A service logs 1 KB per request at 10,000 req/s. Roughly how much log data per day?',
      options: ['about 9 GB', 'about 86 GB', 'about 860 GB', 'about 8.6 TB'],
      answer: 2,
      explain: '10,000 × 1 KB × 86,400 s = 864 GB per day, which is why debug logs get sampled and retention is tiered.',
    },
    {
      q: 'Each backend call has a 1% chance of being slow. A request fans out to 100 backends and waits for all. Roughly how often is the request slow?',
      options: ['1%', '10%', '37%', '63%'],
      answer: 3,
      explain: '1 − 0.99^100 ≈ 0.63. At high fan-out, the backends’ p99 becomes the request’s typical latency.',
    },
    {
      q: 'A team adds a `user_id` label to their request-count metric. The service has 5 million users. What happens?',
      options: [
        'Nothing; labels are free',
        'The number of time series explodes and the metrics backend slows down or runs out of memory',
        'Dashboards become more accurate with no downside',
        'The metric is automatically sampled',
      ],
      answer: 1,
      explain: 'Each unique label combination is a separate series. Put high-cardinality ids in logs and traces, not metric labels.',
    },
    {
      q: 'Service A calls B over HTTP, but B’s spans show up as separate traces instead of children of A’s span. What is the likely cause?',
      options: [
        'Clock skew between hosts',
        'B’s sampling rate is too high',
        'The trace context header (`traceparent`) is not being propagated on the outgoing call',
        'B uses JSON logs',
      ],
      answer: 2,
      explain: 'Without propagated context, B starts a new trace. Instrument the HTTP client so it injects the header.',
    },
    {
      q: 'You compute fleet p99 latency by averaging the p99 reported by each of 300 hosts. What is wrong?',
      options: [
        'Percentiles can’t be averaged; merge histogram buckets across hosts and compute p99 from the merged data',
        'Nothing; the average of p99s is the fleet p99',
        'You should take the maximum p99 instead, which is exact',
        'p99 should be computed only on the slowest host',
      ],
      answer: 0,
      explain: 'A busy slow host and many idle fast ones average into a misleading number. Histograms are mergeable; percentiles are not.',
    },
    {
      q: 'What do you give up by reporting average latency instead of percentiles?',
      options: [
        'Storage space',
        'Visibility into the slow tail: a few very slow requests barely move the mean while users wait',
        'The ability to count requests',
        'Nothing; they carry the same information',
      ],
      answer: 1,
      explain: '98 requests at 100 ms and 2 at 10 s average about 300 ms, which describes nobody.',
    },
    {
      q: 'A team picks a 99.99% SLO for an internal batch report instead of 99.9%. What is the main trade-off?',
      options: [
        'Higher error budget, so more freedom to deploy',
        'Lower storage costs',
        'An error budget of about 4 minutes a month, so almost any incident or risky deploy blows it, for users who would not notice',
        'Faster queries',
      ],
      answer: 2,
      explain: '43,200 × 0.0001 = 4.32 minutes. Each extra nine costs a lot of engineering; match the SLO to what users need.',
    },
    {
      q: 'Logs vs metrics for monitoring request errors: what do you give up by relying only on metrics?',
      options: [
        'The ability to alert',
        'Trends over time',
        'Low storage cost',
        'Per-request detail such as which user, payload or stack trace caused a given error',
      ],
      answer: 3,
      explain: 'Metrics are cheap aggregates. You need logs or traces to see the individual failing request.',
    },
    {
      q: 'The interviewer asks: "p99 latency doubled right after lunch. Walk me through how you would find the cause."',
      options: [
        'Restart all services and see if it goes away',
        'Check the latency dashboard for when it started and whether it lines up with a deploy, open slow exemplar traces to find the span that grew, then read that service’s logs by trace id',
        'Increase the timeout so requests stop failing',
        'Add more hosts until p99 recovers',
      ],
      answer: 1,
      explain: 'Metrics locate the when, traces the where, logs the why. Scaling or restarting blindly can hide the cause.',
    },
    {
      q: 'The interviewer asks: "How does a trace continue across a Kafka hop?"',
      options: [
        'It can’t; traces stop at message brokers',
        'Kafka assigns its own trace id',
        'The consumer looks up the producer’s logs by timestamp',
        'The producer writes the trace context into the message headers and the consumer extracts it to start a child or linked span',
      ],
      answer: 3,
      explain: 'Context propagation works for messages too; headers carry it, and batch consumers use span links.',
    },
    {
      q: 'The interviewer asks: "Your fast-burn alert fires at a burn rate of 14.4 on a 30-day budget. What does that mean?"',
      options: [
        'At this rate the whole month’s budget is gone in about 2 days; about 2% is spent every hour',
        'Errors are at 14.4%',
        'The budget will last 14.4 days',
        'Latency is 14.4× the SLO',
      ],
      answer: 0,
      explain: '30 days / 14.4 ≈ 2.1 days. In one hour it spends 14.4 / 720 hours = 2% of the budget, which warrants a page.',
    },
  ],
}
