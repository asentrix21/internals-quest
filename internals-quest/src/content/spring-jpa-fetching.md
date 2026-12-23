## The idea

**N+1** is one query for a list plus one more query per row to load an association. Twenty orders and their customers become 21 round trips. In Rails, Bullet flags it and `includes` fixes it. JPA has the same problem and the same family of fixes, with one extra trap: some JPA associations are **eager by default**, and eager doesn't prevent N+1. It just makes it happen every time.

Two separate decisions get mixed up here:

- **When** to load an association: `FetchType.LAZY` (on first access) or `EAGER` (whenever the owner loads).
- **How** to load it: a join in the same SQL, a second SELECT per owner, or a batched `IN (...)` SELECT.

## How it works inside

JPA defaults, which Hibernate 6 follows:

| Mapping | Default |
|---|---|
| `@ManyToOne`, `@OneToOne` | **EAGER** |
| `@OneToMany`, `@ManyToMany`, `@ElementCollection` | LAZY |

What Hibernate does with an EAGER `@ManyToOne Customer customer` depends on how you load the owner:

```text
em.find(Order.class, 1L)
  -> select o.*, c.* from orders o left join customers c on c.id = o.customer_id where o.id = ?
     (one statement: find() can use a join)

select o from Order o              (JPQL, no fetch clause)
  -> select o.* from orders o                      1 query
  -> select c.* from customers c where c.id = ?    + 1 per distinct customer not yet loaded
     (the query decides the SQL; EAGER is satisfied afterwards with extra selects)
```

So `EAGER` on a to-one association is an N+1 waiting for its first JPQL query. The usual advice: **mark every association `LAZY`**, then fetch per use case.

The fixes:

- **`join fetch`** in JPQL. `select o from Order o join fetch o.lines` loads orders and lines in one SQL join. It's an inner join, so orders with no lines disappear; use `left join fetch` to keep them. In Hibernate 6 the parent rows come back de-duplicated. (Hibernate 5 / Spring 5 returned one `Order` per joined row unless you wrote `select distinct`.)
- **`@EntityGraph`** declares the paths to fetch without writing JPQL: `@EntityGraph(attributePaths = "lines")` on a Spring Data method. Hibernate turns it into a left join. Spring Data uses the *fetch graph* semantics by default.
- **Batch fetching.** `@BatchSize(size = 25)` on a collection or entity, or globally `hibernate.default_batch_fetch_size`. When one lazy collection is touched, Hibernate loads it for up to 25 owners in the context at once: `where order_id in (?, ?, ...)`. N+1 becomes N/25 + 1 with no change to the queries. This is Rails' `preload`.
- **`@Fetch(FetchMode.SUBSELECT)`** on a collection: the first access loads the collection for every owner from the original query, using a subselect.
- **DTO projections** when you only need a few columns.

Two limits of join fetching:

- **Pagination.** `join fetch` of a collection with `setMaxResults` can't paginate in SQL, because rows are multiplied by children. Hibernate fetches everything and pages in memory, logging `HHH90003004: firstResult/maxResults specified with collection fetch; applying in memory`. Page the ids first, then fetch by ids, or use batch fetching.
- **Two bags.** Join-fetching two `List` collections at once throws `MultipleBagFetchException`, and the cartesian product would be huge anyway. Fetch one per query, or rely on batch fetching for the second.

## Code you will write

```java
@Entity
public class Order {
    @Id @GeneratedValue private Long id;

    @ManyToOne(fetch = FetchType.LAZY)          // override the EAGER default
    private Customer customer;

    @OneToMany(mappedBy = "order")
    @BatchSize(size = 25)                        // org.hibernate.annotations
    private List<Line> lines = new ArrayList<>();
}

public interface OrderRepository extends JpaRepository<Order, Long> {

    // Page of orders with customer: to-one join fetch paginates fine.
    @Query(value = "select o from Order o join fetch o.customer where o.status = :s",
           countQuery = "select count(o) from Order o where o.status = :s")
    Page<Order> findByStatusWithCustomer(@Param("s") OrderStatus s, Pageable page);

    // Detail view: one order with its lines.
    @EntityGraph(attributePaths = {"lines", "customer"})
    Optional<Order> findWithLinesById(Long id);
}
```

To catch N+1 in tests, turn on `spring.jpa.properties.hibernate.generate_statistics=true` and assert on `Statistics.getPrepareStatementCount()`, or count statements with a datasource proxy.

## Coming from Rails

| Rails | JPA / Hibernate |
|---|---|
| `belongs_to` (lazy) | `@ManyToOne`, **eager by default**; add `fetch = LAZY` |
| `has_many` (lazy) | `@OneToMany`, lazy by default |
| `eager_load(:lines)` (one LEFT JOIN) | `left join fetch` / `@EntityGraph` |
| `preload(:lines)` (separate `IN` query) | `@BatchSize` / `default_batch_fetch_size`, `SUBSELECT` |
| `includes(:lines)` (Rails picks) | No auto-choice; you pick per query |
| Bullet gem | Hibernate statistics, query-count assertions |
| `select(:id, :status)` | DTO projection `select new ...` |

Where the analogy breaks: Rails' `belongs_to` is never eager, so the JPA default surprises Rails developers. And `preload` in Rails loads all ids in one query, while Hibernate batches in chunks of the configured size and only for owners already in the persistence context.

## Gotchas

- **`EAGER` as a fix for `LazyInitializationException`.** It turns every JPQL query into N+1 and can't be undone per query.
- **`join fetch` + pagination on a collection.** Paginated in memory, with a warning. Watch for `HHH90003004` in logs.
- **Inner `join fetch` drops parents with no children.** Use `left join fetch` when an empty collection is valid.
- **Filtering a fetched collection.** `join fetch o.lines l where l.sku = 'A'` fills `o.lines` with only the matching lines, and that partial collection is now the managed state. Filter with a separate join alias or a DTO query.
- **`findAll()` then a loop over `getCustomer().getName()`.** The classic N+1. Fetch the association in the query.

## Interview questions

- **What is N+1 and how do you detect it?** One query for N parents plus one per parent for an association. Detect it with SQL logging, Hibernate statistics, or query-count assertions in tests.
- **Default fetch types in JPA?** To-one associations are EAGER; to-many associations and element collections are LAZY.
- **join fetch vs @BatchSize?** `join fetch` loads in one SQL join, which is best for to-one or one collection without paging. `@BatchSize` keeps queries separate but loads many owners' associations per `IN` query, and it works with pagination.
- **Why can't you paginate a collection join fetch in SQL?** The join returns one row per child, so `LIMIT` would cut a parent's children. Hibernate fetches all rows and pages in memory instead.
- **What is MultipleBagFetchException?** Hibernate refuses to join-fetch two `List` (bag) collections in one query, because it can't de-duplicate the cartesian product correctly.

## Try it

Seed 20 orders across 5 customers with 3 lines each. With SQL logging on, run `select o from Order o` and loop over `getCustomer().getName()` and `getLines().size()`. Count statements. Then apply, one at a time: `fetch = LAZY` plus `join fetch o.customer`, `@BatchSize(size = 25)` on `lines`, and an `@EntityGraph`. Write down the statement count after each.
