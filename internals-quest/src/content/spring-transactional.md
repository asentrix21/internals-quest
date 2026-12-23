## The idea

`@Transactional` says "run this method inside a database transaction: commit if it returns, roll back if it fails". You write no `begin`, `commit` or `rollback` calls. Spring wraps the bean in a proxy, and the proxy does that work around your method.

Three pieces make it work:

- **`TransactionInterceptor`**: the advice inside the proxy. It reads the annotation's settings and decides when to start, join, commit or roll back.
- **`PlatformTransactionManager`**: the strategy that talks to the actual resource. `DataSourceTransactionManager` (plain JDBC), `JpaTransactionManager` (JPA/Hibernate) or `JtaTransactionManager` (XA, app servers). The interceptor never touches JDBC itself.
- **`TransactionSynchronizationManager`**: a set of `ThreadLocal`s that holds "the current connection" for this thread, so `JdbcTemplate`, Spring Data repositories and the `EntityManager` all find the same connection without you passing it around.

How the proxy is built (JDK vs CGLIB, why `this.method()` skips it) is covered in `spring-aop`. This level is about what happens once a call does go through the proxy.

## How it works inside

A call to `orderService.place(cmd)` from a controller:

```text
controller ─▶ proxy ─▶ TransactionInterceptor.invoke()
                         │ 1. look up @Transactional attributes (cached per method)
                         │ 2. pick the PlatformTransactionManager bean
                         │ 3. tm.getTransaction(definition)
                         │      DataSourceTransactionManager.doBegin():
                         │        con = dataSource.getConnection()
                         │        con.setAutoCommit(false)
                         │        apply isolation / read-only / timeout
                         │        bind ConnectionHolder to thread (key: the DataSource)
                         │ 4. invocation.proceed() ─▶ OrderService.place()  (your code)
                         │        jdbcTemplate / repository ─▶ DataSourceUtils.getConnection(ds)
                         │        finds the bound holder ─▶ same connection, same tx
                         │ 5a. returned normally  ─▶ tm.commit(status)
                         │ 5b. threw ex           ─▶ rollbackOn(ex) ? tm.rollback : tm.commit
                         │ 6. unbind, restore autoCommit/isolation, return connection to pool
```

Step 5b matters. By default `rollbackOn(ex)` is `ex instanceof RuntimeException || ex instanceof Error`. A checked exception **commits** and is then rethrown. The next level covers rollback rules in full.

Step 3 is also where **propagation** is decided: if a transaction is already bound to the thread, `REQUIRED` (the default) joins it instead of opening a new connection. Joining is why a service calling three repositories gets one transaction, not three.

The binding is thread-local, so it has hard edges:

- Code on another thread (`@Async`, `CompletableFuture.supplyAsync`, a parallel stream, a `new Thread`) sees **no transaction**. It gets its own connection in auto-commit mode.
- The transaction is tied to one `PlatformTransactionManager`. If you have two data sources, `@Transactional("billingTm")` picks the manager by qualifier; the other data source is not covered.

With JPA, `JpaTransactionManager` binds an `EntityManagerHolder` as well as the JDBC connection. That is why the persistence context lives exactly as long as the transaction (unless open-in-view keeps it open longer), and why dirty checking flushes on commit.

## Code you will write

```java
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class OrderService {
    private final OrderRepository orders;
    private final PaymentRepository payments;
    private final TransactionTemplate tx;

    public OrderService(OrderRepository orders, PaymentRepository payments, TransactionTemplate tx) {
        this.orders = orders;
        this.payments = payments;
        this.tx = tx;
    }

    @Transactional                        // one tx around both writes
    public Order place(PlaceOrder cmd) {
        Order order = orders.save(new Order(cmd.userId(), cmd.total()));
        payments.save(Payment.pending(order));
        return order;                     // returns normally -> commit
    }

    // Programmatic: same manager, explicit boundary, no proxy needed
    public void importBatch(List<PlaceOrder> batch) {
        for (PlaceOrder cmd : batch) {
            tx.executeWithoutResult(status -> {
                orders.save(new Order(cmd.userId(), cmd.total()));
                if (cmd.total().signum() < 0) status.setRollbackOnly();   // roll back quietly
            });
        }
    }
}
```

