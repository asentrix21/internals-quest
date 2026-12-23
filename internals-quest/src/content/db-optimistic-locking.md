## The idea

You know the lost update and its four fixes. This level is about choosing between the two people argue about:

- **Pessimistic locking**: "someone will probably collide, so lock first." `SELECT ... FOR UPDATE`, then decide, then write. Others **wait**.
- **Optimistic locking**: "collisions are rare, so check at the end." Read freely, then write with a condition that the row has not changed since you read it. If it has, the write affects zero rows and you **retry or report a conflict**.

The usual condition is a **version column**: an integer bumped on every write. The write becomes a compare-and-set:

```sql
UPDATE accounts
SET balance = 70, version = version + 1
WHERE id = 1 AND version = 3;       -- 1 row: you won.  0 rows: someone else wrote first.
```

The big difference is **time**. A pessimistic lock lives inside one short database transaction. A version number can travel into a form or a mobile app and come back minutes later.

## How it works inside

Optimistic locking is not lock-free inside the database. The `UPDATE` still takes a row lock, as every write does. Here are two sessions that both read version 3 and then try to write, run on PostgreSQL 16 at `READ COMMITTED`:

```text
A: UPDATE ... SET balance=70, version=version+1 WHERE id=1 AND version=3
   -> UPDATE 1 (row locked, not committed yet)
B: UPDATE ... SET balance=80, version=version+1 WHERE id=1 AND version=3 RETURNING version
   -> waits on A's transaction ...
A: COMMIT
B: wakes, re-reads the newest version (version 4), re-checks WHERE: 4 = 3 is false
   -> 0 rows, UPDATE 0, after waiting 1.2 s
final row: balance 70, version 4
```

B still waited for A to finish. Optimistic locking avoids holding locks **while the user or app thinks**, not the short wait during the write.

At `REPEATABLE READ` on PostgreSQL, B fails differently: `ERROR: could not serialize access due to concurrent update`. Both outcomes mean "conflict, retry".

What **Hibernate** does with `@Version`:

1. `find()` loads the entity and remembers `version = 3`.
2. At flush, it issues `update accounts set balance=?, version=? where id=? and version=?` with 4 and 3.
3. It checks the JDBC update count. If it is 0, it throws `StaleObjectStateException` (wrapped as JPA `OptimisticLockException`); Spring translates it to `ObjectOptimisticLockingFailureException`.

The exception usually surfaces at **commit** (when flush happens), not where you changed the field.

A **retry** starts again from the read, in a **new transaction**. Retrying only the `UPDATE` reuses the stale data.

When to use which:

| Situation | Choose |
|---|---|
| Users edit a record in a form for minutes | Optimistic: version in a hidden field |
| Rare conflicts, short transactions | Optimistic: cheap, no waiting |
| One hot row (a shared counter, a popular seat) updated constantly | Pessimistic, or better an atomic `UPDATE`: optimistic causes retry storms |
| The new value is pure arithmetic on the old one | Atomic `SET stock = stock - 1 WHERE stock > 0`: no read at all |
| Must check other rows before writing (limits, invariants) | Pessimistic lock on the rows you depend on, or `SERIALIZABLE` + retry |
| Many workers claiming jobs | `FOR UPDATE SKIP LOCKED` |

## Code you will write

```java
@Entity
class Invoice {
    @Id Long id;
    String status;
    long amountCents;
    @Version long version;       // Hibernate adds "and version = ?" to every update

    void setStatus(String status) { this.status = status; }
}

@Service
class InvoiceService {
    private final TransactionTemplate tx;
    private final InvoiceRepository invoices;

    InvoiceService(TransactionTemplate tx, InvoiceRepository invoices) {
        this.tx = tx; this.invoices = invoices;
    }

    // Retry outside the transaction: each attempt re-reads in a fresh one
    public void markPaid(long id) {
        for (int attempt = 1; ; attempt++) {
            try {
                tx.executeWithoutResult(s -> invoices.findById(id).orElseThrow().setStatus("paid"));
                return;
            } catch (ObjectOptimisticLockingFailureException e) {
                if (attempt == 3) throw e;
            }
        }
    }
}
```

For a web form, send `version` to the client and back, and make the `UPDATE` check the version the **user saw**, not one you just reloaded. Otherwise you only detect conflicts between your own reload and save.

## Coming from Rails

| Rails | What the database does |
|---|---|
| `lock_version` column | Rails adds `AND lock_version = ?` and bumps it, like `@Version` |
| `ActiveRecord::StaleObjectError` | The `UPDATE` matched 0 rows |
| `f.hidden_field :lock_version` | Carries the version across the HTTP round trip |
| `update_all`, `update_columns` | Skip the version check entirely |
| `with_lock` / `lock!` | The pessimistic alternative |
| `update_counters` | An atomic `SET x = COALESCE(x, 0) + n`; no read, no version check needed |

Hibernate has the same hole as `update_all`: a bulk JPQL `update Invoice set ...` does not bump `@Version` unless you write `update versioned Invoice set ...`.

## Gotchas

- **The retry boundary is the transaction.** A retry loop inside a `@Transactional` method reuses the same persistence context and the same stale entity.
- **Retries need limits and backoff.** Under heavy contention, optimistic locking wastes work and can starve unlucky writers.
- **Timestamps are weak versions.** Two writes in the same clock tick, or clocks that disagree, slip through. Use an integer.
- **Child rows do not bump the parent.** Adding a line item does not change the invoice's version. Use `LockModeType.OPTIMISTIC_FORCE_INCREMENT` (in Rails, `belongs_to :invoice, touch: true`, which also bumps `lock_version`) if the invoice as a whole must conflict.
- **Pessimistic locks across user think time** mean a transaction open for minutes: the MVCC level's long-transaction problem.

## Interview questions

- **How does optimistic locking detect a conflict?** The write includes `WHERE version = <version read>` and bumps the version; zero affected rows means someone wrote in between.
- **Does optimistic locking mean no locks in the database?** No. The `UPDATE` still takes a row lock; it just avoids holding locks between the read and the write.
- **When is pessimistic locking better?** High contention on few rows with short transactions, where retries would waste more work than waiting.
- **How do you retry an optimistic failure correctly?** Start a new transaction, re-read, reapply the change, and write again, with a small attempt limit.
- **What beats both for a counter?** A single atomic `UPDATE ... SET n = n + 1`, which needs no read-modify-write in the app.

## Try it

In two `psql` sessions, both run `SELECT balance, version FROM accounts WHERE id = 1;`. In A, `BEGIN;` then the compare-and-set `UPDATE` with the version you read. In B, run the same `UPDATE` with a different balance: it waits. Commit A and look at B's row count. Repeat with B in `REPEATABLE READ` and compare the error.
