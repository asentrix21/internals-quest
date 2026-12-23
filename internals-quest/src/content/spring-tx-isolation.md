## The idea

Two transactions run at the same time against the same rows. **Isolation** decides how much of each other's work they can see. Stronger isolation means fewer anomalies but more locking, more aborts and less throughput.

| Level | Dirty read | Non-repeatable read | Phantom read |
|---|---|---|---|
| `READ_UNCOMMITTED` | possible | possible | possible |
| `READ_COMMITTED` | prevented | possible | possible |
| `REPEATABLE_READ` | prevented | prevented | possible (by the SQL standard) |
| `SERIALIZABLE` | prevented | prevented | prevented |

- **Dirty read**: you see another transaction's uncommitted write.
- **Non-repeatable read**: you read a row twice and get different values because someone committed in between.
- **Phantom**: you run the same `WHERE` query twice and get a different set of rows.

`@Transactional(isolation = Isolation.DEFAULT)` is the default, and it means "whatever the database's default is": `READ COMMITTED` on PostgreSQL, Oracle and SQL Server, `REPEATABLE READ` on MySQL InnoDB. Real databases differ from the table: PostgreSQL's `REPEATABLE READ` is snapshot isolation and also prevents phantoms, and its `READ UNCOMMITTED` behaves like `READ COMMITTED`.

**Read-only** (`readOnly = true`) is a separate hint: "this transaction will not write". Spring passes it to the JDBC driver and to Hibernate, which use it to skip work.

## How it works inside

Both settings are applied **only when a new physical transaction starts**:

```text
@Transactional(isolation = SERIALIZABLE, readOnly = true)
  tm.getTransaction(def)
    existing tx bound to thread?
      yes, REQUIRED ─▶ join it; isolation and readOnly of def are IGNORED
                       (unless validateExistingTransaction = true, which throws
                        IllegalTransactionStateException on a mismatch)
      no ─▶ doBegin():
              con = dataSource.getConnection()
              con.setReadOnly(true)                      readOnly hint to the driver
              con.setTransactionIsolation(SERIALIZABLE)  remember the old level
              con.setAutoCommit(false)
              [enforceReadOnly=true ─▶ "SET TRANSACTION READ ONLY"]
  ... your code ...
  commit / rollback ─▶ restore old isolation, readOnly=false, autoCommit=true
                       return connection to pool
```

Restoring matters: the next borrower from the pool must not inherit `SERIALIZABLE`.

With **JPA**, `JpaTransactionManager` delegates to a `JpaDialect`. Standard JPA has no API for isolation, so the plain `DefaultJpaDialect` throws `InvalidIsolationLevelException` for anything but `DEFAULT`. `HibernateJpaDialect` (what Spring Boot uses) prepares the JDBC connection directly and supports it.

For read-only, `HibernateJpaDialect` does two more things:

- Sets the session flush mode to `MANUAL`, so nothing is flushed at commit.
- Calls `session.setDefaultReadOnly(true)`, so loaded entities are read-only: Hibernate keeps no snapshot copies and skips dirty checking.

The side effect: if you modify an entity inside a read-only transaction, the change is **silently not saved**. No error. This is why Spring Data JPA's `SimpleJpaRepository` is `@Transactional(readOnly = true)` at class level and puts plain `@Transactional` on `save` and `delete`.

Note what read-only is not: it does not by itself guarantee that writes fail. Whether `INSERT` is rejected depends on the driver and database (or on `enforceReadOnly`).

## Code you will write

The lost update. Under `READ COMMITTED`, two requests both read balance 100, both subtract 30, both write 70. One withdrawal vanishes. Three fixes:

```java
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.LockModeType;
import jakarta.persistence.Version;
import org.springframework.data.jpa.repository.*;   // JpaRepository, Lock, Modifying, Query
import org.springframework.transaction.annotation.Transactional;

@Entity
class Account {
    @Id Long id;
    long balance;
    @Version long version;               // fix 1: optimistic locking
}

interface AccountRepository extends JpaRepository<Account, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)  // fix 2: SELECT ... FOR UPDATE
    @Query("select a from Account a where a.id = :id")
    Account findForUpdate(Long id);

    @Modifying                             // fix 3: let the database do the math
    @Query("update Account a set a.balance = a.balance - :amt where a.id = :id and a.balance >= :amt")
    int debit(Long id, long amt);
}

@Service
class ReportService {
    private final AccountRepository accounts;
    ReportService(AccountRepository accounts) { this.accounts = accounts; }

    @Transactional(readOnly = true)        // no snapshots, no flush
    public long totalBalance() {
        return accounts.findAll().stream().mapToLong(a -> a.balance).sum();
    }
}
```

