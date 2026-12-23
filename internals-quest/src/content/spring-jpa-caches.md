## The idea

Hibernate has two caches that are easy to confuse:

- The **first-level cache** *is* the persistence context. It's always on, belongs to one session (in Spring, one transaction), holds live entity objects, and goes away with the session. You met it in the lifecycle level as the identity map.
- The **second-level (L2) cache** is optional and shared by every session in the `SessionFactory`, so it lives as long as the application. It holds entity **data**, not objects, and needs a cache provider plus per-entity opt-in.

There is also a **query cache** that sits on top of L2 and stores query results as lists of ids.

None of these is Spring's `@Cacheable`. That's a method-result cache in front of your service, and it knows nothing about Hibernate.

## How it works inside

The lookup path for `em.find(Order.class, 7L)`:

```text
find(Order, 7)
  1. persistence context  (Order,7) present? -> return the same object, no SQL
  2. L2 region "Order"    entry for 7?        -> rebuild a NEW object from cached state,
                                                  put it in the context, no SQL
  3. database             SELECT ... WHERE id = 7
                          put into context; put state into L2 (if Order is cacheable)
```

Key facts about the first-level cache:

- Only lookups **by id** use it: `find`, `getReference`, lazy-loading a to-one by its foreign key. A JPQL query always runs its SQL.
- When a query returns a row whose entity is already in the context, Hibernate hands back the **existing instance and keeps its in-memory state**. It doesn't overwrite it with the fresh row. Use `refresh` to re-read.
- It grows with everything you load. Long batch jobs need `flush()` + `clear()`.

Key facts about the L2 cache:

- Off unless configured. Hibernate 6 uses JCache: add the `hibernate-jcache` module and a JCache provider (Ehcache 3, Caffeine's JCache module), then set `hibernate.cache.region.factory_class=jcache`.
- Entities opt in with `@Cache(usage = CacheConcurrencyStrategy.READ_WRITE)` (Hibernate) or `@Cacheable` (JPA, `jakarta.persistence`). With the default shared-cache mode, only marked entities are cached.
- It stores the **dehydrated state**: a column-value array keyed by id. Every session gets its own object built from it, so two transactions never share an instance.
- Collections are cached separately (put `@Cache` on the collection) and store only child ids. The children must be cacheable too, or every hit turns into one SELECT per child.
- Strategies: `READ_ONLY` (never updated, fastest), `NONSTRICT_READ_WRITE` (no locking, short stale window), `READ_WRITE` (a soft lock blocks cache reads of an entry while its update is in flight), `TRANSACTIONAL` (needs a JTA-aware provider).
- Writes through Hibernate keep it in sync. Writes that skip Hibernate (another service, a SQL script, a native update) leave it **stale**.

The **query cache** (`hibernate.cache.use_query_cache=true` plus `setCacheable(true)` per query) maps query + parameters to a list of ids. Hibernate records the last update time of each table. If any table in the query has changed since the result was cached, the entry is ignored. Hits then resolve the ids through L2, so a query cache over non-cached entities is itself an N+1.

## Code you will write

```java
@Entity
@Cache(usage = CacheConcurrencyStrategy.READ_ONLY)      // org.hibernate.annotations
public class Country {
    @Id private String code;
    private String name;
}

@Entity
@Cache(usage = CacheConcurrencyStrategy.READ_WRITE)
public class Product {
    @Id @GeneratedValue private Long id;
    private String sku;
    private long priceCents;
}

public interface CountryRepository extends JpaRepository<Country, String> {
    @QueryHints(@QueryHint(name = "org.hibernate.cacheable", value = "true"))
    List<Country> findAllByOrderByName();
}
```

```text
# application.properties
spring.jpa.properties.hibernate.cache.region.factory_class=jcache
spring.jpa.properties.hibernate.cache.use_query_cache=true
spring.jpa.properties.hibernate.generate_statistics=true
```

Good L2 candidates: reference data that's read constantly and changes rarely (countries, currencies, plans, product catalog). Bad ones: balances, order status, anything another system writes.

## Coming from Rails

| Rails | JPA / Hibernate |
|---|---|
| No identity map since Rails 4 | First-level cache = persistence context, always on |
| ActiveRecord **query cache** (per request, keyed by SQL text, cleared on any write) | Closest to the first-level cache, but Hibernate keys by id and keeps objects |
| `Rails.cache.fetch("country/#{code}")` | Spring `@Cacheable` on a service method |
| Record-level caching gems (`identity_cache`) | L2 entity cache |
| `reload` | `refresh` |

Where the analogy breaks: Rails' query cache replays the same SQL text. Hibernate's first-level cache answers id lookups and doesn't care about SQL text, so the same JPQL run twice hits the database twice. And Rails has no built-in shared cache between processes or requests that keeps itself in sync with writes. Hibernate's L2 does, but only for writes that go through Hibernate.

## Gotchas

- **Expecting the first-level cache across requests.** It dies with the transaction. A new request queries again.
- **Stale reads after bulk or external updates.** JPQL bulk updates evict the affected entity regions. A native SQL update evicts all of L2 unless you declare its synchronized entities. Updates from other applications aren't seen at all.
- **Query cache over non-cached entities.** Each hit loads N entities one by one.
- **Mixing up the annotations.** `jakarta.persistence.Cacheable` (entity, L2) and Spring's `org.springframework.cache.annotation.Cacheable` (method results) do different things.
- **Caching mutable, contended data.** `READ_WRITE` soft locks make concurrent updates miss the cache, so you pay for the cache and still hit the database.
- **Context bloat.** Loading 100,000 rows in one transaction keeps all of them, with snapshots, until it ends.

## Interview questions

- **First- vs second-level cache?** First-level is the per-session persistence context holding live objects, always on. Second-level is optional, shared across sessions in the `SessionFactory`, stores dehydrated state, and needs a provider and per-entity opt-in.
- **Does a JPQL query use the first-level cache?** The SQL always runs, but rows for entities already in the context resolve to the existing instances, keeping their in-memory state.
- **How does the query cache stay correct?** It stores ids per query and parameters, and it ignores an entry if any table the query touches was updated after the entry was cached.
- **When would you not use L2?** For frequently updated data, data written outside Hibernate, or when you need the latest value. It suits read-mostly reference data.
- **What is stored in L2 for an entity?** Its column values keyed by id, not the Java object. Each session builds its own instance.

## Try it

With `generate_statistics=true`, load the same `Product` by id in two separate transactions and log `getSecondLevelCacheHitCount()` and the statement count. Add `@Cache(usage = READ_WRITE)` and a JCache provider, then repeat. Finally, change the price with a `JdbcTemplate` update, which bypasses Hibernate, and check what the next `find` returns.
