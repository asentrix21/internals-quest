import type { Level } from '../../types.ts'

export const levels: Level[] = [
  {
    id: 'sd-load-balancers',
    track: 'sd',
    module: 'sd-scale',
    title: 'Load balancers',
    blurb: 'Spread traffic, route around dead servers, and not become the outage',
    lesson: [
      'A load balancer gives clients one address and spreads their requests over many stateless servers.',
      '- **L4** forwards TCP/UDP connections by IP and port: fast, cheap, protocol-agnostic. **L7** reads HTTP: routes by path or header, terminates TLS, retries.',
      '- Algorithms: **round robin** for uniform requests, **least connections / least outstanding requests** when durations vary, **hashing** when a key must stick to a server (see the Sharding & consistent hashing level).',
      '- **Health checks** pull failed servers out of rotation. Keep them shallow: a check that tests the database can take down every server at once.',
      '- **Sticky sessions** pin a user to one server; prefer stateless servers with sessions in Redis or a signed cookie.',
      '- The LB is itself a single point of failure: run it as a redundant pair or a managed, multi-zone service.',
    ],
    quizSize: 5,
  },
  {
    id: 'sd-cdn',
    track: 'sd',
    module: 'sd-scale',
    title: 'CDNs',
    blurb: 'Serve bytes from near the user and keep them off your origin',
    lesson: [
      'A CDN is a set of caching proxies at the edge (points of presence, **POPs**) near users. A hit never reaches your origin.',
      '- The **cache key** (usually host + path + some query params) decides what counts as the same object. Strip tracking params or the hit ratio collapses.',
      '- Freshness comes from `Cache-Control` (`max-age`, `s-maxage`). For static assets, use **content-hashed filenames** with a long TTL instead of purging.',
      '- **Pull** CDNs fetch from origin on a miss; **push** means you upload content ahead of time. An **origin shield** collapses misses from many POPs into one.',
      '- Even uncacheable, dynamic requests get faster: TLS ends near the user and the CDN keeps warm connections to the origin.',
      '- Never let a CDN cache a personalised response: mark it `Cache-Control: private` or `no-store`.',
    ],
    quizSize: 5,
  },
]
