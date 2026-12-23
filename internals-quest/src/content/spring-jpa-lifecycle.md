## The idea

In ActiveRecord a model object talks to the database itself: `order.save` writes a row, and the object has no idea about any other object loaded in the same request. JPA works the other way. Entities are plain objects. A separate thing, the **persistence context**, tracks them and decides when SQL runs. In Hibernate that thing is the `Session`; JPA's `EntityManager` is the same object behind a standard interface.

Every entity instance is in one of four states relative to a persistence context:

- **Transient**: `new Order()`. Not tracked, no row yet.
- **Managed**: tracked by an open persistence context. Changes get written at flush.
- **Detached**: was managed, but the context closed, was cleared, or called `detach`. Changes are ignored.
- **Removed**: managed, but scheduled for `DELETE` at flush.

Most JPA bugs come from not knowing which state an object is in.

## How it works inside

A persistence context is basically a map keyed by entity type and id, plus a snapshot of each entity's loaded state:

```text
Persistence context (one per transaction in Spring)
  (Order, 1) -> Order@4a1f   snapshot: {status=NEW, customer_id=7}
  (Order, 2) -> Order@9c03   snapshot: {status=PAID, customer_id=7}
  (Customer, 7) -> Customer@11e2
  action queue: [insert Line#5]
```

That map gives the **identity guarantee**: inside one context there is at most one Java object per row. `em.find(Order.class, 1L)` checks the map first. On a hit it returns the same instance with no SQL. On a miss it runs a SELECT, stores the result, and takes a snapshot. Call `find` twice with the same id and you get `==` objects and one query.

The state transitions:

```text
            persist()                 flush/commit
 transient ----------> managed  -----------------> row in DB
                         |  ^
     close / clear /     |  | merge() returns a NEW managed copy
     detach()            v  |
                       detached
                         
 managed --remove()--> removed --flush--> DELETE
```

**`persist(e)`** makes *that very object* managed. With a `SEQUENCE` id, Hibernate fetches an id and queues the INSERT for flush. With `IDENTITY` (auto-increment) it must run the INSERT immediately to learn the id. Passing a detached object to `persist` throws ("detached entity passed to persist").

**`merge(e)`** copies the state of `e` onto a managed instance with the same id (loading it if needed) and **returns that managed instance**. The argument stays detached. If `e` has no id, merge creates a new managed copy and the argument still has `id == null`.

**`remove(e)`** works only on a managed entity. After it, `contains(e)` is false and `find` for that id returns `null` in the same context.

In Spring you rarely see the context directly. The `EntityManager` you inject is a shared proxy. Each call looks up the context bound to the current transaction, so one `@Transactional` method means one persistence context, shared by every repository it calls. When the transaction ends, everything in it becomes detached. (Spring Boot's open-in-view changes that for web requests; see the lazy-loading level.)

Spring Data's `save()` is a thin wrapper: if the entity looks new (null id, or null wrapper-type `@Version`) it calls `persist` and returns the same object; otherwise it calls `merge` and returns the **merged copy**.

## Code you will write

```java
@Service
public class OrderService {
    private final OrderRepository orders;

    public OrderService(OrderRepository orders) { this.orders = orders; }

    @Transactional
    public Order place(Long customerId) {
        Order o = new Order();                 // transient
        o.setStatus(OrderStatus.NEW);
        orders.save(o);                        // persist: o is now managed
        o.setNote("gift");                     // still tracked, written at commit
        return o;                              // detached once the method returns
    }

    @Transactional
    public Order rename(Order detached) {      // e.g. built from a request body
        Order managed = orders.save(detached); // merge: returns a different object
        managed.setNote("edited");             // saved
        detached.setNote("ignored");           // NOT saved: still detached
        return managed;
    }
}
```

Always continue with the return value of `save` or `merge`.

## Coming from Rails

| Rails | JPA / Hibernate |
|---|---|
| Model object that saves itself | Plain entity plus a separate persistence context |
| `new_record?` | transient (Spring Data: `isNew`) |
| `persisted?` | managed, or detached with an id |
| `Order.create` / `save` | `persist`, queued until flush |
| `destroy` | `remove`, queued until flush |
| `reload` | `refresh` |
| Two `Order.find(1)` give two objects | Two `find`s in one context give the same object |

Where the analogy breaks: Rails dropped its identity map in Rails 4, so you are used to many copies of a row with nobody tracking them. In JPA the context owns your objects, and "detached" has no Rails equivalent at all: an object with an id that nothing tracks.

## Gotchas

- **Ignoring the return of `merge`/`save`.** Edits to the argument after merge are lost. Use the returned instance.
- **`save()` on a managed entity.** It's harmless but redundant: inside a transaction, changes to a managed entity are written anyway (next level).
- **Entities outliving the transaction.** Returned entities are detached. Editing them in a controller changes nothing in the database.
- **`IDENTITY` ids.** Every `persist` runs an INSERT right away, and Hibernate can't batch those inserts. Prefer `SEQUENCE` where the database has sequences.
- **Treating `==` as equality across contexts.** Identity is only guaranteed inside one context. Across transactions, compare ids.

## Interview questions

- **What is the persistence context?** A first-level cache of managed entities keyed by type and id, with loaded-state snapshots and a queue of pending writes. In Spring it is normally scoped to the transaction.
- **persist vs merge?** `persist` makes the given transient object managed and returns nothing. `merge` copies state onto a managed instance and returns it; the argument is left as it was.
- **What is a detached entity?** One with database identity that no open persistence context tracks, for example after the transaction ended. Its changes are not saved unless you merge it.
- **What does the identity guarantee mean?** Within one persistence context, a given row maps to at most one Java object, so repeated `find` calls return the same instance without extra SQL.
- **What does Spring Data `save` do?** `persist` when the entity is new, otherwise `merge`, returning the managed instance.

## Try it

In a Spring Boot 3 app with `spring.jpa.show-sql=true`, write a `@Transactional` test that calls `em.find(Order.class, id)` twice and asserts the two results are `==`. Count the SELECTs in the log. Then load an order in one transaction, change it after the transaction ends, call `save` in a second transaction, and check which object `save` returned.
