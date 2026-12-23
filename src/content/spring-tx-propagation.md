## The idea

When a `@Transactional` method calls another `@Transactional` method on a different bean, which transaction does the inner one use? **Propagation** answers that. And when something throws, **rollback rules** decide whether the work commits or rolls back.

| Propagation | Transaction already active | No transaction active |
|---|---|---|
| `REQUIRED` (default) | join it | start a new one |
| `REQUIRES_NEW` | suspend it, start an independent one | start a new one |
| `NESTED` | savepoint inside the current one | start a new one |
| `SUPPORTS` | join it | run without one |
| `MANDATORY` | join it | throw `IllegalTransactionStateException` |
| `NOT_SUPPORTED` | suspend it, run without one | run without one |
| `NEVER` | throw `IllegalTransactionStateException` | run without one |

Default rollback rule: roll back on `RuntimeException` and `Error`, **commit** on checked exceptions. Change it per method with `rollbackFor` / `noRollbackFor`.

## How it works inside

Every `@Transactional` call gets its own `TransactionStatus`, but several statuses can share one physical transaction. The status knows whether it is **new** (it opened the transaction, so it may commit) or **participating** (it joined, so its "commit" does nothing).

The rule that surprises people: a participating method cannot roll back on its own. If it throws a rollback-triggering exception, the manager marks the **whole** transaction rollback-only. If the outer method catches the exception and returns normally, its commit finds the mark, rolls back anyway and throws `UnexpectedRollbackException` so the failure is not silent.

```text
outer() REQUIRED ─ new tx T1 ─────────────────────────────────▶ commit?
   insert order
   try { inner() REQUIRED ─ joins T1
            insert audit
            throw IllegalStateException
         ─ interceptor: participating, so mark T1 rollback-only
   } catch (...) { /* swallowed */ }
   return normally ─▶ commit T1 ─▶ sees rollback-only
                     ─▶ ROLLBACK, throw UnexpectedRollbackException
```

The other two propagations change what "inner" means:

- **`REQUIRES_NEW`**: the manager unbinds T1's connection from the thread (suspends it), takes a second connection from the pool and starts T2. T2 commits or rolls back on its own, then T1 is rebound. Inner failure does not touch T1, and an outer failure later does not undo T2.
- **`NESTED`**: same connection, but the manager calls `Connection.setSavepoint()`. Inner failure rolls back to the savepoint; outer work survives if the outer catches. Works with `DataSourceTransactionManager`. `JpaTransactionManager` only creates a JDBC savepoint: the persistence context is not rolled back, so it is not a real nested JPA transaction. JTA usually refuses it.

Rollback rules are resolved per exception: `rollbackFor`/`noRollbackFor` rules are matched against the thrown exception and its superclasses, the closest match wins, and if none match the default (unchecked rolls back) applies.

## Code you will write

The classic audit log that must survive a failed business transaction:

```java
@Service
public class AuditService {
    private final AuditRepository audits;
    public AuditService(AuditRepository audits) { this.audits = audits; }

    @Transactional(propagation = Propagation.REQUIRES_NEW)   // commits on its own
    public void record(String event) {
        audits.save(new AuditEntry(event));
    }
}

@Service
public class InvoiceService {
    private final InvoiceRepository invoices;
    private final AuditService audit;     // separate bean: the call goes through its proxy

    public InvoiceService(InvoiceRepository invoices, AuditService audit) {
        this.invoices = invoices;
        this.audit = audit;
    }

    @Transactional(rollbackFor = InvoiceException.class)    // checked, but should roll back
    public void issue(Invoice inv) throws InvoiceException {
        audit.record("issuing " + inv.number());             // committed in T2 right away
        invoices.save(inv);
        if (inv.total().signum() <= 0) throw new InvoiceException("empty invoice");
    }
}
```

If `issue` throws, the invoice row rolls back and the audit row stays. Without `rollbackFor`, the checked `InvoiceException` would have committed the invoice.

## Coming from Rails

| Rails | Spring |
|---|---|
| Nested `transaction` block (joins outer) | `REQUIRED` |
| `transaction(requires_new: true)` | `NESTED` (both use a savepoint on the same connection) |
| A separate connection / thread to commit independently | `REQUIRES_NEW` |
| `raise ActiveRecord::Rollback` | `TransactionAspectSupport.currentTransactionStatus().setRollbackOnly()` |

Where it breaks:

- Rails' `requires_new: true` is a savepoint, not a new transaction. People coming from Rails reach for `REQUIRES_NEW` when they mean `NESTED`.
- In Rails, `raise ActiveRecord::Rollback` inside a nested (joined) block is swallowed and does **not** roll back the outer transaction. In Spring, a joined method that fails dooms the whole transaction, and you hear about it through `UnexpectedRollbackException`.
- Rails rolls back on any exception; Spring commits on checked ones by default.

## Gotchas

- **Catching an inner failure under `REQUIRED`.** The transaction is already doomed. Catching it does not save the outer work; you get `UnexpectedRollbackException` at commit. Use `REQUIRES_NEW` or `NESTED` if the inner step is allowed to fail.
- **`REQUIRES_NEW` takes a second connection.** Under load, every thread holding one connection and waiting for a second can exhaust the pool and hang.
- **`REQUIRES_NEW` cannot see uncommitted outer rows** (different connection), and may block on locks the outer transaction holds: a lock wait against yourself.
- **Propagation only applies through the proxy.** `this.record(...)` with `REQUIRES_NEW` runs in the caller's transaction. See `spring-aop`.
- **Checked exceptions commit.** Add `rollbackFor`, or set `@EnableTransactionManagement(rollbackOn = RollbackOn.ALL_EXCEPTIONS)` (Spring 6.2+) as the default.
- **`noRollbackFor` on a joined method** only affects that method's interceptor. If the exception then escapes the outer method, the outer's rules decide.

## Interview questions

- **What is the difference between `REQUIRES_NEW` and `NESTED`?** `REQUIRES_NEW` suspends the outer transaction and runs a fully independent one on another connection; it commits even if the outer later rolls back. `NESTED` uses a savepoint in the same transaction, so its work rolls back if the outer rolls back.
- **When do you get `UnexpectedRollbackException`?** When a participating method marked the shared transaction rollback-only (by throwing or calling `setRollbackOnly`) and the outer method still tries to commit.
- **Does `@Transactional` roll back on `IOException`?** Not by default. Checked exceptions commit; add `rollbackFor = IOException.class` or switch the global default.
- **Why might `REQUIRES_NEW` cause a deadlock or hang?** It needs a second pooled connection while the first is held, and the inner transaction may wait on row locks held by the suspended outer one.
- **What does `MANDATORY` give you?** A guard: the method throws if called without an existing transaction, which documents that it must run as part of a larger unit of work.

## Try it

Write two beans, `Outer` and `Inner`, against an H2 database with `JdbcTemplate`. `Outer.run()` is `@Transactional`, inserts a row, calls `inner.fail()` inside `try/catch`, and returns. `Inner.fail()` inserts a row and throws `IllegalStateException`. Run it three times with `Inner.fail()` set to `REQUIRED`, `REQUIRES_NEW` and `NESTED`, and print the table each time. Predict first: you should see `UnexpectedRollbackException` and no rows, then only the outer row, then only the outer row again.
