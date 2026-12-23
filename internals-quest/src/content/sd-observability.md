## The problem

A photo-sharing app has 40 microservices. Users report that uploads "sometimes hang". Each service has logs, but they are free-text lines on 300 hosts, there is no way to link a user's request across services, and the only dashboard shows average latency, which looks fine at 120 ms.

You can't fix what you can't see. Observability is the ability to answer new questions about production from the outside: which requests are slow, where the time goes, and whether users are actually hurting. It rests on three signals: **logs**, **metrics** and **traces**, plus **SLOs** that turn them into decisions.

## How it works

**Structured logs** are events as key-value records, usually JSON, not prose. `{"level":"error","trace_id":"4bf9…","user_id":42,"route":"/upload","latency_ms":5021}` can be filtered and grouped; `"upload failed for user 42 after 5s"` can only be grepped. Every log line carries the `trace_id`.

**Metrics** are numbers aggregated over time: counters, gauges and histograms, labelled by a small set of dimensions. Two checklists:

- **RED** for request-driven services: **R**ate, **E**rrors, **D**uration.
- **USE** for resources (CPU, disk, pools, queues): **U**tilisation, **S**aturation, **E**rrors.

Measure latency as **percentiles** (p50, p95, p99), not averages. If 98 requests take 100 ms and 2 take 10 s, the mean is about 300 ms, which describes nobody, while p99 shows the 10 s users. Record latency as **histograms**: you can merge histogram buckets across hosts, but you can't average p99s from 300 hosts into a fleet p99.

**Distributed traces** follow one request across services. The edge creates a `trace_id`; each unit of work is a **span** with a start, a duration and a parent span. **Context propagation** passes the IDs in headers (W3C `traceparent`) on every HTTP call and message, so the collector can rebuild the tree.

```text
trace 4bf9…  POST /upload                         [========== 5,040 ms ==========]
  ├─ auth-service    verify token                 [= 12 ms]
  ├─ media-service   store original               [====== 4,900 ms ======]
  │    ├─ s3 PUT                                      [= 80 ms]
  │    └─ thumbnailer  resize (queued in pool)         [===== 4,790 ms =====]  ← here
  └─ feed-service    publish event                                     [= 9 ms]
```

Tracing every request is expensive, so you **sample**. Head-based sampling decides at the start (keep 1%); tail-based sampling decides after the trace finishes, so it can keep every slow or failed trace.

**SLIs, SLOs and error budgets** connect telemetry to users. An **SLI** is a measured ratio, such as "share of uploads that succeed within 2 s". An **SLO** is the target: 99.9% over 30 days. The **error budget** is the allowed shortfall: 0.1% of requests, or about 43 minutes of full outage a month. Budget left means ship features; budget gone means freeze risky changes and fix reliability.

**Alert on symptoms, not causes.** Page a human when users are hurting: error rate up, latency SLO burning fast. CPU at 90% is a cause; it belongs on a dashboard, not a pager, unless it is about to cause a symptom. Google's SRE practice uses **burn-rate** alerts: page if the budget is being spent many times faster than sustainable.

## Trade-offs

| Signal | Best for | Cost | Weakness |
|---|---|---|---|
| Logs | Details of one event, debugging, audit | Storage scales with traffic × verbosity | Hard to see trends; expensive at volume |
| Metrics | Dashboards, alerts, trends | Cheap per series; explodes with high-cardinality labels | Aggregated, so no per-request detail |
| Traces | Where time goes across services | Instrumentation and propagation everywhere; sampling | Sampled, so rare events may be missing |

Metrics tell you **that** something is wrong, traces tell you **where**, and logs tell you **why**. A good design links them: an alert links to an exemplar trace, and the trace links to its logs by `trace_id`.

## Numbers worth knowing

- **Log volume**: 10,000 req/s × 1 KB per request × 86,400 s = 864 GB a day. That is why you sample debug logs and set retention tiers.
- **Error budget, 30 days**: 99.9% → 43,200 min × 0.001 = 43.2 min. 99.95% → 21.6 min. 99.99% → 4.32 min.
- **Burn rate**: a burn rate of 14.4 spends 14.4 / 720 hours = 2% of a 30-day budget in one hour and empties it in 30 / 14.4 ≈ 2.1 days. That is a typical fast-burn page threshold.
- **Tail at scale**: if one backend call has a 1% chance of being slow, a request fanning out to 100 backends hits at least one slow call 1 − 0.99^100 ≈ 63% of the time. Your p99 becomes everyone's median.
- **Cardinality**: 50 routes × 5 status codes × 1,000 hosts = 250,000 time series. Add a `user_id` label with millions of values and the metrics system falls over.
- **Trace sampling**: 50,000 req/s × 1% × 20 spans = 10,000 spans/s to store.

## In the interview

Bring it up in the wrap-up or when the interviewer asks "how would you operate this?": "Each service emits RED metrics as histograms, structured logs with a trace id, and OpenTelemetry traces with tail sampling that keeps errors and slow requests. We define SLOs on the user-facing paths, like 99.9% of messages delivered within 1 second, and page on error-budget burn rate, not on CPU."

Follow-ups:

- **"p99 latency doubled. How do you find out why?"** Open slow exemplar traces from that window, find the span that grew, then filter that service's logs by trace id. Check whether it lines up with a deploy or a single host.
- **"Why not alert on CPU?"** High CPU may hurt nobody, and users can hurt at low CPU. Alert on what users feel; use resource metrics to diagnose.
- **"How do traces cross a Kafka hop?"** Put the trace context in message headers when producing and continue the trace when consuming, with a span link if the consumer batches.

## Common mistakes

- Quoting average latency instead of p95/p99.
- Averaging per-host percentiles to get a fleet percentile.
- Putting user ids or request ids in metric labels, which explodes cardinality.
- Paging on causes (CPU, memory) instead of user-facing symptoms, which causes alert fatigue.
- Free-text logs with no trace id, so a request can't be followed across services.
- Setting an SLO of 100%, which leaves no budget for deploys or experiments.

## Where it shows up

- **Design a notification system**: delivery tracking and alerts on DLQ depth and provider error rates.
- **Design a chat app**: SLO on end-to-end message delivery latency.
- **Design a URL shortener**: RED metrics on the redirect path, p99 under a cache miss.
- **Google SRE**: SLOs, error budgets and burn-rate alerting.
- **Dapper (Google), Zipkin, Jaeger**: distributed tracing, now standardised by OpenTelemetry.
- **Prometheus**: pull-based metrics with labels and histograms.
