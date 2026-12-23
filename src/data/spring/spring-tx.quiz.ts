import type { Question } from '../../types.ts'

// Quiz questions for spring-tx, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'spring-transactional': [
    {
      q: 'Spring Boot 3 with JPA. What ends up in the `orders` table after `place()` is called from a controller?',
      code: `@Service
class OrderService {
    @Transactional
    public void place(Order o) throws IOException {
        orderRepository.save(o);
        throw new IOException("label printer offline");
    }
}`,
      options: [
        'The order row is committed, then the IOException reaches the controller',
        'Nothing: the transaction rolls back because an exception escaped',
        'Nothing: Spring wraps the IOException in a RuntimeException and rolls back',
        'The order is saved but the transaction stays open until the request ends',
      ],
      answer: 0,
      explain: 'The default rollback rule only covers `RuntimeException` and `Error`. A checked exception like `IOException` commits the transaction and is then rethrown unchanged.',
    },
    {
      q: 'Which component actually opens the JDBC connection and calls `setAutoCommit(false)` for a `@Transactional` method using plain JDBC?',
      options: [
        '`DataSourceTransactionManager`, called by the `TransactionInterceptor`',
        'The `TransactionInterceptor` itself, before calling the method',
        '`JdbcTemplate`, the first time it runs a statement',
        'The `DataSource` pool, when it detects the annotation',
      ],
      answer: 0,
      explain: 'The interceptor only decides *when* to begin, commit or roll back. The `PlatformTransactionManager` implementation does the resource work: for JDBC, `DataSourceTransactionManager.doBegin` gets the connection and turns off auto-commit.',
    },
    {
      q: 'Inside a `@Transactional` method, `jdbcTemplate.update(...)` and `orderRepository.save(...)` both run. How does `JdbcTemplate` end up on the same connection?',
      options: [
        'It calls `DataSourceUtils.getConnection(ds)`, which returns the connection the transaction manager bound to the current thread',
        'Spring injects a new `JdbcTemplate` per transaction with the connection inside it',
        'The connection pool always hands the same physical connection to the same bean',
        'It does not: `JdbcTemplate` always runs in its own auto-commit connection',
      ],
      answer: 0,
      explain: '`TransactionSynchronizationManager` keeps a thread-local map from `DataSource` to `ConnectionHolder`. `JdbcTemplate` looks it up through `DataSourceUtils`, so it joins the transaction without any parameter passing.',
    },
    {
      q: 'What does this print when `report()` is called through the Spring proxy?',
      code: `@Transactional
public void report() {
    System.out.print(TransactionSynchronizationManager.isActualTransactionActive() + " ");
    CompletableFuture.runAsync(() ->
        System.out.print(TransactionSynchronizationManager.isActualTransactionActive())
    ).join();
}`,
      options: ['true false', 'true true', 'false false', 'false true'],
      answer: 0,
      explain: 'The transaction is bound to the calling thread with `ThreadLocal`s. `runAsync` runs on a `ForkJoinPool` thread that has no binding, so code there sees no transaction.',
    },
    {
      q: 'What happens when a controller calls `importAll()` on the `OrderService` bean?',
      code: `@Service
class OrderService {
    public void importAll(List<Order> list) {
        list.forEach(this::importOne);
    }
    @Transactional
    public void importOne(Order o) { ... }
}`,
      options: [
        'No transaction starts: `this.importOne` bypasses the proxy',
        'Each `importOne` call runs in its own transaction',
        'All calls share one transaction started by `importAll`',
        'Spring fails at startup because the method is called internally',
      ],
      answer: 0,
      explain: 'The interceptor lives in the proxy. A call on `this` goes straight to the target object, so the annotation is never consulted. Move `importOne` to another bean or use `TransactionTemplate`.',
    },
    {
      q: 'What is committed after `place()` returns normally?',
      code: `@Transactional
public void place(Order o) {
    orders.save(o);
    try {
        payments.charge(o);          // throws a RuntimeException
    } catch (RuntimeException e) {
        log.warn("charge failed", e);
    }
}
// payments.charge is NOT @Transactional`,
      options: [
        'The order row, and any SQL `charge` ran before it threw',
        'Nothing: any RuntimeException inside the method rolls back the transaction',
        'Only the order row; Spring undoes the statements inside the `try` block',
        'Nothing, and the caller gets `UnexpectedRollbackException`',
      ],
      answer: 0,
      explain: 'The interceptor only sees how the proxied method ends. Here it returns normally, so it commits everything done on the connection. No interceptor ran around `charge`, so nothing marked the transaction rollback-only.',
    },
    {
      q: 'In plain Spring 6 (no Boot), you add `@Transactional` to a bean method but transactions never start. What is the most likely missing piece?',
      options: [
        '`@EnableTransactionManagement` on a configuration class (plus a `PlatformTransactionManager` bean)',
        'Making the method `final` so the proxy can intercept it',
        'Adding `@Repository` to the service class',
        'Declaring the method `synchronized`',
      ],
      answer: 0,
      explain: '`@EnableTransactionManagement` registers the infrastructure that creates transactional proxies. Spring Boot does this for you through auto-configuration; plain Spring does not. `final` methods actually *cannot* be intercepted by CGLIB.',
    },
    {
      q: 'What does `TransactionInterceptor` do when the target method throws an exception?',
      options: [
        'Asks the transaction attribute whether this exception should roll back, then rolls back or commits, then rethrows the exception',
        'Always rolls back and swallows the exception',
        'Always rolls back and wraps the exception in `TransactionSystemException`',
        'Leaves the transaction open for the caller to decide',
      ],
      answer: 0,
      explain: '`completeTransactionAfterThrowing` calls `rollbackOn(ex)`. If true it rolls back, otherwise it commits. Either way the original exception propagates to the caller.',
    },
    {
      q: 'Spring Boot app with a single `DataSource` and `spring-boot-starter-data-jpa`. Which `PlatformTransactionManager` does Boot auto-configure?',
      options: [
        '`JpaTransactionManager`',
        '`JtaTransactionManager`',
        '`JdbcTransactionManager`, with JPA joining it automatically',
        'None; you must declare one yourself',
      ],
      answer: 0,
      explain: 'With JPA present Boot creates a `JpaTransactionManager`. It also exposes the JDBC connection, so `JdbcTemplate` code inside the same transaction shares it. Without JPA, Boot uses `JdbcTransactionManager`.',
    },
    {
      q: 'What does this print?',
      code: `public void runBatch() {
    Integer n = txTemplate.execute(status -> {
        orders.save(new Order());
        status.setRollbackOnly();
        return 1;
    });
    System.out.println(n + " " + orders.count());
}
// orders table starts empty; runBatch has no @Transactional`,
      options: ['1 0', '1 1', 'null 0', 'It throws UnexpectedRollbackException'],
      answer: 0,
      explain: 'The template started a new transaction, so marking it rollback-only just makes it roll back quietly at the end; the callback result is still returned. `UnexpectedRollbackException` is for an outer transaction that tries to commit after an inner participant marked it.',
    },
    {
      q: 'An `@Transactional` method calls an external HTTP payment API that takes 5 seconds, then saves the result. What is the main production risk?',
      options: [
        'A pooled database connection (and any row locks taken) is held for the full 5 seconds, so the pool can run dry under load',
        'The HTTP call is rolled back if the save fails',
        'Spring times out every transaction after 1 second by default',
        'The HTTP client joins the database transaction and slows it down',
      ],
      answer: 0,
      explain: 'The connection is taken at begin and returned only at commit or rollback. Remote calls cannot be rolled back anyway, so keep them outside the transaction boundary. There is no default timeout.',
    },
    {
      q: 'Spring 6, CGLIB proxies (the Boot default). Which method gets a transaction when called from another bean?',
      code: `@Service
public class InvoiceService {
    @Transactional void a() { }          // package-private
    @Transactional private void b() { }
    @Transactional public final void c() { }
}`,
      options: [
        'Only `a()`',
        '`a()` and `b()`',
        'Only `c()`',
        'None: only non-final public methods are transactional',
      ],
      answer: 0,
      explain: 'Since Spring 6.0, protected and package-private methods are transactional with class-based proxies. Private and final methods cannot be overridden by the CGLIB subclass, so they are never intercepted. In Spring 5 only public methods counted.',
    },
    {
      q: 'Why is the transaction stored in a `ThreadLocal` instead of being passed as a parameter?',
      options: [
        'So any data access code on the same thread can join it without changing method signatures',
        'Because JDBC connections can only be used by the thread that created the pool',
        'So the transaction automatically follows the work onto `@Async` threads',
        'Because `ThreadLocal` makes commits faster than passing objects',
      ],
      answer: 0,
      explain: 'Thread binding is what makes declarative transactions transparent: repositories, `JdbcTemplate` and the `EntityManager` all look up the current resource. The cost is that the transaction does not cross thread boundaries.',
    },
    {
      q: 'What happens when `checkout()` throws?',
      code: `@Transactional
public void checkout(Cart c) {
    orders.save(Order.from(c));
    if (c.isEmpty()) {
        throw new AssertionError("empty cart");
    }
}`,
      options: [
        'The transaction rolls back: `Error` subclasses roll back by default',
        'The transaction commits: only `RuntimeException` rolls back',
        'The JVM exits before the transaction completes',
        'Spring swallows the `AssertionError` and commits',
      ],
      answer: 0,
      explain: 'The default rule is `ex instanceof RuntimeException || ex instanceof Error`. `AssertionError` is an `Error`, so the transaction rolls back and the error propagates.',
    },
    {
      q: 'An app has two data sources, each with its own transaction manager bean (`ordersTm`, `billingTm`). A method is annotated `@Transactional("ordersTm")` and writes to both databases. What happens if it throws a RuntimeException?',
      options: [
        'Only the orders write rolls back; the billing write ran outside that transaction',
        'Both writes roll back',
        'Spring fails at startup because two transaction managers exist',
        'Both writes commit because the managers conflict',
      ],
      answer: 0,
      explain: 'A transaction belongs to one `PlatformTransactionManager` and its resource. Writes to the other data source were not bound to it. Atomic writes across two databases need JTA/XA or a different design (outbox, compensation).',
    },
  ],
  'spring-tx-propagation': [
    {
      q: 'What does the caller see, and what is in the table?',
      code: `@Transactional                       // OrderService
public void place(Order o) {
    orders.save(o);
    try {
        audit.log(o);                   // AuditService, @Transactional (REQUIRED)
    } catch (RuntimeException e) { }   // audit.log throws IllegalStateException
}`,
      options: [
        '`UnexpectedRollbackException`; nothing is saved',
        'Normal return; the order is saved',
        'Normal return; nothing is saved',
        '`IllegalStateException`; nothing is saved',
      ],
      answer: 0,
      explain: 'The inner method joined the transaction, so its interceptor marked the whole transaction rollback-only. The outer commit finds the mark, rolls back, and throws `UnexpectedRollbackException` so the failure is not silent.',
    },
    {
      q: 'Same code, but `AuditService.log` is now `@Transactional(propagation = Propagation.REQUIRES_NEW)` and still throws. What happens?',
      code: `@Transactional
public void place(Order o) {
    orders.save(o);
    try { audit.log(o); } catch (RuntimeException e) { }
}`,
      options: [
        'Normal return; the order is committed, the audit row is rolled back',
        '`UnexpectedRollbackException`; nothing is saved',
        'Normal return; both rows are committed',
        'Normal return; nothing is saved',
      ],
      answer: 0,
      explain: 'The inner method ran in its own physical transaction, which rolled back alone. The outer transaction was only suspended, never marked, so it commits.',
    },
    {
      q: 'What is in the table after this runs?',
      code: `@Transactional
public void issue(Invoice inv) {
    invoices.save(inv);
    audit.record("issued");        // REQUIRES_NEW, succeeds
    throw new IllegalStateException("tax service down");
}`,
      options: [
        'Only the audit row',
        'Only the invoice row',
        'Both rows',
        'No rows',
      ],
      answer: 0,
      explain: 'The `REQUIRES_NEW` transaction committed as soon as `record` returned. The outer transaction then rolls back the invoice, but it cannot undo an already committed independent transaction.',
    },
    {
      q: 'Plain JDBC with `DataSourceTransactionManager`. `inner()` is `@Transactional(propagation = NESTED)` on another bean and throws; `outer()` catches. What is committed?',
      code: `@Transactional
public void outer() {
    jdbc.update("insert into orders ...");
    try { other.inner(); }        // inserts a payment, then throws
    catch (RuntimeException e) { }
}`,
      options: [
        'The order only: the manager rolled back to the savepoint taken before `inner()`',
        'Nothing, plus `UnexpectedRollbackException`',
        'Both the order and the payment',
        'The payment only',
      ],
      answer: 0,
      explain: '`NESTED` creates a JDBC savepoint on the same connection. The inner failure rolls back to that savepoint and leaves the outer transaction healthy, so the outer commit succeeds.',
    },
    {
      q: 'What is the key difference between `REQUIRES_NEW` and `NESTED`?',
      options: [
        '`REQUIRES_NEW` commits independently on a second connection; `NESTED` is a savepoint whose work is undone if the outer transaction rolls back',
        '`NESTED` uses a second connection; `REQUIRES_NEW` uses a savepoint',
        'They behave the same, `NESTED` is just the JPA name',
        '`REQUIRES_NEW` cannot be used inside an existing transaction',
      ],
      answer: 0,
      explain: 'A nested transaction is part of the outer one: it can roll back alone, but it only commits when the outer commits. A `REQUIRES_NEW` transaction is fully separate.',
    },
    {
      q: 'What happens when a controller calls `pay()` directly, with no transaction active?',
      code: `@Service
class PaymentService {
    @Transactional(propagation = Propagation.MANDATORY)
    public void pay(Payment p) { repo.save(p); }
}`,
      options: [
        '`IllegalTransactionStateException` before the method body runs',
        'A new transaction is started, as with REQUIRED',
        'The method runs without a transaction',
        'It runs, then fails at commit with `UnexpectedRollbackException`',
      ],
      answer: 0,
      explain: '`MANDATORY` means "must be called inside an existing transaction". With none bound to the thread, `getTransaction` throws `IllegalTransactionStateException`.',
    },
    {
      q: 'Which annotation makes this method roll back when `InsufficientFundsException` (a checked exception) is thrown?',
      code: `public class InsufficientFundsException extends Exception { }

public void withdraw(long amt) throws InsufficientFundsException {
    ledger.debit(amt);
    if (balance() < 0) throw new InsufficientFundsException();
}`,
      options: [
        '`@Transactional(rollbackFor = InsufficientFundsException.class)`',
        '`@Transactional` (the default already rolls back on any exception)',
        '`@Transactional(noRollbackFor = RuntimeException.class)`',
        '`@Transactional(propagation = Propagation.REQUIRES_NEW)`',
      ],
      answer: 0,
      explain: 'Checked exceptions commit by default. `rollbackFor` adds a rule that matches this exception and its subclasses. Propagation has nothing to do with rollback rules.',
    },
    {
      q: 'What is in the table after `refund()` throws?',
      code: `@Transactional(noRollbackFor = PartialRefundException.class)
public void refund(Order o) {
    refunds.save(new Refund(o));
    throw new PartialRefundException();   // extends RuntimeException
}`,
      options: [
        'The refund row: the transaction commits, then the exception propagates',
        'Nothing: RuntimeExceptions always roll back',
        'The refund row, and the exception is swallowed',
        'Nothing, and the caller gets `UnexpectedRollbackException`',
      ],
      answer: 0,
      explain: 'The `noRollbackFor` rule matches, so `rollbackOn` returns false and the interceptor commits. The exception is still rethrown to the caller.',
    },
    {
      q: 'What does the caller of `outer()` get?',
      code: `@Transactional
public void outer() {
    orders.save(new Order());
    inner.markBad();          // other bean, @Transactional (REQUIRED)
}
// Inner:
@Transactional
public void markBad() {
    TransactionAspectSupport.currentTransactionStatus().setRollbackOnly();
}`,
      options: [
        '`UnexpectedRollbackException`, and the order is not saved',
        'A normal return, and the order is saved',
        'A normal return, and the order is quietly rolled back',
        '`IllegalTransactionStateException` from `markBad`',
      ],
      answer: 0,
      explain: 'A participating status that is marked rollback-only marks the shared transaction rollback-only when it completes. The outer method then tries to commit and gets `UnexpectedRollbackException`.',
    },
    {
      q: 'Why can heavy use of `REQUIRES_NEW` hang an application under load?',
      options: [
        'Each call holds its outer connection while waiting for a second one from the pool; when all threads do this, the pool is exhausted and they wait forever (or until timeout)',
        '`REQUIRES_NEW` disables connection pooling',
        'It starts a new thread per call, exhausting the thread pool',
        'It forces `SERIALIZABLE` isolation, which deadlocks',
      ],
      answer: 0,
      explain: 'Suspension keeps the outer connection checked out. With a pool of N and N threads each needing a second connection, nobody can proceed. The inner transaction may also wait on row locks held by its own suspended outer transaction.',
    },
    {
      q: 'What is committed?',
      code: `@Transactional
public void outer() throws Exception {
    orders.save(new Order());
    try {
        inner.importFile();   // other bean, @Transactional, saves a row,
                              // then throws a checked IOException
    } catch (IOException e) { }
}`,
      options: [
        'Both rows: the checked exception did not mark the transaction rollback-only',
        'Nothing, plus `UnexpectedRollbackException`',
        'Only the order row',
        'Only the imported row',
      ],
      answer: 0,
      explain: 'The inner interceptor applies the default rule: a checked exception does not roll back, so the shared transaction is not marked. The outer method catches it and commits both rows.',
    },
    {
      q: 'Inside `OrderService`, `place()` (`@Transactional`) calls `this.logAttempt()`, which is annotated `@Transactional(propagation = REQUIRES_NEW)`. `place()` later throws a RuntimeException. Is the attempt log row kept?',
      options: [
        'No: the self-call bypasses the proxy, so `logAttempt` ran in `place()`\'s transaction and was rolled back with it',
        'Yes: `REQUIRES_NEW` always commits independently',
        'Yes, but only with JPA',
        'Spring throws `IllegalTransactionStateException` on the self-call',
      ],
      answer: 0,
      explain: 'Propagation is applied by the interceptor in the proxy. A call on `this` never reaches it, so the annotation is ignored. Put `logAttempt` on a separate bean (see spring-aop for other options).',
    },
    {
      q: 'Spring 6.2. How do you make every `@Transactional` method roll back on checked exceptions too, without adding `rollbackFor` everywhere?',
      options: [
        '`@EnableTransactionManagement(rollbackOn = RollbackOn.ALL_EXCEPTIONS)`',
        'Set `spring.transaction.rollback-on-checked=true` in application.properties',
        'Use `@Transactional(propagation = Propagation.REQUIRED)` explicitly',
        'It is impossible; Java forbids rolling back on checked exceptions',
      ],
      answer: 0,
      explain: 'Spring 6.2 added the `rollbackOn` attribute to `@EnableTransactionManagement`. Explicit `noRollbackFor` rules still override it for specific exceptions.',
    },
    {
      q: 'Spring Data JPA with `JpaTransactionManager`. You use `NESTED` so that a failed step rolls back to a savepoint. What is the catch?',
      options: [
        'Only the JDBC savepoint is rolled back; the persistence context still holds the entities changed in the failed step',
        'JPA ignores `NESTED` and starts a `REQUIRES_NEW` transaction instead',
        '`JpaTransactionManager` always throws `NestedTransactionNotSupportedException`',
        'The savepoint also rolls back the outer transaction',
      ],
      answer: 0,
      explain: 'JPA has no nested transactions. `JpaTransactionManager` can create a JDBC savepoint, but the `EntityManager` state is not reverted, so later flushes can write the "rolled back" changes again. The Spring docs warn against relying on it for JPA code.',
    },
    {
      q: 'Which propagation runs the method without a transaction, suspending any existing one?',
      options: ['`NOT_SUPPORTED`', '`SUPPORTS`', '`NEVER`', '`MANDATORY`'],
      answer: 0,
      explain: '`NOT_SUPPORTED` suspends a current transaction and runs non-transactionally. `SUPPORTS` would join an existing one, and `NEVER` throws if one exists.',
    },
  ],
  'spring-tx-isolation': [
    {
      q: 'PostgreSQL. What isolation does `inner()` run at?',
      code: `@Transactional                                 // OrderService
public void outer() { reports.inner(); }

@Transactional(isolation = Isolation.SERIALIZABLE)   // ReportService
public void inner() { ... }`,
      options: [
        '`READ COMMITTED`: it joins the outer transaction, so its isolation setting is ignored',
        '`SERIALIZABLE`: Spring upgrades the running transaction',
        '`SERIALIZABLE`: Spring starts a new transaction because the isolation differs',
        'Spring throws `IllegalTransactionStateException` by default',
      ],
      answer: 0,
      explain: 'Isolation is applied in `doBegin`, which only runs for a new physical transaction. With `REQUIRED`, `inner` joins the outer one at PostgreSQL\'s default. Only with `validateExistingTransaction = true` would Spring throw.',
    },
    {
      q: 'Spring Boot with JPA/Hibernate. What is in the database after `rename()` returns?',
      code: `@Transactional(readOnly = true)
public void rename(Long id, String name) {
    User u = users.findById(id).orElseThrow();
    u.setName(name);
}`,
      options: [
        'The old name: read-only sets flush mode MANUAL and marks the entity read-only, so no UPDATE runs',
        'The new name: dirty checking flushes it at commit',
        'Nothing changes and Spring throws `TransactionSystemException`',
        'The new name, but only if the driver ignores read-only',
      ],
      answer: 0,
      explain: '`HibernateJpaDialect` sets `FlushMode.MANUAL` and `setDefaultReadOnly(true)` for read-only transactions. The change stays in memory and is never flushed, with no error.',
    },
    {
      q: 'Two requests run `withdraw(1, 30)` at the same time on PostgreSQL defaults. The balance starts at 100. What final balance is possible?',
      code: `@Transactional
public void withdraw(Long id, long amt) {
    Account a = accounts.findById(id).orElseThrow();  // no @Version, no lock
    a.setBalance(a.getBalance() - amt);
}`,
      options: [
        '70: both read 100 and both write 70 (lost update)',
        'Only 40: READ COMMITTED serializes the two updates',
        'An exception for one of them, every time',
        'Only 40, because Hibernate locks the row on `findById`',
      ],
      answer: 0,
      explain: '`READ COMMITTED` only prevents dirty reads. Both transactions can read 100 before either commits; each writes 70 and the second overwrites the first.',
    },
    {
      q: 'In the lost-update scenario, you add `@Version long version;` to `Account`. What happens to the second writer?',
      options: [
        'Its `UPDATE ... WHERE id = ? AND version = ?` matches 0 rows and Spring throws `ObjectOptimisticLockingFailureException`',
        'It blocks until the first commits, then succeeds with 40',
        'Hibernate silently reloads the row and applies its change on top',
        'The database raises a unique constraint violation on `version`',
      ],
      answer: 0,
      explain: 'Optimistic locking checks the version in the `UPDATE`. Zero updated rows means someone changed it first; Hibernate raises an optimistic lock failure, which Spring translates. You retry or report a conflict.',
    },
    {
      q: 'Which repository method takes a `SELECT ... FOR UPDATE` row lock under Hibernate on PostgreSQL?',
      code: `interface AccountRepository extends JpaRepository<Account, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Account a where a.id = :id")
    Account findForUpdate(Long id);

    Account findByOwner(String owner);
}`,
      options: [
        '`findForUpdate`, held until the surrounding transaction ends',
        '`findByOwner`, because derived queries lock by default',
        'Both: Spring Data locks every query inside `@Transactional`',
        '`findForUpdate`, but the lock is released right after the SELECT',
      ],
      answer: 0,
      explain: '`PESSIMISTIC_WRITE` makes Hibernate append `FOR UPDATE`. Row locks live until commit or rollback, so it must run inside a transaction to be useful.',
    },
    {
      q: 'Which anomaly does `READ COMMITTED` still allow?',
      options: [
        'Non-repeatable read: reading the same row twice can return different committed values',
        'Dirty read: seeing another transaction\'s uncommitted write',
        'Reading rows from a transaction that later rolls back',
        'Seeing half of another transaction\'s committed changes to one row',
      ],
      answer: 0,
      explain: '`READ COMMITTED` guarantees you only see committed data, but each statement sees the latest committed state, so a second read in the same transaction can differ. The other options are all dirty reads in disguise.',
    },
    {
      q: 'What does `Isolation.DEFAULT` do?',
      options: [
        'Leaves the connection at the database\'s default isolation level',
        'Sets `READ COMMITTED` on every database',
        'Sets `SERIALIZABLE`, the SQL standard default',
        'Uses the isolation level of the previous transaction on that thread',
      ],
      answer: 0,
      explain: 'Spring does not call `setTransactionIsolation` for `DEFAULT`. The level is the database or pool default: `READ COMMITTED` on PostgreSQL, `REPEATABLE READ` on MySQL InnoDB.',
    },
    {
      q: 'You configure `JpaTransactionManager` with the plain `DefaultJpaDialect` (not Hibernate\'s) and call this method. What happens?',
      code: `@Transactional(isolation = Isolation.REPEATABLE_READ)
public Report build() { ... }`,
      options: [
        '`InvalidIsolationLevelException` when the transaction begins',
        'The isolation is applied through the JPA API',
        'The setting is silently ignored',
        'The method runs at `SERIALIZABLE` instead',
      ],
      answer: 0,
      explain: 'Standard JPA has no isolation API, so `DefaultJpaDialect` throws for non-default levels. `HibernateJpaDialect`, which Spring Boot configures, sets it on the JDBC connection instead.',
    },
    {
      q: 'Why does Spring Data JPA mark `SimpleJpaRepository` as `@Transactional(readOnly = true)` at class level and put plain `@Transactional` on `save` and `delete`?',
      options: [
        'Reads skip dirty-checking snapshots and flushing; write methods override it so their changes are flushed',
        'Read-only is required for `SELECT` statements to compile',
        'It forces all reads to go to a replica database automatically',
        'Class-level annotations are ignored, so it has no effect',
      ],
      answer: 0,
      explain: 'Read-only lets Hibernate skip work for finders. The method-level `@Transactional` on writes takes precedence, so those run read-write. Replica routing is not automatic; you would need a routing `DataSource`.',
    },
    {
      q: 'Does `readOnly = true` make the database reject an `INSERT` issued through `JdbcTemplate`?',
      options: [
        'Not reliably: it calls `Connection.setReadOnly(true)`, a hint whose enforcement depends on the driver and database',
        'Yes, Spring checks every SQL string and throws',
        'Yes, Hibernate validates it before execution',
        'No, Spring ignores `readOnly` for plain JDBC',
      ],
      answer: 0,
      explain: '`DataSourceTransactionManager` passes the flag to the driver. Some drivers enforce it, some ignore it. `setEnforceReadOnly(true)` additionally issues `SET TRANSACTION READ ONLY` for databases that understand it.',
    },
    {
      q: 'A routing `DataSource` picks the replica when `TransactionSynchronizationManager.isCurrentTransactionReadOnly()` is true. With `DataSourceTransactionManager`, every transaction still goes to the primary. Why?',
      code: `class RoutingDs extends AbstractRoutingDataSource {
    protected Object determineCurrentLookupKey() {
        return TransactionSynchronizationManager.isCurrentTransactionReadOnly()
            ? "replica" : "primary";
    }
}`,
      options: [
        'The connection is fetched in `doBegin`, before the read-only flag is set on the thread; wrap it in `LazyConnectionDataSourceProxy`',
        '`isCurrentTransactionReadOnly` only works with JPA',
        '`AbstractRoutingDataSource` caches the first key forever',
        'Read-only transactions never use a `DataSource`',
      ],
      answer: 0,
      explain: 'Synchronization state, including the read-only flag, is set up right after `doBegin` has obtained the connection. A lazy proxy defers the real `getConnection` until the first statement, when the flag is visible.',
    },
    {
      q: 'PostgreSQL, both transactions at `REPEATABLE_READ`. Both read account 1, then both update it. What happens to the second one to update?',
      options: [
        'It fails with a serialization error ("could not serialize access due to concurrent update") and must be retried',
        'It silently overwrites the first update',
        'It waits forever in a deadlock',
        'It succeeds and both updates are merged',
      ],
      answer: 0,
      explain: 'PostgreSQL\'s `REPEATABLE READ` is snapshot isolation. It waits for the first transaction, and if that one commits, the second aborts with a serialization failure. Higher isolation trades lost updates for retries.',
    },
    {
      q: 'Which statement about `@Transactional(readOnly = true)` on the method that starts the transaction is correct with Hibernate?',
      options: [
        'Loaded entities are read-only, so Hibernate keeps no snapshot copies for dirty checking',
        'Lazy loading is disabled',
        'The first-level cache (persistence context) is disabled',
        'Queries run at `SERIALIZABLE` to give a consistent view',
      ],
      answer: 0,
      explain: '`session.setDefaultReadOnly(true)` means no snapshots and no dirty checks, which saves memory and time on large reads. Lazy loading and the persistence context still work; isolation is unchanged.',
    },
    {
      q: 'Which fix for the lost update needs no version column and no explicit lock?',
      code: `// balance starts at 100; two concurrent debits of 30
@Modifying
@Query("update Account a set a.balance = a.balance - :amt " +
       "where a.id = :id and a.balance >= :amt")
int debit(Long id, long amt);`,
      options: [
        'This atomic UPDATE: the database computes the new value from the current row, so the result is 40',
        'Calling `findById` twice before saving',
        'Adding `readOnly = true` to the reading method',
        'Lowering isolation to `READ_UNCOMMITTED`',
      ],
      answer: 0,
      explain: 'The read-modify-write happens inside one `UPDATE`, which takes a row lock, so the second debit sees 70 and writes 40. The return value tells you whether the balance check passed.',
    },
    {
      q: 'Which isolation level prevents phantom reads according to the SQL standard?',
      options: ['`SERIALIZABLE`', '`REPEATABLE_READ`', '`READ_COMMITTED`', '`READ_UNCOMMITTED`'],
      answer: 0,
      explain: 'The standard only rules out phantoms at `SERIALIZABLE`. Some databases go further (PostgreSQL\'s `REPEATABLE READ` also prevents them), but you should not rely on that across databases.',
    },
  ],
}