With `@Version`, the second writer's `UPDATE ... WHERE version = ?` matches zero rows and Spring throws `ObjectOptimisticLockingFailureException`; you retry or report a conflict. Raising isolation to `SERIALIZABLE` also prevents the lost update, but the loser gets a serialization failure and must retry the whole transaction.

## Coming from Rails

| Rails | Spring |
|---|---|
| `transaction(isolation: :serializable)` | `@Transactional(isolation = Isolation.SERIALIZABLE)` |
| `lock_version` column | `@Version` field |
| `Account.lock.find(id)` / `with_lock` | `@Lock(LockModeType.PESSIMISTIC_WRITE)` |
| `update_counters` / `update_all("balance = balance - 30")` | `@Modifying @Query("update ...")` |
| `readonly!` on a relation, or `connected_to(role: :reading)` | `readOnly = true`, plus a routing data source for replicas |

Where it breaks:

- Rails raises if you pass `isolation:` to a nested (joined) `transaction` block. Spring silently ignores the inner isolation unless `validateExistingTransaction` is on.
- Rails `readonly!` records raise `ActiveRecord::ReadOnlyRecord` on save. Hibernate's read-only entities just skip the update with no error.

## Gotchas

- **Isolation on a joined method does nothing.** `REQUIRED` with `SERIALIZABLE` inside a `READ COMMITTED` transaction runs at `READ COMMITTED`. Put the setting on the method that opens the transaction.
- **Silent lost writes under `readOnly`.** Entity changes are not flushed. Don't put `readOnly = true` on a class and forget to override it on the methods that write.
- **Higher isolation means retries.** PostgreSQL `REPEATABLE READ` and `SERIALIZABLE` abort one of two conflicting transactions with a serialization failure; Spring translates it to a `ConcurrencyFailureException` subtype. Without retry logic you just get more errors.
- **Read-replica routing.** An `AbstractRoutingDataSource` that checks `TransactionSynchronizationManager.isCurrentTransactionReadOnly()` sees `false` at connection time, because the flag is set after `doBegin` fetches the connection. Wrap it in `LazyConnectionDataSourceProxy` (Spring 6.1.2+ also has `setReadOnlyDataSource` for this).

## Interview questions

- **What does `Isolation.DEFAULT` mean?** Use the database's own default level; Spring does not change the connection. That is `READ COMMITTED` on PostgreSQL and Oracle, `REPEATABLE READ` on MySQL InnoDB.
- **What is a lost update and how do you prevent it?** Two transactions read the same value and both write back a modified copy, so one change is lost. Prevent it with optimistic locking (`@Version`), a pessimistic lock (`SELECT ... FOR UPDATE`), an atomic `UPDATE ... SET x = x - ?`, or `SERIALIZABLE` with retries.
- **What does `readOnly = true` do with Hibernate?** Sets flush mode to `MANUAL` and marks loaded entities read-only, so no dirty-checking snapshots are kept and nothing is flushed; it also passes the read-only hint to the JDBC connection.
- **Why does isolation on an inner `@Transactional` method have no effect?** Isolation is applied only when a physical transaction begins; a `REQUIRED` method joining an existing transaction inherits its level.
- **Does `readOnly = true` prevent writes?** Not reliably. It is a hint; enforcement depends on the driver and database, or on `DataSourceTransactionManager`'s `enforceReadOnly` flag.

## Try it

In a Spring Boot app on PostgreSQL (a Testcontainers test works well), create an `Account` with balance 100. Start two threads that each call a `@Transactional` method which loads the account, sleeps 200 ms, subtracts 30 and saves. Print the final balance: you should see 70, not 40. Then add `@Version` and watch one thread fail with `ObjectOptimisticLockingFailureException`. Finally remove `@Version`, switch to `@Lock(PESSIMISTIC_WRITE)` and confirm the result is 40.
