## The problem

You are designing an order service for an online shop. Web, iOS and Android clients will call it, partner companies will integrate with it, and other internal services will call it thousands of times a second. Once a partner ships code against your API, you can't change it on a whim.

The API is the contract every later box in your diagram serves. Interviewers expect you to write a few endpoints early, with sensible status codes, pagination for lists, a plan for change, and a safe story for retries.

## How it works

**Resources and methods.** URLs name nouns; HTTP methods are the verbs.

```http
POST   /v1/orders                     create (send an Idempotency-Key header)
GET    /v1/orders/{id}                read one
GET    /v1/users/{id}/orders?limit=20&cursor=...   list, paginated
PATCH  /v1/orders/{id}                change some fields
POST   /v1/orders/{id}/cancel         action on a resource
```

`GET`, `PUT` and `DELETE` are idempotent by definition: repeating them leaves the same state. `POST` is not, so a retried create needs an `Idempotency-Key` header; the server stores key to result and replays it (see the Idempotency & retries level). Never change state with `GET`: crawlers, prefetchers and caches call it freely.

**Status codes** tell the client what to do next:

| Code | Meaning | Client action |
|---|---|---|
| `200` / `201` | OK / created (with `Location`) | Use the body |
| `202` | Accepted, still working | Poll the status URL or wait for a webhook |
| `400` / `422` | Bad input | Fix the request; don't retry |
| `401` / `403` | Not authenticated / not allowed | Log in / give up |
| `404` / `409` | Missing / conflicts with current state | Don't retry blindly |
| `429` | Too many requests | Back off for `Retry-After` |
| `500` / `503` | Server error / unavailable | Retry with backoff, if idempotent |

**Pagination.** Lists that can grow must be paged. Two styles:

```text
 OFFSET:   SELECT ... ORDER BY id DESC LIMIT 20 OFFSET 400000
           DB reads 400,020 rows, throws away 400,000 ──▶ slow, and shifts when rows are inserted

 CURSOR:   SELECT ... WHERE id < :last_id ORDER BY id DESC LIMIT 20
           index seek to :last_id, read 20 rows ──▶ fast, stable
           response: { items: [...], nextCursor: "eyJpZCI6...", hasMore: true }
```

The cursor is **opaque** (base64 of the last sort key), so you can change its contents later. The sort key must be **unique**: page by `(created_at, id)`, not `created_at` alone, or rows sharing a timestamp at a page edge get skipped.

**Versioning.** Additive changes (a new optional field, a new endpoint) are safe if clients ignore unknown fields. Renaming, removing, changing a type or adding a required input breaks clients, so it ships as `/v2` while `/v1` keeps running for a published deprecation period.

**Picking a style.**

```text
 public partners, browsers ──▶ REST + JSON (cacheable, universal)
 many client shapes        ──▶ GraphQL gateway ──▶ internal services
 service to service        ──▶ gRPC + Protobuf over HTTP/2 (typed, fast, streaming)
```

## Trade-offs

| | REST | gRPC | GraphQL |
|---|---|---|---|
| Payload | JSON, readable | Protobuf, compact binary | JSON |
| Transport | HTTP/1.1 or 2 | HTTP/2 | Usually HTTP `POST` |
| HTTP caching | Easy, by URL | No | Hard, one URL |
| Browsers | Native | Needs a proxy (gRPC-Web) | Native |
| Best for | Public APIs | Internal, high-volume, streaming | Mobile and web with varied screens |
| Main risk | Over- and under-fetching | Harder to debug by hand | Expensive queries; needs cost limits |

| Pagination | Wins when | Loses when |
|---|---|---|
| Offset | Small, static lists; "jump to page 7" in admin tools | Deep pages; lists that change while paging |
| Cursor (keyset) | Feeds, timelines, large tables, infinite scroll | You need arbitrary page jumps or exact totals |

## Numbers worth knowing

Typical, order-of-magnitude:

- Offset cost grows with depth. Page 50,000 at 20 per page: (50,000 − 1) × 20 + 20 ≈ **1,000,000 rows read** for 20 returned. A cursor reads about **20**.
- Unpaginated lists cost bandwidth: 1,000 items × 2 KB = 2 MB per call. At 500 calls/s that is **1 GB/s**. Pages of 20: 40 KB per call, **20 MB/s**.
- Common page size limits: 20–100 by default, capped at a few hundred.
- Protobuf messages are often several times smaller than the same data as JSON, and much faster to parse; exact ratios depend on the data.
- Idempotency keys are typically kept for about 24 hours, long enough to cover client retries.

## In the interview

Write the API right after the estimates: "Here are the four endpoints. Lists are cursor-paginated, creates take an idempotency key, and everything sits under `/v1`." That takes 30 seconds and answers three follow-ups before they are asked.

- **"Why not offset pagination?"** Deep offsets scan and discard rows, and inserts at the top shift pages so users see duplicates. A keyset cursor seeks the index and starts exactly after the last item.
- **"A request takes two minutes. What does the endpoint return?"** `202 Accepted` with a job id and a status URL; a worker does the job and a webhook or polling reports completion. Long requests hit LB and client timeouts.
- **"Would you use gRPC or REST?"** REST at the public edge for reach and caching; gRPC between internal services for typed contracts, smaller payloads and streaming.

## Common mistakes

- Verbs in URLs (`/createOrder`) and state changes on `GET`.
- Returning `200` with `{"error": ...}` instead of a real status code, which breaks retries and monitoring.
- Offset pagination on a feed or a table with millions of rows.
- Cursors on a non-unique column, which silently skip rows.
- No plan for retries on `POST`, so a timeout becomes a double order.
- Choosing GraphQL "because it's modern" without mentioning caching and query-cost limits.

## Where it shows up

- **Design a news feed**: opaque cursor pagination over a feed that changes while you scroll.
- **Design a chat app**: a `/sync?cursor=` endpoint lets a reconnecting device catch up.
- **Design a URL shortener**: a create endpoint and a `GET /{code}` redirect, where 302 versus 301 is an API decision.
- **Design a notification system**: `202 Accepted` for sends that are processed asynchronously.
- Stripe: idempotency keys on every `POST`, and date-based API versions per account.
- Google's internal services: built on gRPC's predecessor, Stubby, and now gRPC.
