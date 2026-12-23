## The idea

A window function computes a value for each row from a set of related rows, **without collapsing them**. `GROUP BY` turns 1,000 orders into 50 user rows; `sum(amount) OVER (PARTITION BY user_id)` keeps all 1,000 rows and puts each user's total next to every one of their orders.

Window functions answer the classic interview prompts: rank the rows, top N per group, running total, moving average, compare with the previous row, deduplicate keeping the latest, find streaks.

```sql
function(...) OVER (
  PARTITION BY dept          -- restart for each dept (optional)
  ORDER BY amt DESC          -- order inside the partition (optional)
  ROWS BETWEEN 2 PRECEDING AND CURRENT ROW   -- the frame (optional)
)
```

Three families:

- **Ranking**: `row_number`, `rank`, `dense_rank`, `ntile`, `percent_rank`. With ties at second place: `row_number` 1,2,3,4; `rank` 1,2,2,4; `dense_rank` 1,2,2,3.
- **Offset**: `lag(x, n, default)`, `lead`, `first_value`, `last_value`, `nth_value`.
- **Aggregates as windows**: `sum`, `avg`, `count`, `min`, `max` with an `OVER` clause.

## How it works inside

Windows are evaluated **after** `WHERE`, `GROUP BY` and `HAVING`, and before `DISTINCT`, `ORDER BY` and `LIMIT`. That is why you cannot use them in `WHERE` (wrap the query and filter outside), and why `sum(sum(amt)) OVER ()` is legal: the window runs over the grouped rows.

PostgreSQL executes them with a **WindowAgg** node:

```text
WindowAgg                         for each partition, in order:
  -> Sort                           keep the rows of the current frame
       Sort Key: dept, amt DESC     compute the function for the current row
  -> Seq Scan on sales              slide the frame forward
```

The input must be sorted by `PARTITION BY` then `ORDER BY` columns. An index on `(dept, amt)` can provide that order and remove the Sort. Several windows with the same `OVER` clause share one WindowAgg; different clauses need extra sorts, so naming a window (`WINDOW w AS (...)`) and reusing it is both tidier and cheaper.

The **frame** is the subset of the partition an aggregate or `first_value`/`last_value` looks at. The defaults surprise people:

```text
OVER ()                               frame = whole result
OVER (PARTITION BY d)                 frame = whole partition
OVER (ORDER BY pts)                   frame = RANGE BETWEEN UNBOUNDED PRECEDING
                                              AND CURRENT ROW
                                      "current row" includes all PEERS (ties)

pts:   80   90   90   100
sum:   80  260  260   360    <- default RANGE: both 90s see each other
sum:   80  170  260   360    <- ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
```

Two consequences: a running total over a non-unique order gives tied rows the same value, and `last_value(x) OVER (ORDER BY ...)` returns the current row (or its last peer), not the last row of the partition. Use `ROWS` frames with a unique tiebreaker for running totals, and `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING` for `last_value`.

MySQL supports window functions from 8.0 with the same syntax and default frame rules. MySQL 5.7 has none, which is why older code uses variables or self joins.

## Code you will write

```sql
-- Top 3 orders per user (ties broken by id, so exactly 3)
SELECT *
FROM (
  SELECT o.*,
         row_number() OVER (PARTITION BY user_id ORDER BY amount DESC, id) AS rn
  FROM orders o
) t
WHERE rn <= 3;

-- Running balance and day-over-day change
SELECT day, amount,
       sum(amount) OVER (ORDER BY day ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS balance,
       amount - lag(amount, 1, 0) OVER (ORDER BY day) AS change
FROM daily_totals;

-- Share of department total
SELECT emp, amt, round(100.0 * amt / sum(amt) OVER (PARTITION BY dept), 1) AS pct
FROM sales;

-- Deduplicate: keep the lowest id per email
DELETE FROM accounts
WHERE id IN (
  SELECT id FROM (
    SELECT id, row_number() OVER (PARTITION BY lower(email) ORDER BY id) AS rn
    FROM accounts) t
  WHERE rn > 1);

-- Streaks (gaps and islands): consecutive days share d - row_number
SELECT user_id, min(d) AS from_day, max(d) AS to_day, count(*) AS days
FROM (SELECT user_id, d,
             d - (row_number() OVER (PARTITION BY user_id ORDER BY d))::int AS grp
      FROM logins) t
GROUP BY user_id, grp;
```

For one row per group in PostgreSQL, `SELECT DISTINCT ON (user_id) * FROM orders ORDER BY user_id, created_at DESC` is shorter and often faster than `row_number() = 1`.

## Coming from Rails

ActiveRecord has no window-function DSL, so you drop to SQL fragments:

| Need | ActiveRecord | Database |
|---|---|---|
| latest order per user | `Order.select('DISTINCT ON (user_id) *').order(:user_id, created_at: :desc)` | one sort, keep first per key |
| top N per group | `Order.from(Order.select('orders.*, row_number() OVER (...) AS rn'), :orders).where('rn <= 3')` | WindowAgg in a subquery, filter outside |
| running total | `select('sum(amount) OVER (ORDER BY day ROWS ...) AS balance')` | WindowAgg over a sort |

Where it breaks: `find_each` / `in_batches` add `WHERE id > last_id` to each batch, and windows run after WHERE, so a `row_number` or running total in the select list only sees the rows of the current batch. Wrap the window query in `from(...)` so it is computed over the whole table first, or compute it in one query without batching.

## Gotchas

- **Default frame includes peers.** Running totals on a non-unique order jump in steps. Use `ROWS` and a unique tiebreaker.
- **`last_value` without a full frame** returns the current row.
- **`row_number` with ties is arbitrary.** Add a tiebreaker (`ORDER BY amount DESC, id`) or the "top 1" can change between runs.
- **ORDER BY inside OVER does not order the output.** Add an outer `ORDER BY`.
- **No windows in WHERE, GROUP BY or HAVING.** Wrap in a subquery or CTE.
- **`lag` returns NULL on the first row** of each partition; give it a default when doing arithmetic.

## Interview questions

- **ROW_NUMBER vs RANK vs DENSE_RANK?** All number rows in order; on ties, ROW_NUMBER still increments, RANK repeats and skips, DENSE_RANK repeats without gaps.
- **How do you get the top 3 per category?** Compute `row_number() OVER (PARTITION BY category ORDER BY score DESC)` in a subquery and filter `rn <= 3` outside; use `rank` if ties should all be kept.
- **Window function vs GROUP BY?** GROUP BY collapses rows to one per group; a window keeps every row and adds a per-row value computed from its partition.
- **Why does my running total repeat values?** The default frame is RANGE, which includes tied rows; switch to ROWS and a unique order.
- **Nth highest salary?** `dense_rank() OVER (ORDER BY salary DESC) = n` in a subquery; `LIMIT 1 OFFSET n-1` is wrong when salaries repeat.

## Try it

Create `sales(dept, emp, amt, day)` with a tie inside one department. Write the top-1-per-department query with `row_number`, `rank` and `DISTINCT ON`, and explain the different row counts. Then compute a running total with the default frame and with `ROWS`, and find the row where they differ. Check `EXPLAIN` for the WindowAgg and Sort nodes.