Spring Boot auto-configures the `PlatformTransactionManager` (a `JpaTransactionManager` when JPA is on the classpath, else a `JdbcTransactionManager`) and a `TransactionTemplate`, and turns on annotation-driven transactions. In plain Spring you add `@EnableTransactionManagement` and declare the manager bean yourself.

## Coming from Rails

| Rails | Spring |
|---|---|
| `ActiveRecord::Base.transaction do ... end` | `@Transactional` method, or `TransactionTemplate.execute(...)` |
| Connection checked out per thread from the pool | `ConnectionHolder` bound to the thread by `TransactionSynchronizationManager` |
| Nested `transaction` blocks join the outer one | `Propagation.REQUIRED` joins the outer one |
| `raise ActiveRecord::Rollback` | `status.setRollbackOnly()` |
| `after_commit` callback | `@TransactionalEventListener` or `TransactionSynchronization.afterCommit` |

Where it breaks:

- Rails rolls back on **any** exception raised out of the block. Spring rolls back on unchecked exceptions and `Error` only; checked exceptions commit unless you configure otherwise.
- A Rails `transaction` block is a visible line of code. `@Transactional` only works when the call goes through the Spring proxy, so a call from inside the same class silently gets no transaction.

## Gotchas

- **Self-invocation.** `this.place(cmd)` from another method of `OrderService` bypasses the proxy. No transaction starts. See `spring-aop` for fixes.
- **Checked exceptions commit.** `throws IOException` out of a `@Transactional` method leaves the writes committed. Use `rollbackFor`, or in Spring 6.2 `@EnableTransactionManagement(rollbackOn = RollbackOn.ALL_EXCEPTIONS)`.
- **Swallowing the exception.** `catch (Exception e) { log... }` inside the method means the interceptor sees a normal return and commits.
- **Work on another thread.** An `@Async` call or a parallel stream inside the method runs outside the transaction.
- **Slow calls inside the boundary.** An HTTP call to a payment provider inside `@Transactional` holds a pooled connection (and row locks) for its whole duration. Keep the boundary around the database work.
- **`private` methods.** Never transactional through a proxy. In Spring 6, `protected` and package-private methods work with class-based (CGLIB) proxies; in Spring 5 only `public` methods did.

## Interview questions

- **What does `TransactionInterceptor` do?** It is the AOP advice behind `@Transactional`: it reads the transaction attributes, asks the `PlatformTransactionManager` for a transaction, calls the method, then commits or rolls back based on the outcome and rollback rules.
- **How do the repository and `JdbcTemplate` end up on the same connection?** The transaction manager binds a connection holder to the current thread via `TransactionSynchronizationManager`; data access code looks it up with `DataSourceUtils.getConnection` (or the bound `EntityManager`) instead of opening a new one.
- **Why is `PlatformTransactionManager` an interface?** So the same `@Transactional` code runs over JDBC, JPA or JTA; you swap the manager bean, not the business code.
- **Does an exception always roll back?** No. By default only `RuntimeException` and `Error` do; a checked exception commits before propagating.
- **Is a transaction visible inside an `@Async` method called from a transactional method?** No. The binding is thread-local and the async method runs on another thread.

## Try it

In any Spring Boot app with a database, add this to a service and call it from a controller:

```java
@Transactional
public void probe() {
    System.out.println("tx active: " + TransactionSynchronizationManager.isActualTransactionActive());
    CompletableFuture.runAsync(() ->
        System.out.println("async tx active: " + TransactionSynchronizationManager.isActualTransactionActive())
    ).join();
}
```

You will see `true` then `false`. Now call `probe()` from another method of the same class and watch the first line also print `false`.
