## The problem

The interviewer says: "Design a photo-sharing app for 50 million daily users." You could draw boxes straight away, but you would not know whether you need one database or fifty, whether a cache is optional or vital, or whether images can come from your own servers. A two-minute estimate answers all three.

The goal is not precision. It is the **order of magnitude**: 100 writes per second fits on one Postgres primary; 100,000 does not. Being off by 30% never changes the design. Being off by 100× always does.

## How it works

Work from users to load, then from load to hardware.

```text
 daily users ──x actions/user──▶ requests/day ──÷ 10^5──▶ avg QPS ──x 2-3──▶ peak QPS
                                      │                                         │
                                      x bytes/item x days x replicas            ÷ QPS per server
                                      ▼                                         ▼
                                   storage                                   servers
 avg QPS ──x response size──▶ bandwidth (x 8 for bits)
```

Rules that keep the arithmetic fast:

- Use powers of ten and keep one significant figure. 86,400 seconds in a day becomes **10⁵**. (This understates QPS by about 15%; say so and move on.)
- Separate **reads** and **writes**. They usually differ by 10–100× and lead to different components.
- Always state the **peak** factor. Traffic follows time zones and events; 2–3× average is a safe default.
- Write the numbers on the board. The interviewer wants to see the chain, not only the result.

**Worked example: the photo app.** Assume 50M daily users, each viewing 50 photos and uploading 0.1 photos a day; originals are 2 MB, the served size is 200 KB.

- **Read QPS:** 50M × 50 = 2.5 × 10⁹ views a day. 2.5 × 10⁹ / 86,400 ≈ **29,000/s**, call it 30k. Peak at 3× ≈ **90k/s**.
- **Write QPS:** 50M × 0.1 = 5M uploads a day. 5 × 10⁶ / 86,400 ≈ **58/s**. Writes are trivial; reads drive the design.
- **Photo storage:** 5M × 2 MB = **10 TB a day**. × 365 ≈ **3.65 PB a year**; × 3 replicas ≈ **11 PB**. That rules out a database and points at object storage.
- **Metadata:** 5M × 500 bytes × 365 × 5 years ≈ **4.6 TB**. One large relational database, or a few shards.
- **Read bandwidth:** 30k × 200 KB = 6 GB/s = **48 Gbps** average. That belongs on a CDN, not on your app servers.
- **Servers for the API:** peak 90k / (1,000 QPS per server × 60% target) = **150 servers**, spread across zones.

Six lines, two minutes, and the design has already chosen object storage, a CDN, a read-heavy cache and a modest write path.

## Trade-offs

| Approach | When it wins | Risk |
|---|---|---|
| Quick order-of-magnitude (1 sig fig) | Every interview, at the start | Miss a factor like replication or peak |
| Detailed model (per-feature, per-region) | Real capacity planning | Burns interview time on decimals |
| Skip estimates | Interviewer explicitly says so | Can't justify sharding, caching or a CDN |
| Estimate only the hot path | Read-heavy systems | Miss a heavy background job (exports, ML) |

## Numbers worth knowing

**Time conversions:**

| Period | Seconds | Rule of thumb |
|---|---|---|
| Day | 86,400 | ≈ 10⁵ |
| Month | ≈ 2.6M | ≈ 2.5 × 10⁶ |
| Year | ≈ 31.5M | ≈ 3 × 10⁷ |

So **1M per day ≈ 12 per second**, 100M per day ≈ 1,200 per second, 1B per day ≈ 12,000 per second.

**Powers of two:**

| Power | Exact | Approx | Unit |
|---|---|---|---|
| 2¹⁰ | 1,024 | thousand | KB |
| 2²⁰ | 1,048,576 | million | MB |
| 2³⁰ | ≈ 1.07 × 10⁹ | billion | GB |
| 2⁴⁰ | ≈ 1.1 × 10¹² | trillion | TB |
| 2³² | 4,294,967,296 | ≈ 4.3 billion | 32-bit id space |

**Latency ladder** (typical, order of magnitude; based on the widely shared "latency numbers every programmer should know" list):

| Operation | Time |
|---|---|
| L1 cache reference | ~1 ns |
| Main memory reference | ~100 ns |
| Send 1 KB over a 1 Gbps network | ~10 µs |
| SSD random read (4 KB) | ~100 µs |
| Round trip in one datacenter | ~500 µs |
| Read 1 MB sequentially from SSD | ~1 ms |
| HDD seek | ~10 ms |
| Round trip across a continent or ocean | ~100–150 ms |

**Throughput rules of thumb:** one app server handles hundreds to a few thousand requests per second; one Postgres or MySQL primary a few thousand to tens of thousands of simple writes per second; one Redis node around 100k simple operations per second. A 10 Gbps NIC moves about 1.25 GB/s.

**Sizes:** a tweet-length text about 300 bytes; a user row about 1 KB; a phone photo 2–5 MB; a minute of 1080p video tens of MB.

## In the interview

Start the estimate right after requirements, unprompted: "Let me size this quickly so I know which parts need to scale." In 30 seconds: daily users, actions per user, average and peak QPS for reads and writes, storage per year with replication, bandwidth. Then **say what each number decides**: "58 writes a second, so one primary is plenty; 48 Gbps of images, so a CDN."

Follow-ups:

- **"What if usage grows 10×?"** Redo the one line that changes. 900k peak QPS means more API servers and a cache tier; uploads at 600/s still fit one database, but storage at 110 PB a year needs lifecycle tiers.
- **"How much memory to cache the hot set?"** Pick the fraction: if 20% of 100M items are hot at 1 KB each, that is 2 × 10⁷ × 10³ = 20 GB, which fits on one cache node.
- **"Are your numbers realistic?"** Sanity-check against a known fact: 30k QPS is far below Google search but well above a typical startup; that is plausible for 50M users.

## Common mistakes

- Using averages and forgetting the peak, so the fleet melts every evening.
- Mixing bits and bytes. Network links are in bits; multiply bytes by 8.
- Forgetting replication (×3) and indexes in storage estimates.
- Spending five minutes on decimals instead of one significant figure.
- Producing numbers and never using them to justify a design decision.
- Treating every operation as a network call of the same cost; memory, SSD and cross-region calls differ by up to six orders of magnitude.

## Where it shows up

- **Design a URL shortener**: 100M links a month becomes ~40 writes/s, ~4,000 reads/s and ~3 TB over 5 years.
- **Design a chat app**: message rate and media bytes show why media goes to object storage and a CDN.
- **Design a news feed**: fan-out writes per post decide between push and pull feeds.
- **Design a notification system**: sends per second and provider limits size the worker pool.
- Jeff Dean's latency table: the source of the latency ladder most engineers quote.
- Any capacity review at a large company: the same chain, with real metrics in place of guesses.
