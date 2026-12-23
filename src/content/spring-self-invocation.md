## The idea

This is the most common Spring bug in code review, and a favourite interview question:

```java
@Service
public class OrderService {
    public void importOrders(List<OrderDto> rows) {
        for (OrderDto row : rows) saveOne(row);    // looks transactional...
    }

    @Transactional
    public void saveOne(OrderDto row) { /* insert order + lines */ }
}
```

`saveOne` never runs in a transaction when called from `importOrders`. Nothing warns you. The annotation is fine; the call never reached the proxy. Advice lives in the proxy, and `saveOne(row)` means `this.saveOne(row)`, where `this` is your raw object, not the proxy.

The same rule hits every proxy-based feature: `@Async` runs synchronously, `@Cacheable` never caches, `@Retryable` never retries, `@PreAuthorize` never checks, and your own `@Around` aspects stay silent.

## How it works inside

Recall from the previous level: the context holds a proxy, and the proxy forwards to a separate target object. Trace the call:

```text
controller ──▶ proxy.importOrders(rows)
                 │ interceptor chain for importOrders: none match, pass straight through
                 ▼
               target.importOrders(rows)
                 │ this.saveOne(row)     ← "this" is the target
                 ▼
               target.saveOne(row)       ← plain Java call, the proxy never sees it
```

The proxy only ever sees calls that come in through its own reference. Once you are inside the target, every call to your own methods is an ordinary JVM method call.

A subtler version: if `importOrders` *is* `@Transactional`, then `saveOne` runs inside the outer transaction, so things look fine until you put `@Transactional(propagation = REQUIRES_NEW)` on `saveOne`. That setting is also ignored on a self-call. There is no new transaction and no separate commit, and one bad row rolls back the whole import.

Method kind matters too, because of how each proxy type is built:

| Method | Through the proxy? |
|---|---|
| `public`, called from another bean | Yes |
| Any method, called via `this` | No |
| `private` | No. A subclass can't override it, an interface can't declare it |
| `protected` / package-private, CGLIB proxy | Yes for `@Transactional` since Spring 6.0. **Spring 5 silently ignores it on non-public methods** |
| `final` | No. CGLIB can't override it, so it runs on the proxy instance itself, whose injected fields are `null` |
| `static` | No. There is no instance to proxy |

One more case: `@PostConstruct` runs on the raw bean *before* the proxy is created. A `@Transactional` method called from `@PostConstruct` runs without a transaction.

## Code you will write

**Fix 1, usually the right one: move the method to another bean.** The call then crosses a bean boundary and goes through that bean's proxy.

```java
@Service
public class OrderImporter {
    private final OrderWriter writer;
    public OrderImporter(OrderWriter writer) { this.writer = writer; }

    public void importOrders(List<OrderDto> rows) {
        for (OrderDto row : rows) {
            try {
                writer.saveOne(row);          // through OrderWriter's proxy
            } catch (RuntimeException e) {
                log.warn("row {} failed", row.id(), e);   // only that row rolled back
            }
        }
    }
}

@Service
public class OrderWriter {
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void saveOne(OrderDto row) { /* insert order + lines */ }
}
```

**Fix 2: programmatic transactions** when you only need a boundary in one place:

```java
private final TransactionTemplate tx;   // Boot auto-configures one

public void importOrders(List<OrderDto> rows) {
    for (OrderDto row : rows) {
        tx.executeWithoutResult(status -> saveOne(row));   // no proxy needed
    }
}
```

**Fix 3: inject your own proxy.** Use `@Lazy` or `ObjectProvider`. A plain `@Autowired OrderService self` field fails at startup in Spring Boot 2.6+, because circular references are disallowed by default.

```java
@Autowired @Lazy private OrderService self;   // a lazy proxy to the real proxy
public void importOrders(List<OrderDto> rows) { rows.forEach(self::saveOne); }
```

Two last-resort options exist: `AopContext.currentProxy()`, which needs `@EnableAspectJAutoProxy(exposeProxy = true)` and throws `IllegalStateException` without it, and AspectJ weaving (`@EnableTransactionManagement(mode = AdviceMode.ASPECTJ)` plus a weaver), which rewrites bytecode so self-calls are advised. Both tie your code to the framework more than the fixes above.

## Coming from Rails

- `ActiveRecord::Base.transaction do ... end` is an explicit block. It wraps exactly the code inside it no matter who calls it. `TransactionTemplate` is the Spring equivalent.
- `before_save` and other callbacks are attached to the model class, so they fire however `save` is called. Spring advice is attached to the proxy, so it depends on **who holds which reference**.
- A module you `prepend` wraps `self.method` calls too. A Spring proxy can't, because inside the object `this` is the target.
- Splitting `OrderWriter` out is like extracting a service object in Rails, except that here it changes runtime behaviour, not just code layout.

## Gotchas

- **Catching the exception of a self-call.** `try { saveOne(row); } catch (...)` looks like a per-row rollback, but there is no per-row transaction to roll back.
- **`@Async` on a self-call** runs on the caller's thread. Nothing is queued.
- **`@Cacheable` on a self-call** hits the database every time. The cache is only checked by the proxy.
- **`private @Transactional`** compiles, raises no error and does nothing. Some IDEs flag it, the compiler doesn't.
- **Tests that call the method directly on a `new` instance** pass without any transaction and hide the bug. Test through the Spring context.

## Interview questions

- **Why doesn't `@Transactional` work when a method calls another method in the same class?** The transaction is applied by the proxy, and an internal call goes through `this`, the target object, so the interceptor is never invoked.
- **Is this a JDK proxy or a CGLIB problem?** Both. Even a CGLIB subclass forwards to a separate target instance, so `this` inside your code is never the proxy.
- **How do you fix it?** Move the method to another bean (preferred), use `TransactionTemplate`, inject a lazy self-reference, or switch to AspectJ weaving.
- **Does `@Transactional` work on private methods?** No, the proxy can't intercept them. Since Spring 6, protected and package-private methods work with class-based proxies. Spring 5 needed `public`.
- **Why might `REQUIRES_NEW` not create a new transaction?** If the method is called from the same class, the proxy never sees the call, so the propagation setting is never read and the code joins the caller's transaction.

## Try it

In any Spring Boot app, add this to a service:

```java
public void outer() { inner(); }

@Transactional
public void inner() {
    System.out.println("tx active = "
        + TransactionSynchronizationManager.isActualTransactionActive());
}
```

Call `outer()` from a controller or test and see `tx active = false`. Call `inner()` directly from the controller and see `true`. Then try each fix: move `inner` into a new `@Service`, wrap the call in a `TransactionTemplate`, inject `@Lazy` self. Last, remove `@Lazy` and read the startup error.
