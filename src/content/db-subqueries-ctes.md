## The idea

A **subquery** is a query inside another one. Where it sits decides what it must return:

| Kind | Example | Must return |
|---|---|---|
| scalar | `(SELECT max(amount) FROM orders)` in SELECT or WHERE | at most one row, one column |
| row set for a test | `id IN (SELECT ...)`, `EXISTS (SELECT ...)` | any number of rows |
| derived table | `FROM (SELECT ...) t` | a table |
| lateral | `JOIN LATERAL (SELECT ... WHERE o.user_id = u.id LIMIT 3)` | a table per outer row |

A subquery is **correlated** when it references a column of the outer query (`WHERE o.user_id = u.id`). Logically it runs once per outer row; physically the planner usually turns it into a join.

A **CTE** (`WITH name AS (...)`) names a subquery so you can read the query top to bottom and reference it more than once. `WITH RECURSIVE` adds something plain subqueries cannot do: walk a tree or graph of unknown depth.

## How it works inside

### EXISTS, IN and NOT IN

The planner rewrites `EXISTS` and `IN (subquery)` into a **semi join**, and `NOT EXISTS` into an **anti join**, so they can use hash, merge or nested-loop joins like any other join.

`NOT IN` is different, because of NULL:

```text
3 NOT IN (1, 2, NULL)
  = 3 <> 1 AND 3 <> 2 AND 3 <> NULL
  = true   AND true   AND NULL
  = NULL                      -> row is NOT returned

NOT EXISTS (... WHERE o.user_id = 3)
  = "no row matched"          -> true or false, never NULL
```

One NULL in the subquery makes `NOT IN` return no rows at all. Because of this the planner cannot treat `NOT IN` as an anti join; it shows up as `Filter: (NOT (hashed SubPlan 1))`, or worse, a plain subplan rerun per row when the subquery result is too big to hash. Prefer `NOT EXISTS`.

### Recursive CTEs

```text
WITH RECURSIVE r AS ( anchor  UNION [ALL]  recursive part reading r )

working table <- anchor rows;  result <- anchor rows
loop:
   new <- recursive part run against the working table only
   (UNION: drop rows already in result)
   if new is empty: stop
   result += new;  working table <- new
```

Each step only sees the rows the previous step produced. It stops when a step adds nothing. With `UNION ALL` on a cyclic graph it never stops; `UNION` removes repeated rows, and PostgreSQL 14+ adds `CYCLE col SET is_cycle USING path` to stop on revisits even when rows carry a depth or path.

### Materialization (PostgreSQL 12+)

Before PostgreSQL 12, every CTE was computed once into a temporary work table, an "optimization fence": filters outside could not reach inside, and indexes on the underlying table were not used. Since 12:

- A non-recursive, side-effect-free CTE referenced **once** is inlined like a subquery.
- Referenced **twice or more**, it is materialized (computed once, scanned as `CTE Scan`).
- `WITH c AS MATERIALIZED (...)` / `AS NOT MATERIALIZED (...)` overrides the choice.
- Recursive CTEs and data-modifying CTEs (`WITH d AS (DELETE ... RETURNING *)`) are always computed once, and data-modifying ones always run to completion even if nothing reads them.

## Code you will write

```sql
-- Users with no orders: correct even if orders.user_id has NULLs
SELECT u.* FROM users u
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.user_id = u.id);

-- Correlated: employees above their department average
SELECT name, dept, salary FROM emp e
WHERE salary > (SELECT avg(salary) FROM emp WHERE dept = e.dept);

-- Latest 3 orders per user, using an index on (user_id, created_at)
SELECT u.id, o.*
FROM users u
CROSS JOIN LATERAL (
  SELECT * FROM orders o
  WHERE o.user_id = u.id
  ORDER BY created_at DESC LIMIT 3) o;

-- Whole subtree under a manager, with depth
WITH RECURSIVE sub AS (
  SELECT id, name, manager_id, 0 AS depth FROM emp WHERE id = 2
  UNION ALL
  SELECT e.id, e.name, e.manager_id, s.depth + 1
  FROM emp e JOIN sub s ON e.manager_id = s.id)
SELECT * FROM sub ORDER BY depth;
```

## Coming from Rails

| ActiveRecord | SQL | Notes |
|---|---|---|
| `User.where(id: Order.select(:user_id))` | `id IN (SELECT user_id ...)` | semi join, safe |
| `User.where.not(id: Order.select(:user_id))` | `id NOT IN (SELECT user_id ...)` | returns nothing if any `user_id` is NULL |
| `User.where.missing(:orders)` | `LEFT JOIN ... WHERE orders.id IS NULL` | anti join, safe |
| `User.where(Order.where('orders.user_id = users.id').arel.exists)` | `EXISTS (...)` | correlated semi join |
| `Order.with(recent: Order.where(...))` (Rails 7.1+) | `WITH recent AS (...)` | inlined by PostgreSQL 12+ if used once |

Where it breaks: `where.not(id: ...)` with a nullable foreign key is the classic silent bug. Add `.where.not(user_id: nil)` inside the subquery, or switch to `where.missing` or `NOT EXISTS`.

## Gotchas

- **`NOT IN` with NULLs** returns zero rows. `<> ALL` has the same problem.
- **Scalar subquery returning two rows** is a runtime error ("more than one row returned by a subquery used as an expression"), raised only when such a row is reached, so it can pass tests and fail in production.
- **Scalar subquery returning zero rows** gives NULL, and `x > NULL` filters the row out.
- **CTE as a fence.** On PostgreSQL 11 or earlier, or with `MATERIALIZED`, filters are not pushed into the CTE. On 12+ a CTE used twice is still materialized and loses index access; use `NOT MATERIALIZED` when that hurts.
- **Recursive CTE without a stop condition** on cyclic data runs until `statement_timeout`. Use `UNION`, the `CYCLE` clause, or a depth limit.

## Interview questions

- **EXISTS vs IN vs NOT IN?** `EXISTS` and `IN` both become semi joins and give the same result. `NOT EXISTS` is a NULL-safe anti join; `NOT IN` returns nothing if the subquery yields any NULL.
- **What is a correlated subquery?** A subquery that references the outer row, logically evaluated per outer row; the planner often turns it into a join.
- **How does a recursive CTE terminate?** When an iteration produces no new rows. UNION also discards duplicates, which stops simple cycles.
- **Are CTEs an optimization fence in PostgreSQL?** Not since 12 for side-effect-free CTEs referenced once; they are inlined. Multiply-referenced, recursive and data-modifying CTEs are still computed once.
- **What does LATERAL add?** It lets a subquery in FROM reference earlier tables, so it can run per outer row; ideal for top-N per group with LIMIT.

## Try it

Create `users` and `orders` with one order whose `user_id` is NULL. Run "users without orders" with `NOT IN`, `NOT EXISTS` and `LEFT JOIN ... IS NULL`, and compare results and `EXPLAIN` plans. Then build a small `emp` hierarchy and write a recursive CTE that prints each employee with their full chain of managers as a text path (`ceo > vp > dev`).
