import type { Drill } from '../drills.ts'

export const drill: Drill = {
  id: 'notification-system',
  module: 'sd-cases',
  title: 'Design a notification system',
  brief:
    'Design a service that other teams call to notify users by push, email and SMS. It must respect user preferences, opt-outs and quiet hours, render templates, fan out one request to millions of users, retry failures without spamming anyone twice, stay within provider limits, fail over between providers, and report what was delivered.',
  steps: [
    {
      title: 'Clarify requirements',
      minutes: 5,
      prompt: 'List the functional and non-functional requirements you would agree with the interviewer. Who calls this service, and what kinds of notifications go through it?',
      hints: [
        'Is a one-time password the same kind of message as a weekly marketing email?',
        'What does "delivered" mean for push vs email vs SMS?',
        'Which is worse here: a duplicate message or a late one?',
      ],
      model: `**Functional**
- Internal services send a notification to **one user, a list of users, or a segment** ("all users in Canada").
- Channels: **push** (iOS, Android), **email**, **SMS**. The caller names a template and parameters; we render per user and per locale.
- Users set **preferences**: per channel, per category (security, orders, marketing), and **quiet hours** in their time zone. Unsubscribes are honoured on every send.
- **Scheduled** sends ("tomorrow 9 am local time").
- **Delivery tracking**: sent, delivered, opened, bounced, failed, queryable per notification.

**Non-functional**
- **Priorities differ.** An OTP or fraud alert must arrive in seconds; a marketing blast can take an hour. A marketing backlog must never delay an OTP.
- **At-least-once internally, close to exactly-once for the user.** Losing a security alert is bad; sending it five times is also bad. Duplicates must be rare and bounded.
- **High availability** on the intake API; callers should not need their own retry queues.
- Respect **provider rate limits** and **cost**: SMS costs real money per message.
- **Compliance**: opt-out must take effect quickly (minutes, not days). CAN-SPAM, GDPR and carrier rules apply.

**Out of scope**, said out loud: the campaign-building UI, A/B testing, in-app inbox UI (we can feed one later).`,
    },
    {
      title: 'Estimate the scale',
      minutes: 5,
      prompt: 'Assume 500 million users and 1 billion notifications a day: 85% push, 14% email, 1% SMS. Estimate the sends per second per channel, the peak, the storage for 90 days of delivery logs, and how long a broadcast to 100 million users takes.',
      hints: [
        'A day is 86,400 seconds; round to 100k if you want, but say so.',
        'Marketing blasts make traffic spiky: assume a peak several times the average.',
        'Your throughput ceiling is often the provider, not your own servers.',
      ],
      model: `- **Total:** 1B / 86,400 s ≈ **11,600 per second** on average. Blasts and morning schedules make it spiky: plan for **~50k/s peak** (about 4–5×).
- **Per channel (average):**

| Channel | Per day | Per second |
|---|---|---|
| Push (85%) | 850M | 850M / 86,400 ≈ 9,800/s |
| Email (14%) | 140M | ≈ 1,600/s |
| SMS (1%) | 10M | ≈ 120/s |

- **SMS cost:** at roughly $0.0075 per message, 10M × $0.0075 = **$75,000 a day**. That is why SMS is a last resort and why duplicates cost money.
- **Delivery log:** ~500 bytes per notification (ids, channel, template, status history). 1B × 500 B = **500 GB a day**; 90 days × 500 GB = **45 TB**. Time-series shaped, written once, updated a few times, then cold.
- **Preferences:** 500M users × ~1 KB = **500 GB**. Small enough to cache the hot part.
- **Device tokens:** 500M users × 2 devices × ~200 bytes = **200 GB**.
- **Broadcast:** 100M users at 50k/s = 2,000 s ≈ **33 minutes**. Fine for marketing, and it tells us the blast must run in its own lane so it doesn't use the OTP lane's capacity.

Takeaway to say out loud: *this is a write-heavy asynchronous pipeline; the hard parts are priority isolation, duplicates and external limits, not raw storage*.`,
    },
    {
      title: 'Define the API',
      minutes: 4,
      prompt: 'Write the intake API other services call, the preference API, and how providers report delivery back to you. What status does the intake call return, and why?',
      hints: [
        'Should the caller wait for the SMS to be sent?',
        'How does a caller retry safely after a timeout?',
        'Providers report bounces and deliveries asynchronously.',
      ],
      model: `\`\`\`http
POST /v1/notifications
Idempotency-Key: order-123-shipped
{ "recipients": { "userIds": [42] },            # or { "segmentId": "ca-active" }
  "templateId": "order_shipped", "params": { "orderId": "123" },
  "category": "orders", "priority": "transactional",   # critical | transactional | marketing
  "channels": ["push", "email"], "sendAt": null, "expiresAt": "2026-12-19T12:00Z" }
→ 202 { "notificationId": "ntf_8f2…" }
→ 400 bad template or params, 409 same key with a different body, 429 caller over quota

GET  /v1/notifications/{id}            → status per recipient and channel
GET  /v1/users/{id}/preferences
PUT  /v1/users/{id}/preferences        { "marketing": { "email": false }, "quietHours": { "start": "22:00", "end": "07:00", "tz": "America/Toronto" } }
POST /v1/users/{id}/devices            { "platform": "ios", "token": "…" }

POST /webhooks/{provider}              # SES (via SNS), Twilio status callbacks, SendGrid events
\`\`\`

- **202 Accepted**, not 200: we take the request durably and deliver later. Making callers wait on Twilio would couple their latency and availability to ours and the provider's.
- The **Idempotency-Key** makes caller retries safe: the same key within 24 hours returns the same \`notificationId\` and sends nothing new.
- **expiresAt** matters for OTPs: an OTP that arrives 10 minutes late is useless and confusing, so we drop it instead of retrying forever.`,
    },
    {
      title: 'Design the data model',
      minutes: 4,
      prompt: 'What do you store, where, and keyed by what? Think about templates, preferences, device tokens, the delivery log and deduplication.',
      hints: [
        'Which reads happen on every single send?',
        'Which data is relational and small, and which is huge and append-mostly?',
        'Deduplication needs a fast "have I seen this?" check.',
      ],
      model: `\`\`\`sql
-- small, relational, edited by people: Postgres
templates(template_id, channel, locale, version, subject, body, primary key (template_id, channel, locale, version))

-- read on every send: Postgres or DynamoDB, cached in Redis
preferences(user_id primary key, opt_outs jsonb, quiet_start time, quiet_end time, tz text, updated_at)
devices(user_id, device_id, platform, token, last_seen, primary key (user_id, device_id))

-- huge, append-mostly, time-bounded: Cassandra or DynamoDB with a 90-day TTL
delivery_log(
  user_id, notification_id, channel,
  status, provider, provider_msg_id, attempts, updated_at,
  primary key ((user_id), notification_id, channel)
)
\`\`\`

- **Templates and preferences** are small and change rarely. A relational store gives constraints and easy admin tooling; Redis in front keeps the per-send lookup under a millisecond.
- **Opt-outs must not be stale for long.** Cache preferences with a short TTL (say 60 s) and delete the cache entry on update, so an unsubscribe takes effect within a minute.
- **Delivery log** is 45 TB, write-heavy and read by user or by notification id. A wide-column store partitioned by \`user_id\` fits, with a TTL so old rows expire without delete jobs. A second table keyed by \`provider_msg_id\` maps webhooks back to rows.
- **Dedup keys** live in Redis: \`SET dedup:{notificationId}:{userId}:{channel} NX EX 86400\`. Cheap, and they expire on their own.`,
    },
    {
      title: 'Fan-out and delivery',
      minutes: 7,
      prompt: 'Walk one request through the pipeline from intake to the provider. How do you fan out to millions of users, keep OTPs ahead of marketing, retry failures, and avoid sending the same message twice?',
      hints: [
        'Expanding a segment of 100M users is itself a big job. Do it in pages.',
        'Separate queues per priority, or one queue with priorities?',
        'Kafka has no per-message delay. How do you retry in 5 minutes?',
      ],
      model: `**Pipeline**
1. **Intake** validates, stores the request and its idempotency key, publishes one event to Kafka, returns 202.
2. **Fan-out workers** expand the recipients. A segment is read in pages (say 1,000 user ids each) and each page becomes one message on the next topic. No worker ever holds 100M ids in memory, and a crash replays one page, not the whole blast.
3. **Per-user processing**: load preferences (cached), drop opted-out channels, check quiet hours, check the per-user rate limit, render the template in the user's locale, then publish one message per channel.
4. **Channel workers** call APNs, FCM, SES or Twilio and record the result.

**Priority isolation**
- Separate topics per channel and priority: \`push.critical\`, \`push.transactional\`, \`push.marketing\`, and so on, each with **its own consumer pool**.
- A Kafka partition is FIFO, so "priority inside one queue" doesn't exist. Separate lanes mean a 33-minute marketing backlog cannot delay an OTP. The cost is more topics and capacity that sits idle in quiet lanes.

**Retries**
- Classify the error. **Permanent** (invalid token, hard bounce, unsubscribed number): don't retry; mark failed, and remove the bad token. **Transient** (timeout, 5xx, 429): retry.
- **Exponential backoff with jitter** through delay topics: \`retry-1m\`, \`retry-10m\`, \`retry-1h\`. A consumer reads the message and waits until its due time before sending it back. Jitter stops all retries from hitting a recovering provider at the same moment.
- After the last attempt, or once \`expiresAt\` has passed, the message goes to a **dead-letter queue** with the error, for alerting and manual replay.

**Deduplication**
- Kafka delivers at least once, so a worker can see the same message twice after a rebalance. Before calling the provider, the worker runs \`SET dedup:… NX\`. If the key exists, it skips.
- A crash **after** the provider call but **before** recording success can still cause one duplicate. Say this plainly: exactly-once to a phone is not possible. We make duplicates rare, and we pass our id to providers that accept one (FCM collapse keys, APNs \`apns-collapse-id\`) so the device shows one notification instead of two.`,
    },
    {
      title: 'Draw the high-level design',
      minutes: 8,
      prompt: 'Sketch the components and walk through two paths: an OTP SMS for one user, and a marketing push to 100 million users.',
      hints: [
        'Where are the preference and rate-limit checks?',
        'Which components are stateless and which hold state?',
        'Where do delivery receipts flow back in?',
      ],
      model: `\`\`\`text
callers ─▶ intake API ─▶ Kafka: requests ─▶ fan-out workers ─▶ Kafka: per-user
   │          │                                  │                 │
   │          ▼                                  ▼                 ▼
   │     idempotency store              segment service     user processor
   │     (Redis + Postgres)             (paged user ids)    (prefs, quiet hours,
   │                                                         rate limit, render)
   │                                                               │
   │                  ┌────────────────┬───────────────┬───────────┘
   │                  ▼                ▼               ▼
   │          push.{priority}   email.{priority}  sms.{priority}   (Kafka topics)
   │                  │                │               │
   │                  ▼                ▼               ▼
   │            push workers     email workers    sms workers ─▶ retry topics ─▶ DLQ
   │              │     │            │    │          │     │
   │            APNs   FCM         SES  SendGrid   Twilio  backup SMS provider
   │                                 │                │
   │                 webhooks ◀──────┴────────────────┘
   │                     │
   └── status API ◀── delivery log (Cassandra, 90-day TTL) ─▶ analytics

  scheduler: scheduled_sends table ─▶ polls due rows ─▶ requests topic
\`\`\`

- **OTP SMS:** intake → the critical lane skips the bulk fan-out step (one user) → user processor (security category ignores marketing opt-outs and quiet hours) → \`sms.critical\` → SMS worker takes a token from the Twilio bucket → send → log "sent" → Twilio webhook later marks "delivered". End to end, a second or two.
- **Marketing push to 100M:** intake → fan-out pages the segment into 100,000 pages of 1,000 ids → user processors drop opted-out users and defer users in quiet hours → \`push.marketing\` → push workers send in batches over HTTP/2 to APNs and FCM. It drains over about half an hour and never touches the critical lanes.
- All workers are **stateless**. State lives in Kafka (in-flight work), Redis (dedup, rate limits, cache) and the databases.`,
    },
    {
      title: 'Deep dives',
      minutes: 8,
      prompt: 'Pick the areas most likely to break in production and explain how you handle each: rate limits, provider outages, quiet hours and scheduling, and delivery tracking.',
      hints: [
        'Two kinds of rate limit: protecting users, and staying within the provider\'s limits.',
        'How do you know a provider is down rather than slow?',
        'A user in Tokyo and a user in Toronto get the same 9 am campaign.',
      ],
      model: `- **Per-user rate limit:** a sliding-window counter in Redis per user and category, e.g. at most 3 marketing pushes a day. Over the limit, marketing is dropped (not delayed). Critical messages are never limited this way.
- **Per-provider rate limit:** a **token bucket** in Redis per provider account, sized to the contract (SMS sender ids and short codes have hard per-second limits). Workers that can't get a token **pause** instead of failing, so backpressure builds up in Kafka, which is designed to hold it. When a provider returns 429, shrink the bucket for a while.
- **Provider failover:** track error rate and latency per provider. A **circuit breaker** opens when, say, 20% of calls fail over a minute; traffic moves to the backup (Twilio → second SMS vendor, SES → SendGrid). Half-open probes test recovery. Push has **no** backup: APNs is the only way to reach an iPhone. For critical messages, fall back to **another channel** (push failed → SMS). Cost: two vendor integrations to maintain, templates checked on both, and sender reputation (email IP warm-up) to keep on both.
- **Quiet hours:** stored per user with a time zone. A non-critical message that lands in quiet hours is **rescheduled** to the end of the window, not dropped. Critical categories bypass it.
- **Scheduling:** \`scheduled_sends(due_minute, id, payload)\` indexed by due time. Scheduler instances claim due rows with \`SELECT … FOR UPDATE SKIP LOCKED\` so two instances never take the same row, then publish to Kafka. "9 am local" campaigns are split by time zone into about 24 separate jobs, which also spreads the load across the day.
- **Delivery tracking:** sent comes from the provider's API response; delivered, bounced and opened come from **webhooks** (SES via SNS, Twilio status callbacks), and opens from a tracking pixel or a redirect on links. Webhooks go straight onto Kafka, are matched by \`provider_msg_id\`, and update the log. APNs 410 or FCM \`UNREGISTERED\` → delete the device token, or we keep paying to send to dead devices. Hard bounces and spam complaints → suppress the address, which protects sender reputation.`,
    },
    {
      title: 'Trade-offs and wrap-up',
      minutes: 4,
      prompt: 'Summarise your design in four sentences, then name the main trade-offs and what you would change at 10× the volume.',
      hints: [
        'What did you give up to keep OTPs fast?',
        'Where does the system admit it can duplicate or drop?',
      ],
      model: `**Summary:** an intake API accepts requests durably and returns 202, with an idempotency key for safe caller retries. Kafka pipelines fan requests out in pages, apply preferences, quiet hours and per-user limits, render templates, and route each message into a per-channel, per-priority lane. Stateless channel workers send through rate-limited, circuit-broken providers, retry transient errors with backoff and jitter, and dead-letter the rest. Webhooks feed a TTL'd wide-column delivery log that powers status queries and analytics.

**Trade-offs:**
- **Separate lanes** cost idle capacity and more topics, in exchange for OTPs that never queue behind marketing.
- **At-least-once with dedup keys** accepts a rare duplicate after a crash, instead of risking lost security alerts. Exactly-once to a device isn't on offer.
- **Short-TTL preference cache** costs more database reads, in exchange for opt-outs that take effect within a minute.
- **Async 202** means callers get a status later, not a result now.

**At 10×:** shard Kafka topics and Redis by user id across more nodes; run regional pipelines close to providers' regional endpoints; negotiate higher provider limits or add a third SMS vendor; move preferences into the fan-out stage as a bulk lookup (batch reads of 1,000 users) instead of one read per user; push cold delivery logs to object storage after 7 days.`,
    },
  ],
  rubric: [
    'Separated notification types by urgency (critical vs transactional vs marketing) before designing',
    'Estimated per-second volume per channel and a peak, with the arithmetic shown',
    'Noticed that SMS cost or provider limits, not servers, cap throughput',
    'Made intake asynchronous (202) with an idempotency key for caller retries',
    'Checked preferences and opt-outs on every send, and kept the cache fresh enough for unsubscribes',
    'Fanned out large segments in pages through a queue, not in one request',
    'Isolated priorities with separate queues or consumer pools so marketing cannot delay OTPs',
    'Retried transient errors with exponential backoff and jitter, and sent the rest to a dead-letter queue',
    'Deduplicated at the worker, and said honestly that exactly-once delivery to a device is impossible',
    'Rate-limited per user and per provider, using backpressure instead of failures',
    'Described provider failover with a circuit breaker, and noted push has no backup provider',
    'Handled quiet hours and scheduled sends in the user\'s time zone, and tracked delivery through webhooks',
  ],
}
