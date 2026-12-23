import type { Question } from '../../types.ts'

// Quiz questions for spring-jpa, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'spring-jpa-lifecycle': [
    {
      q: 'What does this print, and how many SELECTs run?',
      code: `@Transactional
public void check() {
    Order a = em.find(Order.class, 1L);
    Order b = em.find(Order.class, 1L);
    System.out.println(a == b);
}`,
      options: ['`true`, one SELECT', '`true`, two SELECTs', '`false`, two SELECTs', '`false`, one SELECT'],
      answer: 0,
      explain: 'The second `find` hits the persistence context, which returns the instance it already manages without SQL. That is the identity guarantee.',
    },
    {
      q: 'Same two lookups, but the method has no `@Transactional` and runs from a scheduled job (no open-in-view). What happens?',
      code: `public void check() {
    Order a = orderRepository.findById(1L).orElseThrow();
    Order b = orderRepository.findById(1L).orElseThrow();
    System.out.println(a == b);
}`,
      options: [
        'Prints `false`; each call has its own transaction and persistence context, so two SELECTs run',
        'Prints `true`; Spring Data caches entities by id across calls',
        'Prints `true`; one persistence context lives for the whole thread',
        'Throws `TransactionRequiredException`',
      ],
      answer: 0,
      explain: 'Each repository method runs in its own read-only transaction, so each gets a fresh persistence context. There is no shared cache between them unless you configure a second-level cache.',
    },
    {
      q: 'Which status ends up in the database?',
      code: `@Transactional
public void update(Order detached) {   // id = 5, loaded in an earlier transaction
    detached.setStatus("PAID");
    Order managed = em.merge(detached);
    detached.setStatus("REFUNDED");
}`,
      options: ['`PAID`', '`REFUNDED`', 'Neither; merge needs an explicit flush', 'The status from before the method ran'],
      answer: 0,
      explain: '`merge` copies the detached state onto a managed instance and returns it. The argument stays detached, so the later `REFUNDED` change is never tracked.',
    },
    {
      q: 'What does this print? (`Order` has a `@GeneratedValue Long id` and no `@Version`.)',
      code: `@Transactional
public void place() {
    Order o = new Order();
    Order saved = orderRepository.save(o);
    System.out.println(saved == o);
}`,
      options: [
        '`true`: the id is null, so `save` calls `persist` and returns the same object',
        '`false`: `save` always returns a merged copy',
        '`false`: Spring Data returns a proxy',
        'It doesn’t compile: `save` returns `void`',
      ],
      answer: 0,
      explain: 'Spring Data treats an entity with a null id as new and calls `em.persist(entity)`, returning the argument. Only non-new entities go through `merge` and come back as a different instance.',
    },
    {
      q: 'What happens?',
      code: `Order o = txTemplate.execute(s -> em.find(Order.class, 1L));  // tx ended
txTemplate.executeWithoutResult(s -> em.persist(o));`,
      options: [
        'An exception: "detached entity passed to persist"',
        'An UPDATE for order 1',
        'A second row is inserted with a new id',
        'Nothing; the object is already persisted',
      ],
      answer: 0,
      explain: '`persist` is only for transient entities. A detached entity (it has an id but no context tracks it) must be reattached with `merge`.',
    },
    {
      q: 'This runs outside any transaction (no open-in-view). What gets written?',
      code: `public void markPaid(Long id) {
    Order o = orderRepository.findById(id).orElseThrow();
    o.setStatus("PAID");
}`,
      options: [
        'Nothing; `o` is detached as soon as `findById` returns',
        'An UPDATE when the method returns',
        'An UPDATE at the next flush of any transaction',
        '`LazyInitializationException`',
      ],
      answer: 0,
      explain: '`findById` ran in its own transaction, which ended before `setStatus`. Without an enclosing `@Transactional`, nothing tracks the object, so the change is lost.',
    },
    {
      q: 'What does this print?',
      code: `@Transactional
public void drop() {
    Line l = em.find(Line.class, 1L);
    em.remove(l);
    System.out.println(em.contains(l) + " " + em.find(Line.class, 1L));
}`,
      options: ['`false null`', '`true Line@...`', '`false Line@...`', '`true null`'],
      answer: 0,
      explain: 'After `remove` the entity is in the removed state: the context no longer counts it as contained and `find` returns `null`, even though the DELETE hasn’t been flushed yet.',
    },
    {
      q: 'With `@GeneratedValue(strategy = GenerationType.IDENTITY)`, when does the INSERT run?',
      code: `@Transactional
public void create() {
    Customer c = new Customer("Ada");
    em.persist(c);
    log.info("id = {}", c.getId());
}`,
      options: [
        'During `persist`, so the id is set before the log line',
        'At commit; the log prints `id = null`',
        'At commit, but Hibernate pre-allocates the id from a sequence',
        'Only after an explicit `em.flush()`',
      ],
      answer: 0,
      explain: 'An IDENTITY column only gets its value from the database, so Hibernate must execute the INSERT immediately at `persist`. With `SEQUENCE`, it would fetch an id and defer the INSERT to flush.',
    },
    {
      q: 'What does this print?',
      code: `@Transactional
public void add() {
    Order draft = new Order();         // id is null
    Order m = em.merge(draft);
    System.out.println(draft.getId() + " " + (m.getId() != null));
}`,
      options: ['`null true`', '`null false`', '`6 true` (some generated id)', 'It throws: merge requires an id'],
      answer: 0,
      explain: 'Merging a transient object creates a new managed copy and assigns the id to that copy. The argument is untouched, which is why you must use the return value.',
    },
    {
      q: 'Which status is saved?',
      code: `@Transactional
public void edit() {
    Order o = em.find(Order.class, 3L);
    o.setStatus("CANCELLED");
    em.clear();
}`,
      options: [
        'None; `clear()` detaches `o` and discards its pending change',
        '`CANCELLED`, at commit',
        '`CANCELLED`, immediately at `clear()`',
        'It throws because `o` became detached inside a transaction',
      ],
      answer: 0,
      explain: '`clear()` detaches every managed entity without flushing. Unflushed changes are dropped; call `flush()` first if you need them.',
    },
    {
      q: 'In a Spring app without open-in-view, how long does a persistence context normally live?',
      options: [
        'As long as the current transaction',
        'As long as the `EntityManager` bean, i.e. the whole application',
        'One repository method call, even inside a `@Transactional` method',
        'One HTTP request, always',
      ],
      answer: 0,
      explain: 'The injected `EntityManager` is a shared proxy that delegates to a context bound to the current transaction. All repositories called inside one `@Transactional` method share that context.',
    },
    {
      q: 'Which best describes a detached entity?',
      options: [
        'It has a database identity, but no open persistence context tracks it, so its changes are ignored',
        'It was deleted from the database',
        'It was never saved and has no id',
        'It is managed but read-only',
      ],
      answer: 0,
      explain: 'Detached objects come from closed or cleared contexts. They look normal and have ids, but nothing dirty-checks them until you `merge` them into a context.',
    },
    {
      q: 'An endpoint receives an `Order` JSON body with `id = 5` and calls `orderRepository.save(body)`. What does Spring Data do?',
      options: [
        'Calls `merge`: loads order 5 if needed, copies the body’s fields onto it, and returns the managed instance',
        'Calls `persist` and inserts a new row with id 5',
        'Calls `persist` and throws because the id is set',
        'Issues an UPDATE of only the non-null fields',
      ],
      answer: 0,
      explain: 'A non-null id (and no null `@Version`) makes the entity not new, so `save` delegates to `merge`. Merge copies every field, including nulls, which is why binding request bodies directly to entities is risky.',
    },
    {
      q: 'Why should entity `equals` not rely on `==` or on comparing objects across transactions?',
      options: [
        'The one-object-per-row guarantee holds only inside one persistence context; across contexts the same row is different objects',
        'Hibernate always wraps entities in proxies, so `==` is always false',
        'Java forbids overriding `equals` on entities',
        'Two objects are always equal if their classes match',
      ],
      answer: 0,
      explain: 'Identity is per context. Comparing entities from different transactions (or a detached one with a managed one) needs a stable business key or id-based `equals`.',
    },
    {
      q: 'A Rails developer writes `order.save` after every change in a `@Transactional` service method. What is the effect?',
      options: [
        'Harmless but redundant: the order is managed, so dirty checking writes the change at commit anyway',
        'Required: without `save`, JPA never writes changes',
        'It runs an UPDATE immediately on each call',
        'It detaches the entity after each call',
      ],
      answer: 0,
      explain: 'On a managed entity, `save` calls `merge`, which is a no-op that returns the same instance. The UPDATE still happens once, at flush.',
    },
  ],
  'spring-jpa-flush': [
    {
      q: 'Which SQL runs at commit?',
      code: `@Transactional
public void pay(Long id) {
    Invoice inv = invoiceRepository.findById(id).orElseThrow();
    inv.setStatus("PAID");
}`,
      options: [
        'An UPDATE of the invoice, found by dirty checking',
        'Nothing; there is no `save` call',
        'A MERGE statement',
        'An UPDATE, but only if `@DynamicUpdate` is present',
      ],
      answer: 0,
      explain: '`inv` is managed for the whole transaction. At flush Hibernate compares it with its snapshot, sees the change, and issues an UPDATE without any save call.',
    },
    {
      q: 'How many UPDATEs run?',
      code: `@Transactional
public void toggle(Long id) {
    Invoice inv = em.find(Invoice.class, id);   // status is "OPEN"
    inv.setStatus("VOID");
    inv.setStatus("OPEN");
}`,
      options: ['Zero', 'One', 'Two', 'One, setting status to `OPEN`'],
      answer: 0,
      explain: 'Dirty checking compares the final state with the snapshot at flush time, not each setter call. The value is back to what was loaded, so nothing is dirty.',
    },
    {
      q: 'Flush mode is `AUTO`. Before which query does Hibernate flush the pending UPDATE?',
      code: `@Transactional
public void report() {
    Order o = em.find(Order.class, 1L);
    o.setStatus("SHIPPED");
    em.createQuery("select count(c) from Customer c", Long.class).getSingleResult();  // (1)
    em.createQuery("select count(o) from Order o", Long.class).getSingleResult();     // (2)
}`,
      options: [
        'Only before (2), the query that touches the `orders` table',
        'Before both queries',
        'Before neither; flush happens only at commit',
        'Only before (1), the first query in the transaction',
      ],
      answer: 0,
      explain: 'AUTO flushes before a JPQL query only when the query’s tables overlap with pending changes. Query (1) reads only `customers`, so it doesn’t need the UPDATE.',
    },
    {
      q: 'What is written to the database?',
      code: `@Transactional(readOnly = true)
public void fix(Long id) {
    Invoice inv = invoiceRepository.findById(id).orElseThrow();
    inv.setStatus("PAID");
    invoiceRepository.save(inv);
}`,
      options: [
        'Nothing, and no error: Spring set Hibernate’s flush mode to MANUAL and the session to read-only',
        'An UPDATE, because `save` forces it',
        'A `TransactionSystemException` at commit',
        'An UPDATE, but it is rolled back',
      ],
      answer: 0,
      explain: 'With Hibernate, Spring’s read-only transactions set `FlushMode.MANUAL` and default read-only mode. `save` on an existing entity only merges, and nothing is flushed at commit.',
    },
    {
      q: 'What is in the database afterwards?',
      code: `@Transactional
public void close(Long id) {
    Invoice inv = em.find(Invoice.class, id);
    inv.setStatus("CLOSED");
    em.flush();                              // UPDATE sent here
    throw new IllegalStateException("boom");
}`,
      options: [
        'The old status; the flushed UPDATE is rolled back with the transaction',
        '`CLOSED`, because flush made it permanent',
        '`CLOSED`, because `IllegalStateException` is checked and doesn’t roll back',
        'The row is locked forever',
      ],
      answer: 0,
      explain: 'Flush sends SQL inside the open transaction; it does not commit. The unchecked exception triggers rollback, which undoes the flushed UPDATE.',
    },
    {
      q: 'The session uses `FlushModeType.COMMIT`. What does the query return?',
      code: `@Transactional
public String peek() {
    em.setFlushMode(FlushModeType.COMMIT);
    Order o = em.find(Order.class, 1L);      // status "NEW" in the DB
    o.setStatus("PAID");
    return em.createQuery("select o.status from Order o where o.id = 1", String.class)
             .getSingleResult();
}`,
      options: ['`"NEW"`', '`"PAID"`', '`null`', 'It throws because of unflushed changes'],
      answer: 0,
      explain: 'COMMIT mode doesn’t flush before queries. The scalar query reads the column straight from the database, which still has `NEW`; the UPDATE is sent at commit.',
    },
    {
      q: 'What does this log?',
      code: `@Transactional
public void bulk() {
    Order o = em.find(Order.class, 3L);              // status "NEW"
    em.createQuery("update Order set status = 'ARCHIVED' where id = 3").executeUpdate();
    log.info(em.find(Order.class, 3L).getStatus());
}`,
      options: [
        '`NEW`: the bulk update bypassed the persistence context, and `find` returns the cached instance',
        '`ARCHIVED`: bulk updates refresh managed entities',
        '`ARCHIVED`: `find` always re-reads after an update',
        'It throws `OptimisticLockException`',
      ],
      answer: 0,
      explain: 'JPQL bulk statements go straight to SQL and don’t touch loaded objects. Call `em.refresh(o)` or clear the context before trusting it.',
    },
    {
      q: 'An `Invoice` entity has 12 mapped columns and no `@DynamicUpdate`. You change only `status`. What does Hibernate’s UPDATE set?',
      options: [
        'All updatable mapped columns, using the current values',
        'Only `status`',
        '`status` and the primary key',
        'Only columns marked `@Column(updatable = true)` explicitly',
      ],
      answer: 0,
      explain: 'By default Hibernate uses one pre-built UPDATE per entity that sets every updatable column. `@DynamicUpdate` generates a statement with only the changed columns, at some extra cost per flush.',
    },
    {
      q: 'The id uses `GenerationType.SEQUENCE`. When does the INSERT run?',
      code: `@Transactional
public void create() {
    Order o = new Order();
    em.persist(o);                 // (1)
    o.setNote("rush");             // (2)
}                                  // (3) commit`,
      options: [
        'At (3), as a single INSERT that already includes the note',
        'At (1), followed by an UPDATE for the note at (3)',
        'At (1); the note is lost',
        'Never, without an explicit `flush()`',
      ],
      answer: 0,
      explain: 'With a sequence, `persist` only gets an id and queues the INSERT. The insert runs at flush with the entity’s state at that time, so the note is included.',
    },
    {
      q: '`email` has a unique constraint, the address is already taken, and `User` ids come from a sequence. What happens?',
      code: `@Transactional
public void register(String email) {
    try {
        userRepository.save(new User(email));
    } catch (DataIntegrityViolationException e) {
        log.warn("email taken");
    }
}`,
      options: [
        'The catch never runs; the INSERT is flushed at commit, after the method body, and the caller gets the exception',
        'The catch logs "email taken" and the transaction commits',
        'Spring silently ignores the duplicate',
        'The INSERT runs inside `save`, so the catch block handles it',
      ],
      answer: 0,
      explain: 'Write-behind delays the INSERT until flush, which here is at commit in the transactional proxy. Call `saveAndFlush` (or `flush()`) inside the try to get the error where you can handle it.',
    },
    {
      q: 'Both objects are managed. `Customer.orders` is `@OneToMany(mappedBy = "customer")`. What SQL runs for this change?',
      code: `@Transactional
public void move(Long orderId, Long customerId) {
    Order o = em.find(Order.class, orderId);
    Customer c = em.find(Customer.class, customerId);
    c.getOrders().add(o);       // o.customer not changed
}`,
      options: [
        'None; the `mappedBy` side is ignored, so `orders.customer_id` doesn’t change',
        'An UPDATE of `orders.customer_id`',
        'An INSERT into a join table',
        'A DELETE and re-INSERT of the order',
      ],
      answer: 0,
      explain: 'The owning side is the `@ManyToOne` on `Order`; only it controls the foreign key. Set `o.setCustomer(c)` (and keep the collection in sync for in-memory consistency).',
    },
    {
      q: 'What is the difference between flush and commit?',
      options: [
        'Flush sends pending SQL inside the current transaction; commit ends the transaction and makes the changes durable',
        'Flush writes to disk; commit writes to the cache',
        'They are aliases in JPA',
        'Flush commits only INSERTs; commit handles UPDATEs and DELETEs',
      ],
      answer: 0,
      explain: 'After a flush, other transactions still can’t see the changes (under normal isolation), and a rollback still undoes them.',
    },
    {
      q: 'Why does a batch import call `flush()` and then `clear()` every few hundred entities?',
      options: [
        'To send the queued INSERTs and drop managed entities, so memory and per-flush dirty-checking cost stay small',
        'To commit each chunk separately',
        'Because Hibernate rejects more than 500 pending inserts',
        'To refresh the second-level cache',
      ],
      answer: 0,
      explain: 'Every managed entity is checked at every flush and kept in memory with its snapshot. Clearing after a flush keeps the context small; it doesn’t commit anything.',
    },
    {
      q: 'You want a Hibernate session that never flushes, even at commit, unless you call `flush()`. Which setting?',
      options: [
        '`session.setHibernateFlushMode(FlushMode.MANUAL)`',
        '`em.setFlushMode(FlushModeType.COMMIT)`',
        '`em.setFlushMode(FlushModeType.AUTO)`',
        '`@Transactional(propagation = NEVER)`',
      ],
      answer: 0,
      explain: 'JPA’s `FlushModeType` has only `AUTO` and `COMMIT`, and both flush at commit. `MANUAL` (and `ALWAYS`) exist only in Hibernate’s own `FlushMode`.',
    },
    {
      q: 'A method formats a customer’s name for display inside a `@Transactional` method: `c.setName(c.getName().toUpperCase())`. What is the risk?',
      options: [
        'The uppercase name is written to the database at commit',
        'None; JPA only saves on `save`',
        '`LazyInitializationException`',
        'The change is only visible in the second-level cache',
      ],
      answer: 0,
      explain: 'Any change to a managed entity is a write request as far as dirty checking is concerned. Map to a DTO for display, or use a read-only transaction.',
    },
  ],
  'spring-jpa-lazy': [
    {
      q: '`spring.jpa.open-in-view=false`. `findById` runs in its own transaction. What happens in the controller?',
      code: `@GetMapping("/orders/{id}/count")
public int count(@PathVariable Long id) {
    Order o = orderRepository.findById(id).orElseThrow();
    return o.getLines().size();      // @OneToMany, default fetch
}`,
      options: [
        '`LazyInitializationException`: the lines collection is uninitialized and its session is closed',
        'It returns the count, after one extra SELECT',
        'It returns 0 because the collection wasn’t loaded',
        '`NullPointerException`: `getLines()` is null',
      ],
      answer: 0,
      explain: '`@OneToMany` is lazy by default. The collection wrapper needs the session that loaded the order, which ended with `findById`’s transaction.',
    },
    {
      q: 'Same controller, but with Spring Boot’s default `spring.jpa.open-in-view=true`. What happens?',
      code: `@GetMapping("/orders/{id}/count")
public int count(@PathVariable Long id) {
    Order o = orderRepository.findById(id).orElseThrow();
    return o.getLines().size();
}`,
      options: [
        'It works; the request-scoped EntityManager is still open, so the lines load with an extra SELECT outside any transaction',
        'It still throws `LazyInitializationException`',
        'It works because open-in-view makes all associations eager',
        'It works because open-in-view wraps the controller in `@Transactional`',
      ],
      answer: 0,
      explain: 'Open-in-view keeps the EntityManager open for the whole request, so lazy loading works, but the load runs outside a transaction. It does not change fetch types or add transactions.',
    },
    {
      q: 'How many SELECTs run?',
      code: `@Transactional
public Long refId() {
    Order ref = em.getReference(Order.class, 3L);
    return ref.getId();
}`,
      options: ['Zero', 'One', 'Two', 'One, but only if the order exists'],
      answer: 0,
      explain: '`getReference` returns an uninitialized proxy that already holds the id. `getId()` is answered from the proxy without loading the row.',
    },
    {
      q: '`Order.customer` is `@ManyToOne(fetch = LAZY)`. The transaction has ended. Which line throws?',
      code: `Order o = orderService.load(1L);            // @Transactional, returns the entity
Long cid = o.getCustomer().getId();          // (1)
String name = o.getCustomer().getName();     // (2)`,
      options: [
        'Only (2)',
        'Only (1)',
        'Both',
        'Neither; to-one proxies load without a session',
      ],
      answer: 0,
      explain: 'The proxy knows its id, so (1) works. `getName()` needs the row, the session is closed, and Hibernate throws `LazyInitializationException`.',
    },
    {
      q: '`Order.customer` is a lazy `@ManyToOne` that hasn’t been loaded. What does this print?',
      code: `@Transactional
public void kind(Long id) {
    Order o = em.find(Order.class, id);
    Customer c = o.getCustomer();
    System.out.println(c.getClass() == Customer.class);
}`,
      options: [
        '`false`: `c` is a generated subclass proxy such as `Customer$HibernateProxy`',
        '`true`: Hibernate returns the real class',
        '`true`, after loading the customer',
        'It throws `ClassCastException`',
      ],
      answer: 0,
      explain: 'Lazy to-one proxies are runtime subclasses. Use `instanceof`, `Hibernate.getClass(c)` or `Hibernate.unproxy(c)` when the concrete class matters.',
    },
    {
      q: 'What happens? (No row with id 999 exists.)',
      code: `@Transactional
public void ghost() {
    Order ref = em.getReference(Order.class, 999L);   // (1)
    System.out.println(ref.getId());                  // (2)
    System.out.println(ref.getStatus());              // (3)
}`,
      options: [
        'Prints 999, then throws a not-found exception at (3)',
        'Throws at (1)',
        'Prints 999, then prints `null`',
        'Throws at (2)',
      ],
      answer: 0,
      explain: '`getReference` doesn’t check the database. The proxy initializes at the first non-id call, discovers the row is missing, and throws.',
    },
    {
      q: 'Open-in-view is off. A controller returns the `Order` entity and Jackson serializes it, including the lazy `lines` list. What happens?',
      options: [
        'Serialization fails with a `LazyInitializationException` (wrapped by Jackson)',
        'Jackson writes `lines: []`',
        'Jackson skips uninitialized fields automatically',
        'Jackson opens a new session to load them',
      ],
      answer: 0,
      explain: 'Jackson calls `getLines()` and iterates it after the transaction ended. Return a DTO built inside the service instead.',
    },
    {
      q: 'Which fix for a `LazyInitializationException` on `order.getLines()` is best?',
      options: [
        'Load the order with `join fetch o.lines` (or an `@EntityGraph`) in the service and map to a DTO there',
        'Change `lines` to `FetchType.EAGER`',
        'Set `hibernate.enable_lazy_load_no_trans=true`',
        'Re-enable open-in-view',
      ],
      answer: 0,
      explain: 'Fetching per use case loads exactly what this caller needs in one query. EAGER loads lines everywhere and causes N+1 in JPQL; the other two keep lazy loading alive outside the transaction.',
    },
    {
      q: 'What is the problem with `hibernate.enable_lazy_load_no_trans=true`?',
      options: [
        'Every lazy load outside a session opens a temporary session and connection, which hides N+1 and runs queries outside any transaction',
        'It makes all associations eager',
        'It disables the first-level cache',
        'It works only with the second-level cache',
      ],
      answer: 0,
      explain: 'The exception disappears, but each lazy access becomes its own short session and query. You get silent N+1 and reads that aren’t consistent with each other.',
    },
    {
      q: 'Why does this log line throw after the transaction ended?',
      code: `@Override
public String toString() {
    return "Order{id=" + id + ", lines=" + lines + "}";
}
// elsewhere, after the service returned:
log.info("loaded {}", order);`,
      options: [
        '`toString` iterates the uninitialized lazy `lines` collection without a session',
        'SLF4J can’t format entities',
        '`id` is null on detached entities',
        'String concatenation forces an EAGER fetch',
      ],
      answer: 0,
      explain: 'Concatenating a `PersistentBag` calls its `toString`, which needs to load the elements. Leave associations out of `toString`, `equals` and `hashCode`.',
    },
    {
      q: 'Does this work after the method returns?',
      code: `@Transactional(readOnly = true)
public Order loadWithLines(Long id) {
    Order o = em.find(Order.class, id);
    Hibernate.initialize(o.getLines());
    return o;
}
// caller, outside any transaction:
int n = service.loadWithLines(5L).getLines().size();`,
      options: [
        'Yes; the collection was initialized while the session was open, so reading it later needs no session',
        'No; detached collections always throw',
        'Yes, but `size()` runs another SELECT',
        'No; `Hibernate.initialize` only works on proxies, not collections',
      ],
      answer: 0,
      explain: 'Once initialized, a collection holds its elements in memory. Only *uninitialized* lazy state needs a session. The lines’ own lazy associations would still be unloaded.',
    },
    {
      q: 'A `@Transactional` method calls an `@Async` method, passing the `Order` entity. The async method reads `order.getLines()` (not loaded yet). What happens?',
      options: [
        '`LazyInitializationException` is likely: the entity belongs to the caller’s session, not to anything on the async thread',
        'It works; the session is shared across threads',
        'It works because `@Async` copies the persistence context',
        'The lines are loaded by the caller’s transaction before the call',
      ],
      answer: 0,
      explain: 'Sessions are bound to a thread and are not thread-safe. Pass the id and reload in a transaction on the async side.',
    },
    {
      q: 'How does Hibernate implement a lazy `@ManyToOne Customer customer`?',
      options: [
        'It puts a generated subclass proxy holding only the id in the field; the first non-id call loads the row via the owning session',
        'It leaves the field `null` until a getter is called',
        'It rewrites the getter at compile time to run a query',
        'It loads the customer in a background thread',
      ],
      answer: 0,
      explain: 'ByteBuddy generates a subclass proxy (bytecode enhancement is an optional alternative). That is why entities and their methods must not be `final`.',
    },
    {
      q: 'Why does Spring Boot log a warning at startup when `spring.jpa.open-in-view` is not set?',
      options: [
        'Because it defaults to `true`, which allows database queries during view rendering and hides lazy-loading issues',
        'Because it defaults to `false` and lazy loading will fail in controllers',
        'Because open-in-view is deprecated and removed in Boot 3',
        'Because it disables `@Transactional` on controllers',
      ],
      answer: 0,
      explain: 'Boot keeps it on for backwards compatibility but warns that queries may run during view rendering. Set it explicitly, ideally to `false`.',
    },
    {
      q: 'What does `Hibernate.isInitialized(order.getLines())` tell you?',
      options: [
        'Whether the lazy collection has already been loaded from the database',
        'Whether the collection is non-empty',
        'Whether the session is still open',
        'Whether the collection is mapped EAGER',
      ],
      answer: 0,
      explain: 'It checks the wrapper’s state without triggering a load, which makes it handy in tests that assert on fetch plans.',
    },
  ],
  'spring-jpa-fetching': [
    {
      q: '20 orders belong to 5 customers. `customer` uses the default mapping. How many SELECTs run?',
      code: `@Entity class Order {
    @Id Long id;
    @ManyToOne Customer customer;      // no fetch attribute
}

@Transactional
public void list() {
    em.createQuery("select o from Order o", Order.class).getResultList();
}`,
      options: ['6: one for orders, one per distinct customer', '1, with a join', '21', '2, using an IN query'],
      answer: 0,
      explain: '`@ManyToOne` is EAGER, but JPQL defines the SQL, so Hibernate loads customers afterwards, one SELECT per customer id not already in the context. Repeat ids hit the persistence context.',
    },
    {
      q: 'Same mapping. How does Hibernate 6 load this?',
      code: `@Transactional
public Order one() {
    return em.find(Order.class, 1L);
}`,
      options: [
        'One SELECT with a left join to customers',
        'Two SELECTs: order, then customer',
        'One SELECT of orders only; the customer is a proxy',
        'One SELECT with an inner join to customers',
      ],
      answer: 0,
      explain: 'For `find`, Hibernate builds the SQL itself and can include EAGER to-ones in a left join. A nullable foreign key needs an outer join so the order isn’t lost.',
    },
    {
      q: 'Now `customer` is `@ManyToOne(fetch = LAZY)`. The loop touches every customer’s name. How many SELECTs run (20 orders, 5 customers, no batch fetching)?',
      code: `@Transactional
public void names() {
    List<Order> all = em.createQuery("select o from Order o", Order.class).getResultList();
    for (Order o : all) {
        log.info(o.getCustomer().getName());
    }
}`,
      options: ['6', '1', '21', '2'],
      answer: 0,
      explain: 'LAZY only postpones the loads; each distinct customer is still fetched by its own SELECT on first access. LAZY plus a fetch plan (`join fetch`, batch size) is the fix.',
    },
    {
      q: '10 orders exist; 3 of them have no lines. What is `result.size()`?',
      code: `List<Order> result = em.createQuery(
    "select o from Order o join fetch o.lines", Order.class)
    .getResultList();`,
      options: ['7', '10', 'The number of lines', '10, with 3 empty collections'],
      answer: 0,
      explain: '`join fetch` is an inner join, so orders without lines disappear. Use `left join fetch` to keep them with empty collections.',
    },
    {
      q: 'Hibernate 6. Two orders with 3 lines each. What is `result.size()`?',
      code: `List<Order> result = em.createQuery(
    "select o from Order o join fetch o.lines", Order.class)
    .getResultList();`,
      options: ['2', '6', '3', '1'],
      answer: 0,
      explain: 'Hibernate 6 de-duplicates parent entities in join-fetch results. Hibernate 5 (Spring 5 era) returned 6 references unless you wrote `select distinct`.',
    },
    {
      q: 'What happens with this paged query?',
      code: `@Query("select o from Order o join fetch o.lines")
Page<Order> findAllWithLines(Pageable page);    // page size 20`,
      options: [
        'Hibernate loads every order and line, then pages in memory, logging HHH90003004',
        'SQL `LIMIT 20` applied to the join, cutting some orders’ lines',
        'A `MultipleBagFetchException`',
        'Spring Data rewrites it into two queries automatically',
      ],
      answer: 0,
      explain: 'Joined rows multiply per child, so SQL paging would cut collections. Hibernate fetches everything and applies `firstResult/maxResults` in memory. Page ids first, or use batch fetching.',
    },
    {
      q: 'Both `items` and `payments` are `List` collections. What happens?',
      code: `em.createQuery("""
    select c from Cart c
    join fetch c.items
    join fetch c.payments""", Cart.class).getResultList();`,
      options: [
        'Hibernate throws `MultipleBagFetchException`: it can’t fetch two bags at once',
        'It works, returning a cartesian product',
        'It fetches `items` and ignores `payments`',
        'It runs two queries automatically',
      ],
      answer: 0,
      explain: 'Two unordered `List` (bag) collections in one join can’t be de-duplicated correctly. Fetch one per query, or switch one to `Set` and accept the product size, or use batch fetching.',
    },
    {
      q: '100 orders are loaded with one query (other associations are lazy and untouched). `lines` has `@BatchSize(size = 25)`. The code touches every order’s lines. How many SELECTs run in total?',
      code: `@OneToMany(mappedBy = "order")
@BatchSize(size = 25)
private List<Line> lines;

// in a transaction:
for (Order o : orders) o.getLines().size();`,
      options: [
        '5: one for orders, four `IN (...)` queries for lines',
        '101',
        '2',
        '26',
      ],
      answer: 0,
      explain: 'When one uninitialized `lines` collection is touched, Hibernate loads it for up to 25 owners in the context at once. 100 owners need 4 batches.',
    },
    {
      q: 'What ends up in `o.getLines()`? (Order 1 has lines with SKUs A, B, C.)',
      code: `Order o = em.createQuery(
    "select o from Order o join fetch o.lines l where l.sku = 'A'", Order.class)
    .getSingleResult();
System.out.println(o.getLines().size());`,
      options: [
        '1: the fetched collection holds only the matching line',
        '3: fetch always loads the full collection',
        '0: the WHERE removes fetched rows',
        'It throws: you can’t alias a fetch join',
      ],
      answer: 0,
      explain: 'The fetched collection is built from the rows returned, and those rows were filtered. That partial collection is now the managed state of `o`, which is dangerous if you later modify it.',
    },
    {
      q: 'Which Spring Data method loads orders and their lines in one SQL statement?',
      options: [
        '`@EntityGraph(attributePaths = "lines") List<Order> findByStatus(String s);`',
        '`@Lazy List<Order> findByStatus(String s);`',
        '`@Transactional List<Order> findByStatus(String s);`',
        '`@Fetch(FetchMode.SELECT) List<Order> findByStatus(String s);`',
      ],
      answer: 0,
      explain: 'An entity graph tells Hibernate which paths to fetch; it adds them as left joins to the generated query.',
    },
    {
      q: 'What are the JPA default fetch types?',
      options: [
        'To-one (`@ManyToOne`, `@OneToOne`) EAGER; to-many (`@OneToMany`, `@ManyToMany`) and `@ElementCollection` LAZY',
        'Everything LAZY',
        'Everything EAGER',
        'To-one LAZY; to-many EAGER',
      ],
      answer: 0,
      explain: 'This surprises Rails developers, since `belongs_to` is lazy. Common practice is to declare every to-one `fetch = FetchType.LAZY`.',
    },
    {
      q: 'You need page 3 of orders (20 per page) and each order’s lines. Which approach paginates in SQL and avoids N+1?',
      options: [
        'Page the orders with a plain query and rely on `@BatchSize` (or `default_batch_fetch_size`) for lines',
        '`join fetch o.lines` with a `Pageable`',
        'Mark `lines` as `FetchType.EAGER`',
        'Use `select distinct o from Order o join fetch o.lines` with a `Pageable`',
      ],
      answer: 0,
      explain: 'Batch fetching keeps the order query pageable and loads all 20 orders’ lines in one `IN` query. Any collection join fetch with paging falls back to in-memory paging, `distinct` or not.',
    },
    {
      q: 'Which Rails mapping is right?',
      options: [
        '`eager_load` ≈ `left join fetch`; `preload` ≈ batch fetching with `IN` queries',
        '`includes` ≈ `FetchType.EAGER` on the mapping',
        '`preload` ≈ `join fetch`',
        '`eager_load` ≈ `@BatchSize`',
      ],
      answer: 0,
      explain: '`eager_load` uses one LEFT OUTER JOIN, like a left join fetch. `preload` runs a separate `WHERE id IN (...)` query, like Hibernate’s batch or subselect fetching. JPA has no automatic `includes`-style choice.',
    },
    {
      q: 'How can a test catch an N+1 regression, the way Bullet does in Rails?',
      options: [
        'Enable `hibernate.generate_statistics` (or a datasource proxy) and assert on the number of statements',
        'Set `spring.jpa.open-in-view=false`',
        'Mark every association EAGER in tests',
        'Use `@Transactional(readOnly = true)` on the test',
      ],
      answer: 0,
      explain: 'Hibernate’s `Statistics` exposes counters such as prepared statements and entity loads. Asserting a fixed count makes N+1s fail loudly.',
    },
    {
      q: '`customer` is the default (EAGER) `@ManyToOne`. Does a Spring Data derived query avoid the N+1?',
      code: `List<Order> findByStatus(String status);

// 50 orders, 50 different customers
orderRepository.findByStatus("NEW");`,
      options: [
        'No: the derived query selects orders, then Hibernate loads each customer separately (51 SELECTs)',
        'Yes: derived queries always join EAGER associations',
        'Yes: Spring Data batches them in one IN query',
        'No: it throws because EAGER isn’t allowed in derived queries',
      ],
      answer: 0,
      explain: 'Derived queries are built as criteria queries, which behave like JPQL: the main SQL ignores EAGER, which is then satisfied with extra selects. Add `@EntityGraph(attributePaths = "customer")` or a `join fetch` query.',
    },
  ],
  'spring-jpa-caches': [
    {
      q: 'No second-level cache is configured. How many SELECTs run?',
      code: `public void twice() {                      // not @Transactional
    txTemplate.execute(s -> em.find(Product.class, 1L));
    txTemplate.execute(s -> em.find(Product.class, 1L));
}`,
      options: ['2', '1', '0', '1, plus a cache check query'],
      answer: 0,
      explain: 'Each transaction has its own persistence context, and the first-level cache dies with it. Only an L2 cache would avoid the second SELECT.',
    },
    {
      q: 'How many times is SQL sent to the database?',
      code: `@Transactional
public void sameQuery() {
    var q = "select p from Product p where p.sku = 'A1'";
    em.createQuery(q, Product.class).getSingleResult();
    em.createQuery(q, Product.class).getSingleResult();
}`,
      options: ['Twice', 'Once; the first-level cache answers the second query', 'Once; Hibernate caches JPQL results by default', 'Never; the result comes from L2'],
      answer: 0,
      explain: 'The first-level cache is keyed by id, not by query text. Queries always run their SQL (unless the query cache is on and the query is marked cacheable), and returned rows are resolved to managed instances.',
    },
    {
      q: 'What does this print? (Flush mode `COMMIT`, invoice 2 was `OPEN` in the database.)',
      code: `@Transactional
public void stale() {
    Invoice inv = em.find(Invoice.class, 2L);
    inv.setStatus("LOCAL");
    em.createNativeQuery("update invoices set status = 'DB' where id = 2").executeUpdate();
    Invoice q = em.createQuery("select i from Invoice i where i.id = 2", Invoice.class)
                  .getSingleResult();
    System.out.println((q == inv) + " " + q.getStatus());
}`,
      options: ['`true LOCAL`', '`true DB`', '`false DB`', '`false LOCAL`'],
      answer: 0,
      explain: 'The query runs, but the row maps to an entity already in the context, so Hibernate returns that instance and keeps its in-memory state. Use `em.refresh(inv)` to re-read.',
    },
    {
      q: '`Product` is L2-cached with `READ_WRITE`. The first transaction loaded product 1. What does this print in a second transaction?',
      code: `@Transactional
public void fromL2(Product loadedEarlier) {
    Product p = em.find(Product.class, 1L);     // L2 hit
    System.out.println(p == loadedEarlier);
}`,
      options: [
        '`false`, with no SELECT: a new instance is built from the cached state',
        '`true`, with no SELECT: L2 stores the object itself',
        '`false`, with one SELECT',
        '`true`, with one SELECT',
      ],
      answer: 0,
      explain: 'L2 stores dehydrated column values keyed by id, never live objects. Each session gets its own instance, which keeps sessions isolated.',
    },
    {
      q: 'The query cache is on and this query is cacheable, but `Product` is **not** L2-cached. On a query cache hit returning 30 products, what runs?',
      code: `em.createQuery("select p from Product p where p.active = true", Product.class)
  .setHint("org.hibernate.cacheable", true)
  .getResultList();`,
      options: [
        'Up to 30 SELECTs by id: the query cache stores only ids, and the entities must be loaded one by one',
        'No SQL at all',
        'The original query again',
        'One `IN (...)` query for the 30 ids, always',
      ],
      answer: 0,
      explain: 'The query cache maps query + parameters to ids. Without the entities in L2 (or the context), each id needs its own load, which is a self-inflicted N+1.',
    },
    {
      q: 'A cached query `select p from Product p where p.sku like \'A%\'` is in the query cache. Another transaction changes the price of product `Z9` through Hibernate. What happens to the cached query result?',
      options: [
        'It is no longer used, because the `products` table changed after it was cached',
        'It stays valid because `Z9` doesn’t match the query',
        'Hibernate re-runs the query in the background',
        'It stays valid until the region’s TTL expires',
      ],
      answer: 0,
      explain: 'The query cache tracks last-update timestamps per table, not per row. Any write to a table the query touches invalidates its entries, which is why it suits rarely written tables.',
    },
    {
      q: 'Another service updates `products.price` directly in the shared database. `Product` is L2-cached with `READ_WRITE`. What does your app’s next `em.find(Product.class, 1L)` return?',
      options: [
        'Possibly the old price from L2, until the entry is evicted or expires',
        'The new price; READ_WRITE checks the database on every read',
        'The new price; the database notifies Hibernate',
        'An `OptimisticLockException`',
      ],
      answer: 0,
      explain: 'L2 only knows about writes that go through this application’s Hibernate. External writers need short expiry, explicit eviction (`Cache.evict`), or no L2 for that entity.',
    },
    {
      q: 'Which entity is the best L2 candidate?',
      options: [
        '`Country`: read on every request, changed a few times a year',
        '`AccountBalance`: updated on every payment',
        '`Order`: status changes several times a minute',
        '`AuditLog`: inserted constantly, rarely read by id',
      ],
      answer: 0,
      explain: 'L2 pays off for read-mostly reference data. Frequently updated rows keep invalidating entries, and with READ_WRITE the soft locks make reads miss while updates are in flight.',
    },
    {
      q: '`Currency` rows are inserted by a migration and never updated by the app. Which concurrency strategy fits?',
      code: `@Entity
@Cache(usage = CacheConcurrencyStrategy.???)
public class Currency {
    @Id private String code;
    private int minorUnits;
}`,
      options: ['`READ_ONLY`', '`READ_WRITE`', '`TRANSACTIONAL`', '`NONSTRICT_READ_WRITE`'],
      answer: 0,
      explain: '`READ_ONLY` is the cheapest and safest for immutable data; Hibernate refuses updates to such cached entities. The other strategies add locking or invalidation for data that changes.',
    },
    {
      q: 'What is the difference between `jakarta.persistence.Cacheable` and Spring’s `org.springframework.cache.annotation.Cacheable`?',
      options: [
        'The JPA one marks an entity for Hibernate’s L2 cache; Spring’s caches a method’s return value by its arguments',
        'They are the same annotation re-exported by Spring',
        'Spring’s one enables the first-level cache',
        'The JPA one caches query results; Spring’s caches entities',
      ],
      answer: 0,
      explain: 'Spring’s `@Cacheable` is like `Rails.cache.fetch` around a method, and knows nothing about JPA. Caching entities that way also returns detached objects.',
    },
    {
      q: 'What does Hibernate store in the L2 cache for a cached `@OneToMany List<Line> lines` (with `@Cache` on the collection)?',
      options: [
        'Only the ids of the lines; each line is then resolved from L2 or the database',
        'The full `Line` objects',
        'The SQL used to load the collection',
        'Nothing; collections can’t be cached',
      ],
      answer: 0,
      explain: 'Collection regions hold element ids. Make `Line` cacheable too, otherwise a collection cache hit still loads each line separately.',
    },
    {
      q: 'This job processes 2 million rows in one transaction. What goes wrong first?',
      code: `@Transactional
public void reprice() {
    try (Stream<Product> s = productRepository.streamAll()) {   // @Query stream
        s.forEach(p -> p.setPriceCents(p.getPriceCents() * 11 / 10));
    }
}`,
      options: [
        'Every product and its snapshot stay in the persistence context, so memory grows and the final flush dirty-checks all 2 million',
        'The second-level cache overflows',
        'Hibernate commits every 1,000 rows automatically',
        'Streaming detaches each entity after use',
      ],
      answer: 0,
      explain: 'The first-level cache has no size limit. Flush and `clear()` (or `detach`) in chunks, or use a bulk `update` statement for a uniform change.',
    },
    {
      q: 'In what order does `em.find(Order.class, 7L)` look for the entity when L2 is enabled for `Order`?',
      options: [
        'Persistence context, then L2 cache, then database',
        'L2 cache, then persistence context, then database',
        'Database, then L2 to compare versions',
        'Query cache, then database',
      ],
      answer: 0,
      explain: 'The context is checked first to keep the identity guarantee. An L2 hit builds an instance, puts it in the context, and skips SQL.',
    },
    {
      q: 'How is Rails’ ActiveRecord query cache different from Hibernate’s first-level cache?',
      options: [
        'Rails replays results for identical SQL text within a request and is cleared on writes; Hibernate keys managed objects by id and still runs every query',
        'They are equivalent',
        'Rails caches by id; Hibernate caches by SQL text',
        'Hibernate’s first-level cache is shared across requests',
      ],
      answer: 0,
      explain: 'Rails returns new objects from cached rows and skips the database for repeated SQL. Hibernate skips the database only for id lookups, but guarantees one object per row.',
    },
    {
      q: 'After a JPQL bulk `update Product p set p.active = false` runs through Hibernate, what happens to the `Product` L2 region?',
      options: [
        'Hibernate evicts the affected entity region, since it can’t know which rows changed',
        'Nothing; bulk updates bypass all caches',
        'Hibernate updates each cached entry in place',
        'The whole application cache, including Spring caches, is cleared',
      ],
      answer: 0,
      explain: 'Bulk statements don’t load entities, so Hibernate invalidates the affected regions. A native SQL update without declared synchronized entities is worse: Hibernate evicts the entire L2 cache.',
    },
  ],
}
