## The idea

`GROUP BY` collapses many rows into one row per distinct key, and aggregates (`count`, `sum`, `avg`, `min`, `max`, `string_agg`, `array_agg`) summarise each group. Most "write this query" interview rounds are a GROUP BY with a twist: a `HAVING`, a conditional count, a NULL, or a join that multiplies rows.

The key to reading any of them is the **logical order** in which a SELECT is evaluated:

```text
FROM / JOIN  ->  WHERE  ->  GROUP BY  ->  HAVING  ->  SELECT  ->  DISTINCT  ->  ORDER BY  ->  LIMIT
   rows          filter      make          filter     compute     dedupe       sort        cut
                 rows        groups        groups     columns
                                                      + aliases
```

This explains most errors. `WHERE count(*) > 1` fails because groups do not exist yet. `WHERE total > 10` fails because the alias `total` is created later, in SELECT. `ORDER BY total` works because ORDER BY runs after SELECT. The planner can execute steps in another physical order (push filters down, use an index to avoid a sort), but the answer must be as if this order was followed.

## How it works inside

PostgreSQL has two ways to group, and `EXPLAIN` tells you which one it picked:

```text
HashAggregate                         GroupAggregate
  Group Key: user_id                    Group Key: user_id
  -> Seq Scan on orders                 -> Sort (or Index Scan on user_id)
                                             Sort Key: user_id
build a hash table keyed by           read rows already sorted by the key;
user_id, update running sum/count     when the key changes, emit the group
per entry; emit all at the end        streams, little memory, output sorted
needs memory for every group          needs sorted input
(spills to disk past work_mem x
 hash_mem_multiplier)
```

Each aggregate keeps a small **transition state** per group: `count` keeps an integer, `avg` keeps a sum and a count, `sum` a running total. When the group ends, a final function turns the state into the result (for `avg`, sum / count). `count(DISTINCT x)` has to remember every distinct value it has seen in the group, which is why it is much more expensive than `count(x)`.

NULL handling follows directly from those states:

- `count(*)` counts rows. `count(col)` and every other aggregate **skip NULL inputs**.
- `sum` of zero non-NULL inputs is NULL, not 0. `count` of nothing is 0.
- For grouping, all NULL keys are treated as equal and form one group, the same as `DISTINCT`.
- Without `GROUP BY`, an aggregate query is one group over the whole input and always returns one row, even for an empty table. With `GROUP BY` and no input rows, it returns zero rows.

MySQL 8 groups with an internal temporary table or, when an index already provides the key order, by scanning that index. The rules for results are the same.

## Code you will write

```sql
-- Users with more than one paid order (WHERE filters rows, HAVING filters groups)
SELECT user_id, count(*) AS paid_orders
FROM orders
WHERE status = 'paid'
GROUP BY user_id
HAVING count(*) > 1;

-- Several conditional counts in one pass
SELECT user_id,
       count(*)                                   AS total,
       count(*) FILTER (WHERE status = 'paid')     AS paid,
       sum(CASE WHEN status = 'refunded' THEN 1 ELSE 0 END) AS refunded,
       COALESCE(sum(amount), 0)                   AS revenue
FROM orders
GROUP BY user_id;

-- Duplicate emails, ignoring case
SELECT lower(email) AS email, count(*), array_agg(id ORDER BY id) AS ids
FROM accounts
GROUP BY lower(email)
HAVING count(*) > 1;

-- Totals plus a grand total row; GROUPING() tells them apart
SELECT status, GROUPING(status) AS is_total, count(*)
FROM orders
GROUP BY ROLLUP (status);
```

`FILTER` is standard SQL and PostgreSQL supports it; MySQL does not, so write the `sum(CASE ...)` form there.

## Coming from Rails

| ActiveRecord | SQL | Notes |
|---|---|---|
| `Order.group(:status).count` | `SELECT status, count(*) ... GROUP BY status` | returns a Hash; the NULL group appears under the key `nil` |
| `Order.group(:user_id).having('count(*) > 1').count` | `GROUP BY ... HAVING` | `having` needs the aggregate expression, not an alias |
| `Order.where(status: 'paid').sum(:amount)` | `SELECT sum(amount) ... WHERE` | Rails returns 0 for an empty result; raw SQL returns NULL |
| `Order.count(:amount)` | `count(amount)` | skips NULLs, unlike `Order.count` |
| `Order.distinct.count(:user_id)` | `count(DISTINCT user_id)` | |
| `User.joins(:orders).group('users.id').select('users.*, count(*) AS n')` | GROUP BY the PK | allowed because other columns depend on the primary key |

Where it breaks: `.group(:user_id).sum(:amount)` after a `joins` to a second has-many table multiplies the amounts (join fan-out). And `Order.group(:status).count` with an `.order(:created_at)` fails in PostgreSQL, because `created_at` is neither grouped nor aggregated.

## Gotchas

- **Non-grouped columns.** PostgreSQL and MySQL 8 (with the default `ONLY_FULL_GROUP_BY`) reject `SELECT user_id, status ... GROUP BY user_id`. Grouping by a primary key is the exception.
- **Integer division.** `sum(x) / count(*)` on integers truncates. Use `avg(x)` or cast to `numeric`.
- **`count(CASE WHEN ... THEN 1 ELSE 0 END)`** counts every row, because 0 is not NULL. Use `sum`, or drop the `ELSE`.
- **`avg` ignores NULLs**, which is not the same as treating them as 0.
- **HAVING without GROUP BY** filters the single whole-table group and can return zero rows.
- **Case and collation.** PostgreSQL groups `'A@x.io'` and `'a@x.io'` separately; MySQL's default `utf8mb4_0900_ai_ci` collation puts them together.

## Interview questions

- **WHERE vs HAVING?** WHERE filters input rows before grouping and cannot use aggregates; HAVING filters groups after aggregation.
- **`count(*)` vs `count(col)` vs `count(DISTINCT col)`?** Rows; non-NULL values; distinct non-NULL values.
- **What does `sum` return for no rows?** NULL. Wrap it in `COALESCE(sum(x), 0)` when you need zero.
- **Why can ORDER BY use an alias but WHERE cannot?** WHERE is evaluated before SELECT computes the alias; ORDER BY after.
- **HashAggregate vs GroupAggregate?** Hashing builds a table of all groups in memory; GroupAggregate streams over input sorted by the key, which is cheap if an index already provides that order.

## Try it

Load the five-row `orders` table from the quiz (with NULL amounts and statuses). Predict, then run: `count(*)`, `count(amount)`, `avg(amount)`, `sum(amount) WHERE false`, and `GROUP BY status`. Then write one query that returns, per user, total orders, paid orders and revenue (0 instead of NULL), and look at its `EXPLAIN` to see whether PostgreSQL chose HashAggregate or GroupAggregate.
