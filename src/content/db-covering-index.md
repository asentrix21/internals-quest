## The idea

Real queries filter on several columns and read a few more: "this customer's orders since June, newest first, with totals". A **composite index** sorts by several columns at once, and a **covering index** also holds every column the query reads, so the table itself is never touched.

A composite index is sorted like a phone book: by last name, then first name. That one fact explains the **leftmost-prefix rule** and why **equality columns go before range columns**.

## How it works inside

An index on `(customer_id, created_at)` is one B+ tree whose keys are pairs, compared column by column:

```text
leaf pages, in key order (each entry: key -> heap tuple id)
 ... (41, 2025-12-30) (42, 2025-01-04) (42, 2025-02-11) (42, 2025-06-03) (42, 2025-09-17) (43, 2025-01-02) ...
                      └──────────── all of customer 42, sorted by date ─────────────┘
```

- `WHERE customer_id = 42` descends once and walks one contiguous run of leaves.
- `WHERE customer_id = 42 AND created_at >= '2025-06-01'` descends straight to `(42, 2025-06-01)` and stops at the first key past customer 42. Both conditions narrow the scan.
- `WHERE created_at >= '2025-06-01'` alone has no contiguous run: June orders are scattered across every customer. On PostgreSQL 16 the planner can still use the index, but only by reading **all** of it and checking `created_at` on each entry. That is the leftmost-prefix rule. (MySQL 8.0.13+ and PostgreSQL 18 add **skip scan**, which pays off only when the leading column has few distinct values.)

**Equality first, then range.** Once a column is used as a range, the columns after it no longer narrow the scan. On one million generated orders, the same query against two indexes:

```text
(customer_id, created_at):  Index Only Scan ... Buffers: shared hit=1 read=3     23 rows
(created_at, customer_id):  Index Only Scan ... Buffers: shared hit=1 read=1018  23 rows
```

The second index has to walk three months of every customer's orders and filter down to customer 42.

**Covering and index-only scans.** A normal Index Scan finds a tuple id in the index, then fetches that heap page to read the other columns and to check **visibility** (is this row version visible to my snapshot?). If the index holds every column the query needs, PostgreSQL can do an **Index Only Scan**. It still needs a visibility answer, and gets it from the **visibility map**: one bit per heap page meaning "every tuple on this page is visible to everyone". VACUUM sets the bit; any insert, update or delete on the page clears it.

```text
for each matching index entry:
    page all-visible in the visibility map? -> return the value from the index
    otherwise                                -> fetch the heap page   ("Heap Fetches")
```

After updating 103 of one customer's rows, the same index-only scan showed `Heap Fetches: 206`; after VACUUM, `Heap Fetches: 0`.

**`INCLUDE`** (PostgreSQL 11+) adds payload columns to the leaf entries only. They are not part of the sort key, so they can't be searched or used for ordering, but they make the index covering for queries that read them.

## Code you will write

```sql
-- "a customer's orders since a date, newest first, with totals"
CREATE INDEX orders_cust_created_incl
    ON orders (customer_id, created_at) INCLUDE (total);

EXPLAIN (ANALYZE, BUFFERS)
SELECT created_at, total
FROM orders
WHERE customer_id = 42 AND created_at >= '2025-06-01'
ORDER BY created_at DESC;
-- Index Only Scan Backward using orders_cust_created_incl
--   Heap Fetches: 0          <- no table access, no Sort node
```

Design order: equality columns, then one range or `ORDER BY` column, then `INCLUDE` the columns you only read. With `INCLUDE (total)`, `total > 400` shows up as a `Filter` line, not an `Index Cond`: it is checked per entry but cannot narrow the scan.

## Coming from Rails

| Rails | What the database does |
|---|---|
| `add_index :orders, [:customer_id, :created_at]` | One B+ tree sorted by customer, then date. Serves `where(customer_id:)` too, so a separate `customer_id` index is redundant. |
| `customer.orders.where("created_at > ?", t).order(created_at: :desc)` | Equality plus range plus order: perfect for this index, walked backward. |
| `Order.where(created_at: range)` | Not served well by the index above; needs its own index on `created_at`. |
| `pluck(:created_at, :total)` | Can be index-only if those columns are in the index. `select *` (the AR default) never is. |
| `add_index ..., include: [:total]` (Rails 7.1+, PostgreSQL) | Adds `INCLUDE (total)`. |

Where it breaks: ActiveRecord loads every column by default, so a covering index only helps `pluck`, `select(...)` or explicit queries. In MySQL InnoDB every secondary index entry carries the primary key, so `(customer_id)` already covers `SELECT id`. In PostgreSQL it does not; `id` is not in the index unless you add it.

## Gotchas

- **Wrong order is silent.** The planner may still pick a badly ordered index and show `Index Cond`; only `BUFFERS` reveals that it read 1,000 pages for 23 rows.
- **Index-only is not heap-free on a hot table.** Frequent updates keep pages out of the visibility map. Watch `Heap Fetches`; tune autovacuum on that table.
- **Mixed sort directions.** `ORDER BY customer_id, created_at DESC` can't be read straight off an ascending index; PostgreSQL adds an `Incremental Sort`. Declare `(customer_id, created_at DESC)` if you need it.
- **Every index costs writes.** Updating an included column rules out HOT updates, so every index gets a new entry.

## Interview questions

- **What is the leftmost-prefix rule?** A composite B+ tree is sorted by its first column, then the next. Only conditions on a leading prefix of the columns narrow the scanned range; conditions on later columns alone mean scanning the whole index.
- **How do you order columns in a composite index?** Equality columns first, then a single range or sort column. Columns after a range condition no longer narrow the scan.
- **What is a covering index?** One that contains every column the query reads, so the database answers from the index without visiting the table.
- **Why can PostgreSQL's index-only scan still touch the table?** The index has no visibility information. If the visibility map doesn't mark the page all-visible, PostgreSQL fetches the heap tuple to check it.
- **`INCLUDE` vs adding the column to the key?** `INCLUDE` columns sit only in leaf entries: no seeking or ordering on them, but they can extend a unique index without changing what "unique" means.

## Try it

Using `generate_series`, create a million-row `orders(customer_id int, created_at timestamptz, total numeric)` table and `VACUUM ANALYZE` it. Create `(created_at, customer_id)`, run `EXPLAIN (ANALYZE, BUFFERS)` on `SELECT customer_id, created_at ... WHERE customer_id = 42 AND created_at >= ... AND created_at < ...` and note the buffer count. Swap to `(customer_id, created_at)` and compare. Then update a few of customer 42's rows, rerun, and watch `Heap Fetches` rise and fall back after VACUUM.
