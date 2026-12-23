## The idea

In Rails nothing reaches the database until you call `save`. In JPA you usually never call anything: change a field on a **managed** entity inside a transaction, and Hibernate writes an UPDATE on its own. This is **dirty checking**.

Hibernate also doesn't send SQL the moment you call `persist` or `remove`. It queues the work and sends it at **flush** time. This is **write-behind**. Flush means "send the pending SQL over the connection". It is not commit. Flushed changes are still inside the transaction and roll back with it.

## How it works inside

When Hibernate loads an entity, it keeps a **snapshot** of the loaded values beside the object. At flush it walks every managed entity and compares current values to the snapshot:

```text
flush()
  1. for each managed entity:
       compare fields with snapshot  -> changed? schedule UPDATE
  2. cascade persist/remove along associations
  3. execute the action queue in a fixed order:
       INSERTs -> UPDATEs -> collection changes -> DELETEs
  4. refresh snapshots to the new values
commit()
  -> flush (unless MANUAL), then JDBC commit
```

Consequences you can see:

- Set `status` to `"X"` and then back to its original value, and no UPDATE runs. Only the final value is compared.
- By default the UPDATE sets **every** mapped column, not only the changed ones. `@DynamicUpdate` makes Hibernate compute a per-change statement.
- Dirty checking costs time per managed entity. A context holding 50,000 entities makes each flush slow.

**When does a flush happen?** That's the flush mode:

| Mode | Flushes |
|---|---|
| `AUTO` (JPA and Hibernate default) | before commit, on explicit `flush()`, and before a JPQL/HQL query whose tables have pending changes |
| `COMMIT` (JPA) | before commit and on explicit `flush()`; queries may see stale data |
| `MANUAL` (Hibernate only) | only on explicit `flush()`, **not even at commit** |
| `ALWAYS` (Hibernate only) | before every query |

`AUTO` is smart about queries. With a dirty `Order` pending, `select count(c) from Customer c` runs without flushing, but `select count(o) from Order o` flushes the UPDATE first so the count is correct.

**Spring's twist:** `@Transactional(readOnly = true)` with Hibernate sets the session's flush mode to `MANUAL` and marks it default read-only. Entities loaded there don't get snapshots, and nothing is flushed at commit. Changes made in a read-only transaction are dropped without an error.

**IDENTITY ids skip write-behind for inserts.** The INSERT must run at `persist` to get the generated key. `SEQUENCE` ids keep the INSERT queued until flush.

**Bulk statements skip the context.** `update Order set status = 'X'` (JPQL `executeUpdate`) goes straight to the database. Entities already in the context keep their old values until you `refresh` them or clear the context.

## Code you will write

```java
@Service
public class PaymentService {
    private final InvoiceRepository invoices;

    public PaymentService(InvoiceRepository invoices) { this.invoices = invoices; }

    @Transactional
    public void markPaid(Long invoiceId) {
        Invoice inv = invoices.findById(invoiceId).orElseThrow();
        inv.setStatus(InvoiceStatus.PAID);     // no save(): the UPDATE runs at commit
    }

    @Transactional
    public void importBatch(List<InvoiceRow> rows) {
        for (int i = 0; i < rows.size(); i++) {
            invoices.save(Invoice.from(rows.get(i)));
            if (i % 500 == 499) {
                invoices.flush();              // send queued INSERTs
                entityManager.clear();         // drop snapshots so dirty checking stays cheap
            }
        }
    }

    @PersistenceContext private EntityManager entityManager;
}
```

`flush()` plus `clear()` every few hundred rows is the standard batch-import pattern. Add `spring.jpa.properties.hibernate.jdbc.batch_size=50` so the queued INSERTs go out as JDBC batches.

## Coming from Rails

| Rails | JPA / Hibernate |
|---|---|
| `order.save` after assigning | Nothing; dirty checking at flush |
| `changed?`, `changes` | Snapshot comparison (not exposed as a public API) |
| Partial writes (only changed columns) | All columns by default; `@DynamicUpdate` for partial |
| `update_all` | JPQL `executeUpdate`, which also bypasses loaded objects |
| `reload` after `update_all` | `refresh(entity)` or `clear()` |
| Statements run immediately | Write-behind until flush |

Where the analogy breaks: Rails never writes a change you didn't ask for. In JPA, editing an entity "just to compute something" inside a transaction **will** be saved. Copy the data into a DTO or use a read-only transaction.

## Gotchas

- **Accidental updates.** Changing a managed entity for display (formatting a name, say) persists the change at commit.
- **`readOnly = true` hides writes.** The flush mode is `MANUAL`, so `save()` of an existing entity in such a method does nothing and raises no error.
- **Flush is not commit.** A flushed UPDATE is still rolled back if the transaction rolls back. It also takes row locks earlier.
- **Constraint errors appear late.** A unique violation surfaces at flush or commit, often far from the line that caused it. Call `flush()` in a test to fail at the right place.
- **Bulk updates leave stale objects.** After `executeUpdate`, refresh or clear before trusting loaded entities.
- **Changing only the `mappedBy` side.** The inverse side of a relationship isn't checked for changes. Set the owning `@ManyToOne` too.

## Interview questions

- **What is dirty checking?** At flush, Hibernate compares each managed entity with the snapshot taken at load and issues UPDATEs for the ones that changed, so no explicit save is needed.
- **Flush vs commit?** Flush sends pending SQL within the transaction; commit ends the transaction and makes it durable. Flushed changes can still roll back.
- **When does `AUTO` flush?** Before commit, on `flush()`, and before a JPQL query that touches tables with pending changes.
- **Why might a change in a `@Transactional(readOnly = true)` method not be saved?** Spring sets Hibernate's flush mode to `MANUAL` and the session to read-only, so nothing is flushed at commit.
- **Why does IDENTITY generation hurt batch inserts?** Hibernate must execute each INSERT immediately to read the generated key, so it cannot queue or batch them.

## Try it

With `spring.jpa.show-sql=true`, write a `@Transactional` test that loads an invoice, changes its status, then runs `select count(i) from Invoice i` and `select count(c) from Customer c`. Note which query is preceded by an UPDATE. Then mark the method `readOnly = true` and confirm the UPDATE disappears.
