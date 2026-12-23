## The idea

Scaling the app tier is easy: add pods. Each pod opens its own pool of database connections, and one day the deploy that took you from 15 to 25 pods fails with `FATAL: sorry, too many clients already`. PostgreSQL's `max_connections` defaults to **100**, and connections are much more expensive than they look.

A **connection pool** keeps a small set of open connections and lends them out. Pools live in two places:

- **In the app**: HikariCP (Spring Boot's default), ActiveRecord's `ConnectionPool`. One pool per process.
- **In front of the database**: **PgBouncer** (or a cloud proxy). Thousands of client connections share a few dozen real server connections.

## How it works inside

**Why a Postgres connection is expensive.** PostgreSQL uses a **process per connection**. On connect, the postmaster forks a new backend process, which authenticates, loads catalog data into its own private caches, and then lives until you disconnect.

```text
 app pods (20 × Hikari pool of 10 = 200 sockets)
   │ │ │ │ │ ...
   ▼ ▼ ▼ ▼ ▼
 postmaster ──fork──▶ backend pid 74160  (own memory, catalog cache, work_mem per sort)
            ──fork──▶ backend pid 74162
            ──fork──▶ ...                 limit: max_connections = 100
```

Every backend costs memory even while idle, and an active one can use `work_mem` (4 MB) per sort or hash step. Building a snapshot scans the list of all backends, so a thousand idle connections still slow everyone down. MySQL uses a cheaper **thread** per connection (`max_connections` 151), but the pooling argument is the same.

**Pool sizing.** An 8-core server runs about 8 queries at a time; extra active connections just queue while holding locks and memory. HikariCP's guide starts from `(cores × 2) + effective spindle count` on the database server, then measures. Little's law: busy connections = rate × hold time, so 2,000 queries/s at 5 ms is about 10.

What the app pool does when all connections are lent out:

```text
 thread → pool.getConnection()
   idle connection?  yes → hand it out
                     no  → below maximumPoolSize? open a new one
                           else wait up to connectionTimeout (Hikari: 30 s)
                                → SQLTransientConnectionException
                                  "Connection is not available, request timed out after 30000ms"
 connection.close() → returned to the pool, not closed
```

**PgBouncer modes** decide when a server connection goes back to its pool:

| Mode | Server connection returned | Multiplexing | What breaks |
|---|---|---|---|
| `session` (default) | when the client disconnects | Low | Nothing; it behaves like a direct connection |
| `transaction` | at `COMMIT` / `ROLLBACK` | High | Anything that lives in the session, see below |
| `statement` | after every statement | Highest | Multi-statement transactions are refused |

In **transaction mode** your next transaction may run on a different backend, so session state is lost or, worse, leaks to another client:

- `SET statement_timeout = '5s'` stays on that backend for whoever borrows it next. Use `SET LOCAL` inside the transaction.
- `pg_advisory_lock()` (session-level) is held by a backend you no longer own. Use `pg_advisory_xact_lock()`.
- `LISTEN`, temp tables that outlive a transaction, and `WITH HOLD` cursors stop working.
- **Server-side prepared statements**: the JDBC driver prepares `S_1` on one backend and executes it on another, giving `prepared statement "S_1" does not exist`. PgBouncer 1.21+ can track protocol-level prepared statements when `max_prepared_statements` is set; otherwise disable them in the client.

## Code you will write

Spring Boot with HikariCP:

```yaml
spring:
  datasource:
    url: jdbc:postgresql://db:5432/shop?prepareThreshold=0   # only behind PgBouncer transaction mode
    hikari:
      maximum-pool-size: 10        # the default; per JVM
      connection-timeout: 3000     # fail fast instead of 30 s
      max-lifetime: 1500000        # under any proxy or firewall idle cut-off
  jpa:
    open-in-view: false            # do not hold the session for the whole request
```

Watching the database side:

```sql
SELECT state, count(*) FROM pg_stat_activity
WHERE backend_type = 'client backend'
GROUP BY state;
-- 'idle in transaction' rows are connections held by an app that is doing something else

ALTER DATABASE shop SET idle_in_transaction_session_timeout = '60s';
```

## Coming from Rails

| Rails | What happens |
|---|---|
| `pool: <%= ENV.fetch("RAILS_MAX_THREADS") { 5 } %>` | A pool per **process**. 10 Puma workers × 5 = 50 connections |
| Sidekiq `concurrency: 20` | Needs `pool` ≥ 20 in that process, or threads wait |
| `ActiveRecord::ConnectionTimeoutError` | Same as Hikari's timeout: all connections lent out for `checkout_timeout` (5 s) |
| `prepared_statements: false`, `advisory_locks: false` | Required behind PgBouncer in transaction mode (migrations take advisory locks) |
| `ActiveRecord::Base.connection_pool.stat` | Like Hikari's pool metrics: size, busy, idle, waiting |

Where it breaks: Rails has traditionally held a connection from the first query until the end of the request (7.2 started leasing it for shorter spans); Spring returns it at the end of the transaction, unless `open-in-view` keeps the Hibernate session (and the connection it used) for the whole request. In both, a slow HTTP call made inside a transaction holds a connection while doing nothing for the database.

## Gotchas

- **Total connections = instances × pool size.** Autoscaling the app multiplies it. Size pools against `max_connections` minus `superuser_reserved_connections` (3) and any replication or admin connections.
- **Never call external services inside a transaction.** A 2 s payment-gateway call in `@Transactional` pins the connection; 10 such requests exhaust a pool of 10.
- **Deadlock in your own pool.** A thread holding one connection that needs a second (for example `REQUIRES_NEW`) can wait forever when every thread does the same. Size the pool above the threads × connections each needs at once.

## Interview questions

- **Why is a PostgreSQL connection expensive?** Each one is a forked OS process with its own memory and caches, and every connection adds work to snapshot building and lock bookkeeping, so thousands of idle ones still hurt.
- **How do you size a connection pool?** Start from the database's capacity (about twice its cores plus disks), divide across app instances, then load-test. Little's law, rate × hold time, tells you how many are actually busy.
- **PgBouncer session vs transaction mode?** Session mode gives a client a server connection until it disconnects, so it is safe but barely multiplexes. Transaction mode lends it per transaction, which multiplexes heavily but breaks session state: `SET`, session advisory locks, `LISTEN`, and unmanaged prepared statements.
- **What breaks with prepared statements behind PgBouncer?** In transaction mode a statement prepared on one backend may be executed on another, which does not know it. Disable server-side prepares (`prepareThreshold=0`, `prepared_statements: false`) or use PgBouncer's prepared-statement support.

## Try it

On a throwaway cluster, run `SELECT pg_backend_pid();` from two separate `psql` sessions and see two different process ids, then find them with `ps`. In one session run `SELECT pg_advisory_lock(7); BEGIN; COMMIT;` and check `pg_locks`: the lock outlives the transaction, which is exactly what goes wrong when PgBouncer hands that backend to someone else. Repeat with `pg_advisory_xact_lock(7)` inside `BEGIN ... COMMIT` and see it released at commit.
