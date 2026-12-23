## The idea

A join takes rows from two tables and pairs them up wherever the `ON` condition is **true**. Everything else about joins follows from that one sentence plus SQL's three-valued logic: a comparison with NULL is neither true nor false, it is NULL, and NULL is not true.

| Join | Keeps |
|---|---|
| `INNER JOIN` | only pairs that match |
| `LEFT JOIN` | every left row; unmatched ones get NULLs on the right |
| `RIGHT JOIN` | every right row (a LEFT JOIN with the tables swapped) |
| `FULL JOIN` | every row from both sides |
| `CROSS JOIN` | every left row with every right row (N x M) |
| semi join (`EXISTS`, `IN`) | left rows that have at least one match, each once |
| anti join (`NOT EXISTS`) | left rows that have no match |

A **self join** is not a separate type: it is any join between two aliases of the same table, such as employees and their managers.

## How it works inside

Logically, every join starts as a cross product, keeps the pairs where `ON` is true, and then (for outer joins) adds back the unmatched rows padded with NULLs. Only after that does `WHERE` run.

```text
users            orders (user_id)        users LEFT JOIN orders ON o.user_id = u.id
1 ann            10 -> 1                 ann | 10
2 bob            11 -> 1                 ann | 11
3 cy             12 -> 2                 bob | 12
                 13 -> NULL              cy  | NULL   <- added back: no match
                                         (order 13 matches nobody, so it is gone)

then WHERE o.status = 'paid'
   cy's row has status NULL -> NULL = 'paid' is NULL -> row removed
   result: inner-join rows only
```

That is the most common join bug in interviews and in production: a condition on the right table placed in `WHERE` silently turns a LEFT JOIN into an inner join. Put it in `ON` and it only changes *which* rows match, so cy stays. The reverse is also true: a condition on the left table in `ON` does **not** filter left rows; they just come back unmatched.

Two more consequences:

- **Fan-out.** Joining a parent to a one-to-many child repeats the parent once per child. `SUM(users.credit)` across a join to orders counts ann's credit twice. Aggregate the child first, or use `EXISTS` when you only need to filter.
- **NULL keys never match.** `a.k = b.k` with both NULL is NULL. If you really want NULLs to pair up, use `a.k IS NOT DISTINCT FROM b.k` (which also stops the planner from using a plain hash or merge join on that column).

How the database *executes* a join (nested loop, hash, merge) is a separate question covered in the join-algorithms level. The result is the same whichever one it picks.

## Code you will write

```sql
-- Users with their paid orders, keeping users who have none
SELECT u.name, o.id
FROM users u
LEFT JOIN orders o
  ON o.user_id = u.id AND o.status = 'paid';

-- Anti join: users with no orders at all (two correct forms)
SELECT u.name FROM users u
LEFT JOIN orders o ON o.user_id = u.id
WHERE o.id IS NULL;

SELECT u.name FROM users u
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.user_id = u.id);

-- Semi join: users with at least one order, each listed once
SELECT u.name FROM users u
WHERE EXISTS (SELECT 1 FROM orders o WHERE o.user_id = u.id);

-- Avoid fan-out: aggregate the child before joining
SELECT u.name, u.credit, t.total
FROM users u
LEFT JOIN (SELECT user_id, sum(amount) AS total
           FROM orders GROUP BY user_id) t ON t.user_id = u.id;

-- Self join: employee and manager (LEFT keeps the root)
SELECT e.name, m.name AS manager
FROM emp e LEFT JOIN emp m ON m.id = e.manager_id;
```

In the anti-join form, test a column that cannot be NULL in a real match (the primary key), not a nullable column such as `status`.

## Coming from Rails

| ActiveRecord | SQL it runs | Watch out |
|---|---|---|
| `User.joins(:orders)` | `INNER JOIN` | duplicates users with several orders; `.count` counts join rows |
| `User.left_joins(:orders)` | `LEFT OUTER JOIN` | `.where(orders: { status: 'paid' })` puts the filter in WHERE and drops users without orders |
| `User.where.missing(:orders)` (Rails 6.1+) | `LEFT JOIN ... WHERE orders.id IS NULL` | the anti-join pattern above |
| `User.where(id: Order.select(:user_id))` | `IN (subquery)` | a semi join; `where.not` gives `NOT IN`, unsafe if `user_id` can be NULL |
| `includes(:orders).references(:orders)` | one big `LEFT OUTER JOIN` | fan-out of columns for every child row |

Where it breaks: `joins(:orders).sum('users.credit')` double-counts, and `.distinct` does not help a `SUM`. To filter a left join on the child table and keep parents, write the condition into the join with a string: `joins("LEFT JOIN orders ON orders.user_id = users.id AND orders.status = 'paid'")`.

## Gotchas

- **WHERE on the right table of a LEFT JOIN** discards the NULL-extended rows. Move it to `ON`, or allow `IS NULL` explicitly.
- **Inner join after a left join** drops the NULL-extended rows too, because `p.order_id = NULL` never matches. Keep the chain LEFT if you need them.
- **NATURAL JOIN** joins on every column with the same name, including `id` and `created_at`. A new column can change the result. Write `ON` or `USING`.
- **`COUNT(*)` after a LEFT JOIN** counts the padded row, so users with no orders show 1. Use `COUNT(o.id)`.

## Interview questions

- **What is the difference between ON and WHERE for a LEFT JOIN?** ON decides which right rows match; unmatched left rows are still kept. WHERE runs after the join and can remove those NULL-extended rows, turning it into an inner join.
- **How do you find rows with no match?** `NOT EXISTS (correlated subquery)` or `LEFT JOIN ... WHERE right.pk IS NULL`. Avoid `NOT IN` when the subquery column can be NULL.
- **What is a semi join?** It returns each left row at most once if any match exists: `EXISTS` or `IN`. A plain join would repeat the row per match.
- **Why does a sum go up after adding a join?** One-to-many fan-out repeats the parent row. Aggregate the child in a subquery first, then join.
- **Do NULL keys match in a join?** No. `NULL = NULL` is NULL. Use `IS NOT DISTINCT FROM` if you need it.

## Try it

Create `users` and `orders` as in the diagram (include an order with a NULL `user_id`). Write the same "users and their paid orders" query three ways: filter in WHERE, filter in ON, and as a FULL JOIN. Predict the row count of each before running it, then check in `psql`. Finally, compute each user's total credit both with a plain join and with a pre-aggregated subquery, and explain the difference.
