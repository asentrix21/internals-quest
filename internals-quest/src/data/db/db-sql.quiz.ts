import type { Question } from '../../types.ts'

// Small tables shared by several questions.
const USERS_ORDERS = `users:  (id, name)
        (1, 'ann'), (2, 'bob'), (3, 'cy')
orders: (id, user_id, status)
        (10, 1, 'paid'), (11, 1, 'refunded'),
        (12, 2, 'paid'), (13, NULL, 'paid')`

const ORDERS_AGG = `orders: (id, user_id, amount, status)
  (1, 1,    50,   'paid')
  (2, 1,    NULL, 'paid')
  (3, 2,    30,   NULL)
  (4, 2,    30,   'refunded')
  (5, NULL, 40,   NULL)`

const SCORES = `scores: (name, pts)
  ('ann', 100), ('bob', 90), ('cy', 90), ('dee', 80)`

const SALES = `sales: (dept, emp, amt, day)
  ('eng', 'a', 10, '2024-01-01')
  ('eng', 'b', 30, '2024-01-02')
  ('eng', 'c', 30, '2024-01-03')
  ('ops', 'd',  5, '2024-01-01')
  ('ops', 'e', 15, '2024-01-04')`

const SUBQ = `users:  (id, name)  (1,'ann'), (2,'bob'), (3,'cy')
orders: (id, user_id, amount)
        (10, 1, 50), (11, 1, 20), (12, 2, 30), (13, NULL, 40)`

// Quiz questions for db-sql, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'db-joins': [
    {
      q: 'How many rows does this query return?',
      code: `${USERS_ORDERS}

SELECT u.name, o.id
FROM users u
LEFT JOIN orders o ON o.user_id = u.id;`,
      options: ['4', '3', '5', '12'],
      answer: 0,
      explain: 'ann matches two orders, bob one, and cy none, so cy appears once with `o.id` NULL: 2 + 1 + 1 = 4. Order 13 has a NULL `user_id`, matches no user, and a LEFT JOIN does not keep unmatched right rows.',
    },
    {
      q: 'The same data. Which rows come back?',
      code: `${USERS_ORDERS}

SELECT u.name, o.id
FROM users u
LEFT JOIN orders o ON o.user_id = u.id
WHERE o.status = 'paid';`,
      options: [
        '(ann, 10), (bob, 12)',
        '(ann, 10), (bob, 12), (cy, NULL)',
        '(ann, 10), (ann, 11), (bob, 12), (cy, NULL)',
        '(ann, 10), (bob, 12), (NULL, 13)',
      ],
      answer: 0,
      explain: 'WHERE runs after the join. cy\'s NULL-extended row has `o.status` NULL, and `NULL = \'paid\'` is not true, so it is filtered out. A WHERE filter on the right table makes the LEFT JOIN behave like an inner join.',
    },
    {
      q: 'Now the filter moves into the ON clause. Which rows come back?',
      code: `${USERS_ORDERS}

SELECT u.name, o.id
FROM users u
LEFT JOIN orders o
  ON o.user_id = u.id AND o.status = 'paid';`,
      options: [
        '(ann, 10), (bob, 12), (cy, NULL)',
        '(ann, 10), (bob, 12)',
        '(ann, 10), (ann, 11), (bob, 12), (cy, NULL)',
        '(ann, 10), (ann, NULL), (bob, 12), (cy, NULL)',
      ],
      answer: 0,
      explain: 'In ON, the status test only decides which orders match. Order 11 simply fails to match; ann still has order 10. cy matches nothing and is kept with NULLs, because LEFT JOIN keeps every left row.',
    },
    {
      q: 'A condition on the **left** table goes in the ON clause. How many rows come back?',
      code: `${USERS_ORDERS}

SELECT u.name, o.id
FROM users u
LEFT JOIN orders o
  ON o.user_id = u.id AND u.name = 'ann';`,
      options: [
        '4: ann twice with her orders, bob and cy with NULL',
        '2: only ann\'s two orders',
        '3: ann twice and bob once',
        '1: ann with her first order',
      ],
      answer: 0,
      explain: 'ON never removes left rows in a LEFT JOIN; it only controls matching. bob and cy fail the ON condition, so they come back NULL-extended. To restrict which users appear, put `u.name = \'ann\'` in WHERE.',
    },
    {
      q: 'How many rows does the FULL OUTER JOIN return?',
      code: `${USERS_ORDERS}

SELECT u.name, o.id
FROM users u
FULL JOIN orders o ON o.user_id = u.id;`,
      options: ['5', '4', '6', '12'],
      answer: 0,
      explain: 'The 3 matched pairs, plus cy with no order, plus order 13 with no user (name NULL): 5 rows. A FULL JOIN keeps unmatched rows from both sides.',
    },
    {
      q: 'users have a `credit` column: ann 100, bob 50, cy 10. What does this return?',
      code: `${USERS_ORDERS}

SELECT SUM(u.credit)
FROM users u
JOIN orders o ON o.user_id = u.id;`,
      options: ['250', '150', '160', '310'],
      answer: 0,
      explain: 'The join produces one row per order: ann appears twice, so her 100 is counted twice: 100 + 100 + 50 = 250. This is join fan-out. Aggregate before joining, or use `EXISTS` if you only need to filter.',
    },
    {
      q: 'An inner join follows a left join. Which users appear in the result?',
      code: `${USERS_ORDERS}
payments: (id, order_id)  (100, 10), (101, 12)

SELECT u.name, o.id, p.id
FROM users u
LEFT JOIN orders o ON o.user_id = u.id
JOIN payments p ON p.order_id = o.id;`,
      options: ['ann and bob', 'ann, bob and cy', 'ann only', 'ann, bob, cy and a NULL user'],
      answer: 0,
      explain: 'cy survives the LEFT JOIN with `o.id` NULL, but the following inner join needs `p.order_id = NULL`, which is never true, so cy is dropped. Make the second join a LEFT JOIN too if cy must stay.',
    },
    {
      q: 'How many rows does this count?',
      code: `a: (k)  1, NULL
b: (k)  1, NULL, NULL

SELECT count(*) FROM a JOIN b ON a.k = b.k;`,
      options: ['1', '3', '5', '0'],
      answer: 0,
      explain: '`NULL = NULL` is NULL, not true, so NULL keys never join. Only the 1-to-1 pair matches. Use `a.k IS NOT DISTINCT FROM b.k` if you really want NULLs to match (that gives 3).',
    },
    {
      q: 'You want each employee next to their manager\'s name. Which row is missing?',
      code: `emp: (id, name, manager_id)
  (1, 'ceo', NULL), (2, 'vp', 1), (3, 'dev', 2), (4, 'dev2', 2)

SELECT e.name, m.name AS manager
FROM emp e
JOIN emp m ON m.id = e.manager_id;`,
      options: [
        'ceo, because the top of the tree has no manager to match',
        'vp, because a table cannot match its own parent row',
        'None: a self join returns every row once',
        'dev2, because two employees share a manager',
      ],
      answer: 0,
      explain: 'A self join is an ordinary join between two aliases of one table. The ceo\'s `manager_id` is NULL, so the inner join drops that row. Use `LEFT JOIN emp m` to keep it with a NULL manager.',
    },
    {
      q: 'Which query returns users who have **no** orders (cy) on this data?',
      code: `${USERS_ORDERS}`,
      options: [
        'SELECT u.name FROM users u LEFT JOIN orders o ON o.user_id = u.id WHERE o.id IS NULL',
        'SELECT u.name FROM users u LEFT JOIN orders o ON o.user_id = u.id AND o.id IS NULL',
        'SELECT u.name FROM users u JOIN orders o ON o.user_id = u.id WHERE o.id IS NULL',
        'SELECT u.name FROM users u WHERE u.id <> ALL (SELECT user_id FROM orders)',
      ],
      answer: 0,
      explain: 'The anti-join pattern tests in WHERE, after the join has produced NULL-extended rows. Putting `o.id IS NULL` in ON returns all three users; the inner join returns nothing; `<> ALL` over a list containing NULL is never true, so it returns nothing either.',
    },
    {
      q: 'On this data, what does Rails `User.joins(:orders).count` return?',
      code: `${USERS_ORDERS}

-- Rails runs roughly:
SELECT COUNT(*) FROM users
INNER JOIN orders ON orders.user_id = users.id;`,
      options: ['3', '2', '4', '1'],
      answer: 0,
      explain: '`joins` is an INNER JOIN, and ann has two orders, so she is counted twice: 3. Use `.distinct.count`, or `User.where(id: Order.select(:user_id))` / `EXISTS`, to count users rather than join rows.',
    },
    {
      q: 'How many rows does a CROSS JOIN of these two tables produce?',
      code: `${USERS_ORDERS}

SELECT * FROM users CROSS JOIN orders;`,
      options: ['12', '7', '4', '3'],
      answer: 0,
      explain: 'A cross join is the Cartesian product: every user with every order, 3 x 4 = 12. A join with a missing or always-true ON condition behaves the same way, which is how accidental row explosions happen.',
    },
    {
      q: 'Both tables have `id` and `created_at` columns. What does the NATURAL JOIN return?',
      code: `invoices:  (id, created_at, total)      (1, '2024-01-01', 5)
line_items:(id, invoice_id, created_at) (9, 1, '2024-01-02')

SELECT count(*) FROM invoices NATURAL JOIN line_items;`,
      options: [
        '0: it joins on every same-named column, so id = id AND created_at = created_at',
        '1: it joins line_items.invoice_id to invoices.id',
        '1: it joins on the primary key only',
        'An error: NATURAL JOIN needs a foreign key',
      ],
      answer: 0,
      explain: 'NATURAL JOIN silently uses all columns with matching names. Here that is `id` and `created_at`, which never line up. Adding a column later can change the join. Spell out `ON` (or `USING (col)`) instead.',
    },
    {
      q: 'Which query returns exactly the same rows as `users u LEFT JOIN orders o ON o.user_id = u.id`?',
      options: [
        'orders o RIGHT JOIN users u ON o.user_id = u.id',
        'orders o LEFT JOIN users u ON o.user_id = u.id',
        'users u FULL JOIN orders o ON o.user_id = u.id',
        'users u JOIN orders o ON o.user_id = u.id',
      ],
      answer: 0,
      explain: 'A RIGHT JOIN keeps every row of the right table, so swapping the table order turns it into the LEFT JOIN. Most teams write only LEFT JOINs for readability; PostgreSQL can also flip join sides internally when it plans.',
    },
    {
      q: 'An "orders per user" report says cy has 1 order. Why, and what is the fix?',
      code: `${USERS_ORDERS}

SELECT u.name, count(*) AS orders
FROM users u
LEFT JOIN orders o ON o.user_id = u.id
GROUP BY u.name;`,
      options: [
        '`count(*)` counts cy\'s NULL-extended row; use `count(o.id)`, which skips NULLs and gives 0',
        'LEFT JOIN adds a dummy order; switch to an inner join to get 0',
        'GROUP BY counts the group itself; subtract 1 from every count',
        'Order 13 with a NULL user_id is assigned to cy; filter `o.user_id IS NOT NULL`',
      ],
      answer: 0,
      explain: 'cy\'s group has one row (with NULL order columns), and `count(*)` counts rows. `count(o.id)` counts non-NULL values: 2, 1, 0. An inner join would drop cy entirely.',
    },
  ],
  'db-group-by': [
    {
      q: 'What does this return?',
      code: `${ORDERS_AGG}

SELECT count(*), count(amount), count(DISTINCT amount)
FROM orders;`,
      options: ['5, 4, 3', '5, 5, 4', '5, 4, 4', '4, 4, 3'],
      answer: 0,
      explain: '`count(*)` counts all 5 rows. `count(amount)` skips the NULL: 4. `count(DISTINCT amount)` counts distinct non-NULL values 50, 30, 40: 3.',
    },
    {
      q: 'What happens when you run this in PostgreSQL 16?',
      code: `SELECT user_id
FROM orders
WHERE count(*) > 1
GROUP BY user_id;`,
      options: [
        'ERROR: aggregate functions are not allowed in WHERE; move the condition to HAVING',
        'It returns users with more than one order',
        'It returns every user, because count(*) is evaluated over the whole table',
        'It returns no rows, because count(*) is NULL before grouping',
      ],
      answer: 0,
      explain: 'WHERE runs before rows are grouped, so there is no group to count yet. `GROUP BY user_id HAVING count(*) > 1` is the right query.',
    },
    {
      q: 'What happens in PostgreSQL?',
      code: `${ORDERS_AGG}

SELECT user_id, status
FROM orders
GROUP BY user_id;`,
      options: [
        'ERROR: column "orders.status" must appear in the GROUP BY clause or be used in an aggregate function',
        'It returns one row per user with the first status it finds',
        'It returns one row per user with the most common status',
        'It returns one row per (user_id, status) pair',
      ],
      answer: 0,
      explain: 'Each group has several statuses, so "status" is ambiguous. PostgreSQL rejects it; MySQL 8 does too, because `ONLY_FULL_GROUP_BY` is in the default sql_mode. Old MySQL modes returned an arbitrary value.',
    },
    {
      q: '`users.id` is the primary key. Does this run in PostgreSQL?',
      code: `SELECT u.id, u.name, count(*)
FROM users u
JOIN orders o ON o.user_id = u.id
GROUP BY u.id;`,
      options: [
        'Yes: name is functionally dependent on the primary key, so it is allowed without being grouped',
        'No: name must be listed in GROUP BY',
        'Yes, but only because name is a text column',
        'No: you cannot GROUP BY a column from a joined table',
      ],
      answer: 0,
      explain: 'Grouping by a table\'s primary key fixes every other column of that table, and PostgreSQL (and MySQL 8) recognise this functional dependency. In PostgreSQL it only works for the primary key, not for a merely unique column.',
    },
    {
      q: 'How many groups does this produce?',
      code: `${ORDERS_AGG}

SELECT status, count(*)
FROM orders
GROUP BY status;`,
      options: [
        '3: paid (2), refunded (1), NULL (2)',
        '2: paid and refunded; NULL rows are dropped',
        '4: each NULL status forms its own group',
        '3: paid (2), refunded (1), NULL (0)',
      ],
      answer: 0,
      explain: 'GROUP BY treats all NULLs as one group (the same way DISTINCT does), even though `NULL = NULL` is not true. `count(*)` counts the two rows in it.',
    },
    {
      q: 'What does this return?',
      code: `SELECT sum(amount), count(*)
FROM orders
WHERE false;`,
      options: [
        'One row: (NULL, 0)',
        'One row: (0, 0)',
        'Zero rows',
        'An error: cannot aggregate an empty set',
      ],
      answer: 0,
      explain: 'An aggregate without GROUP BY always returns exactly one row. `sum` of no rows is NULL (use `COALESCE(sum(amount), 0)`); `count` is 0. Add `GROUP BY user_id` and the result becomes zero rows, since there are no groups.',
    },
    {
      q: 'What does this return?',
      code: `${ORDERS_AGG}

SELECT avg(amount), avg(COALESCE(amount, 0))
FROM orders;`,
      options: ['37.5 and 30', '30 and 30', '37.5 and 37.5', '30 and 37.5'],
      answer: 0,
      explain: '`avg` ignores NULLs: (50 + 30 + 30 + 40) / 4 = 37.5. Turning NULL into 0 adds a fifth value: 150 / 5 = 30. Decide which one the business question means.',
    },
    {
      q: 'What are `paid` and `total` for user 2?',
      code: `${ORDERS_AGG}

SELECT user_id,
       count(*) FILTER (WHERE status = 'paid') AS paid,
       count(*) AS total
FROM orders
GROUP BY user_id;`,
      options: ['paid 0, total 2', 'paid 1, total 2', 'paid 0, total 1', 'User 2 is missing from the result'],
      answer: 0,
      explain: 'FILTER restricts only that aggregate\'s input. User 2 has statuses NULL and refunded, so `paid` is 0 while `total` still counts both rows. Unlike a WHERE, it does not remove the group.',
    },
    {
      q: 'Which of these fails in PostgreSQL 16?',
      code: `-- A
SELECT status AS s, count(*) AS n FROM orders GROUP BY s ORDER BY n;
-- B
SELECT status AS s, count(*) AS n FROM orders GROUP BY s HAVING n > 1;
-- C
SELECT status AS s, count(*) AS n FROM orders GROUP BY 1 ORDER BY 2;`,
      options: [
        'B: HAVING cannot see SELECT aliases',
        'A: GROUP BY cannot use a SELECT alias',
        'C: positional references are not allowed',
        'A and B both fail: aliases only work in ORDER BY',
      ],
      answer: 0,
      explain: 'HAVING is evaluated before SELECT, so `n` does not exist yet: write `HAVING count(*) > 1`. ORDER BY runs after SELECT and can use aliases. PostgreSQL also accepts output aliases and positions in GROUP BY as an extension.',
    },
    {
      q: 'Table `t(x int)` holds 1 and 2. What does this return?',
      code: `SELECT sum(x) / count(*) AS a,
       avg(x)              AS b
FROM t;`,
      options: ['a = 1, b = 1.5', 'a = 1.5, b = 1.5', 'a = 1, b = 1', 'a = 2, b = 1.5'],
      answer: 0,
      explain: '`sum(int)` returns bigint and `count(*)` returns bigint, so the division is integer division: 3 / 2 = 1. `avg(int)` returns numeric. Cast one side (`sum(x)::numeric / count(*)`) when computing ratios by hand.',
    },
    {
      q: '`GROUP BY ROLLUP(status)` returns two rows whose status shows as NULL. How do you tell the grand-total row apart?',
      code: `${ORDERS_AGG}

SELECT status, count(*)
FROM orders
GROUP BY ROLLUP(status);
-- paid 2 | refunded 1 | NULL 2 | NULL 5`,
      options: [
        'Select `GROUPING(status)`: it is 1 on the subtotal row and 0 on the real NULL group',
        'The grand total is always the last row',
        'Use `COALESCE(status, \'total\')`',
        'Use `status IS NULL`: only the total row has a NULL status',
      ],
      answer: 0,
      explain: 'Both rows show NULL status: one is the group of NULL statuses (2), the other is the rollup total (5). `GROUPING(col)` returns 1 when the column was rolled up. Row order is not guaranteed without ORDER BY, and COALESCE would label both rows.',
    },
    {
      q: '`orders` has 5 rows. What does this return?',
      code: `SELECT count(*)
FROM orders
HAVING count(*) > 100;`,
      options: [
        'Zero rows',
        'One row with 0',
        'One row with 5',
        'An error: HAVING requires GROUP BY',
      ],
      answer: 0,
      explain: 'Without GROUP BY the whole table is one group. HAVING removes that group because 5 is not more than 100, so nothing is returned. With `> 1` you would get one row with 5.',
    },
    {
      q: 'What does this return?',
      code: `accounts: (id, email)
  (1, 'a@x.io'), (2, 'b@x.io'), (3, 'A@x.io'), (4, 'a@x.io')

SELECT email, count(*)
FROM accounts
GROUP BY email
HAVING count(*) > 1;`,
      options: [
        'One row: (a@x.io, 2)',
        'One row: (a@x.io, 3)',
        'Two rows: (a@x.io, 2) and (A@x.io, 1)',
        'Zero rows',
      ],
      answer: 0,
      explain: 'Text comparison in PostgreSQL is case-sensitive by default, so `A@x.io` is its own group of one. `GROUP BY lower(email)` finds 3. In MySQL, the default utf8mb4 collation is case-insensitive and would group all three.',
    },
    {
      q: 'What does this return?',
      code: `${ORDERS_AGG}

SELECT count(CASE WHEN status = 'paid' THEN 1 ELSE 0 END)
FROM orders;`,
      options: ['5', '2', '3', '0'],
      answer: 0,
      explain: '`count` counts non-NULL values, and 0 is not NULL, so every row counts. Use `sum(CASE ... THEN 1 ELSE 0 END)`, drop the ELSE so non-matches become NULL, or use `count(*) FILTER (WHERE status = \'paid\')`: all give 2.',
    },
    {
      q: 'Why can `ORDER BY` use a SELECT alias but `WHERE` cannot?',
      options: [
        'WHERE is evaluated logically before SELECT computes its expressions; ORDER BY is evaluated after',
        'The parser reads clauses left to right and WHERE comes after SELECT',
        'Aliases are only stored for sorting',
        'WHERE runs on the index and cannot see computed values',
      ],
      answer: 0,
      explain: 'The logical order is FROM, WHERE, GROUP BY, HAVING, SELECT, DISTINCT, ORDER BY, LIMIT. When WHERE runs, the alias does not exist yet. The planner may execute things in a different physical order, but the result must match this logical order.',
    },
  ],
  'db-window-functions': [
    {
      q: 'What are dee\'s values for rn, rk and dr?',
      code: `${SCORES}

SELECT name,
  row_number() OVER (ORDER BY pts DESC, name) AS rn,
  rank()       OVER (ORDER BY pts DESC)       AS rk,
  dense_rank() OVER (ORDER BY pts DESC)       AS dr
FROM scores;`,
      options: ['4, 4, 3', '4, 3, 3', '4, 4, 4', '3, 4, 3'],
      answer: 0,
      explain: 'bob and cy tie at 90. `rank` gives both 2 and skips to 4; `dense_rank` gives both 2 and continues with 3; `row_number` never ties.',
    },
    {
      q: 'What is `s` on bob\'s row?',
      code: `${SCORES}

SELECT name, pts,
       sum(pts) OVER (ORDER BY pts) AS s
FROM scores;`,
      options: ['260', '170', '90', '360'],
      answer: 0,
      explain: 'The default frame with ORDER BY is RANGE ... CURRENT ROW, which includes all peers with the same `pts`. bob and cy (both 90) get 80 + 90 + 90 = 260. Use `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` with a unique order (`ORDER BY pts, name`) for 170 then 260.',
    },
    {
      q: 'What does `lv` contain on ann\'s row (the first row)?',
      code: `${SCORES}

SELECT name,
  last_value(name) OVER (ORDER BY pts DESC, name) AS lv
FROM scores;`,
      options: [
        'ann: the default frame ends at the current row',
        'dee: the last row of the ordered set',
        'NULL: there is no following row yet',
        'cy: the last row with a tie',
      ],
      answer: 0,
      explain: 'The default frame stops at the current row (and its peers; there are none with this unique order), so `last_value` is the current row. Add `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING` to get dee on every row. `first_value` does not have this problem.',
    },
    {
      q: 'What happens?',
      code: `SELECT name
FROM scores
WHERE row_number() OVER (ORDER BY pts DESC) = 1;`,
      options: [
        'ERROR: window functions are not allowed in WHERE',
        'It returns ann',
        'It returns all rows, because row_number is 1 inside WHERE',
        'It returns no rows',
      ],
      answer: 0,
      explain: 'Window functions are computed after WHERE, GROUP BY and HAVING. Compute the number in a subquery or CTE and filter in the outer query.',
    },
    {
      q: 'Top seller per department, keeping ties. How many rows come back?',
      code: `${SALES}

SELECT dept, emp, amt FROM (
  SELECT *, rank() OVER (PARTITION BY dept ORDER BY amt DESC) AS r
  FROM sales
) s
WHERE r = 1;`,
      options: [
        '3: eng b, eng c, ops e',
        '2: one per department',
        '1: the overall top seller',
        '5: rank restarts on every row',
      ],
      answer: 0,
      explain: 'b and c tie at 30 in eng, so both get rank 1. `row_number()` would return exactly one per department, picking b or c arbitrarily unless you add a tiebreaker to the ORDER BY.',
    },
    {
      q: 'For the eng rows, what is `diff` on 2024-01-01 and on 2024-01-03?',
      code: `${SALES}

SELECT day, amt,
       amt - lag(amt) OVER (ORDER BY day) AS diff
FROM sales
WHERE dept = 'eng';`,
      options: ['NULL and 0', '10 and 0', '0 and 0', 'NULL and 20'],
      answer: 0,
      explain: 'The first row has no previous row, so `lag` returns NULL and the subtraction is NULL. On 01-03 the previous amount is 30, so 30 - 30 = 0. Pass a default (`lag(amt, 1, 0)`) to get a number instead of NULL.',
    },
    {
      q: 'What is `pct` for employee e?',
      code: `${SALES}

SELECT emp,
  round(100.0 * amt / sum(amt) OVER (PARTITION BY dept)) AS pct
FROM sales;`,
      options: ['75', '17', '100', '15'],
      answer: 0,
      explain: 'With PARTITION BY and no ORDER BY, the frame is the whole partition: the ops total is 5 + 15 = 20, and 15 / 20 = 75%. Adding ORDER BY would turn it into a running total.',
    },
    {
      q: 'Values for d = 1..4 are 10, 20, 30, 40. What is `ma` on d = 4?',
      code: `SELECT d, v,
  avg(v) OVER (ORDER BY d
               ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS ma
FROM daily;`,
      options: ['30', '25', '40', '35'],
      answer: 0,
      explain: 'The frame is the current row and the two before it: (20 + 30 + 40) / 3 = 30. On d = 1 the frame holds only one row, so `ma` is 10, not NULL.',
    },
    {
      q: 'Does this run, and what is `grand`?',
      code: `${SALES}

SELECT dept, sum(amt) AS s,
       sum(sum(amt)) OVER () AS grand
FROM sales
GROUP BY dept;`,
      options: [
        'It runs; grand is 90 on both rows',
        'Error: aggregates cannot be nested',
        'It runs; grand is 70 on eng and 20 on ops',
        'Error: a window function needs ORDER BY',
      ],
      answer: 0,
      explain: 'Windows are evaluated after GROUP BY, so they can wrap a group aggregate: the inner `sum` is per department (70, 20), and the window `sum` over all groups is 90. This is the usual way to get "share of total" per group.',
    },
    {
      q: 'Logins on Jan 1, 2, 3, 5 and 6. What does this "islands" query return?',
      code: `SELECT min(d), max(d), count(*)
FROM (
  SELECT d,
    d - (row_number() OVER (ORDER BY d))::int AS grp
  FROM logins
) s
GROUP BY grp;`,
      options: [
        'Two rows: Jan 1 to Jan 3 (3) and Jan 5 to Jan 6 (2)',
        'One row: Jan 1 to Jan 6 (5)',
        'Five rows, one per login',
        'Three rows: one per gap',
      ],
      answer: 0,
      explain: 'Within a run of consecutive days, the date and the row number both grow by 1, so their difference is constant. The gap on Jan 4 shifts the difference, starting a new group. This is the classic "longest streak" trick.',
    },
    {
      q: 'Which rows of `dup(id, email)` remain after this delete?',
      code: `dup: (1,'a'), (2,'a'), (3,'b'), (4,'a')

DELETE FROM dup WHERE id IN (
  SELECT id FROM (
    SELECT id, row_number() OVER
      (PARTITION BY email ORDER BY id) AS rn
    FROM dup) s
  WHERE rn > 1);`,
      options: ['(1, a) and (3, b)', '(3, b) only', '(4, a) and (3, b)', '(1, a), (2, a) and (3, b)'],
      answer: 0,
      explain: 'Each email gets numbered by id, and every row after the first (rn > 1) is deleted, keeping the lowest id per email. Add a unique index afterwards so duplicates cannot return.',
    },
    {
      q: 'Salaries are 300, 300, 200, 100. Which query returns the second-highest **distinct** salary, 200?',
      options: [
        'SELECT DISTINCT salary FROM (SELECT salary, dense_rank() OVER (ORDER BY salary DESC) dr FROM emp) s WHERE dr = 2',
        'SELECT salary FROM (SELECT salary, row_number() OVER (ORDER BY salary DESC) rn FROM emp) s WHERE rn = 2',
        'SELECT salary FROM (SELECT salary, rank() OVER (ORDER BY salary DESC) rk FROM emp) s WHERE rk = 2',
        'SELECT salary FROM emp ORDER BY salary DESC LIMIT 1 OFFSET 1',
      ],
      answer: 0,
      explain: '`dense_rank` gives 300 rank 1 and 200 rank 2. `row_number` and `OFFSET 1` return the second 300. `rank` gives 200 rank 3, so `rk = 2` finds nothing.',
    },
    {
      q: 'In what order are the rows returned?',
      code: `${SCORES}

SELECT name, row_number() OVER (ORDER BY name DESC) AS rn
FROM scores
ORDER BY name;`,
      options: [
        'ann (4), bob (3), cy (2), dee (1)',
        'dee (1), cy (2), bob (3), ann (4)',
        'ann (1), bob (2), cy (3), dee (4)',
        'Unspecified: two ORDER BY clauses conflict',
      ],
      answer: 0,
      explain: 'ORDER BY inside OVER only decides how rows are numbered. The output order comes from the query\'s own ORDER BY. Without an outer ORDER BY, the output order is not guaranteed.',
    },
    {
      q: 'How many rows come back, and what is `n` on each?',
      code: `${SCORES}

SELECT name, count(*) OVER () AS n
FROM scores;`,
      options: [
        '4 rows, n = 4 on each',
        '1 row, n = 4',
        '4 rows, n = 1, 2, 3, 4',
        'An error: count(*) needs GROUP BY',
      ],
      answer: 0,
      explain: 'An empty `OVER ()` makes the whole result one window, and the window function does not collapse rows. Without ORDER BY there is no running count, so every row sees the full total.',
    },
    {
      q: 'In PostgreSQL, which query returns exactly one top-selling row per department?',
      code: `${SALES}`,
      options: [
        'SELECT DISTINCT ON (dept) dept, emp, amt FROM sales ORDER BY dept, amt DESC, emp',
        'SELECT DISTINCT dept, emp, max(amt) FROM sales GROUP BY dept',
        'SELECT dept, emp, max(amt) FROM sales GROUP BY dept, emp',
        'SELECT DISTINCT ON (dept) dept, emp, amt FROM sales ORDER BY amt DESC',
      ],
      answer: 0,
      explain: '`DISTINCT ON (dept)` keeps the first row of each dept in ORDER BY order, and the ORDER BY must start with `dept`. The last option is rejected for that reason; the GROUP BY options either fail (emp not grouped) or return every employee. `DISTINCT ON` is PostgreSQL-only; elsewhere use `row_number()`.',
    },
  ],
  'db-subqueries-ctes': [
    {
      q: 'What does this return?',
      code: `${SUBQ}

SELECT name FROM users
WHERE id NOT IN (SELECT user_id FROM orders);`,
      options: [
        'No rows',
        'cy',
        'cy and a row for the NULL order',
        'An error: the subquery contains NULL',
      ],
      answer: 0,
      explain: '`3 NOT IN (1, 1, 2, NULL)` means `3 <> 1 AND 3 <> 2 AND 3 <> NULL`. The last part is NULL, so the whole condition is NULL, never true. One NULL in the subquery empties the result.',
    },
    {
      q: 'Same data. What does this return?',
      code: `${SUBQ}

SELECT name FROM users u
WHERE NOT EXISTS (
  SELECT 1 FROM orders o WHERE o.user_id = u.id);`,
      options: ['cy', 'No rows', 'ann and bob', 'ann, bob and cy'],
      answer: 0,
      explain: 'NOT EXISTS asks "is there any matching row?", which is always true or false, never NULL. The order with a NULL user_id simply matches nobody. PostgreSQL plans it as an anti join.',
    },
    {
      q: 'What does this return?',
      code: `SELECT 1 IN (1, NULL)     AS a,
       2 IN (1, NULL)     AS b,
       2 NOT IN (1, NULL) AS c;`,
      options: [
        'a = true, b = NULL, c = NULL',
        'a = true, b = false, c = true',
        'a = true, b = NULL, c = true',
        'a = NULL, b = NULL, c = NULL',
      ],
      answer: 0,
      explain: '`IN` is a chain of ORs: `2 = 1 OR 2 = NULL` is `false OR NULL`, which is NULL. NOT of NULL is still NULL. Only a definite match (a) gives true.',
    },
    {
      q: 'What happens?',
      code: `${SUBQ}

SELECT name,
  (SELECT amount FROM orders o WHERE o.user_id = u.id)
FROM users u;`,
      options: [
        'ERROR: more than one row returned by a subquery used as an expression',
        'ann gets her first order amount, cy gets NULL',
        'ann appears twice, once per order',
        'ann gets 70, the sum of her orders',
      ],
      answer: 0,
      explain: 'A scalar subquery must produce at most one row, and ann has two orders. The error appears at run time, only when such a row is reached. Aggregate it (`SELECT sum(amount) ...`) or use a join.',
    },
    {
      q: 'What does cy\'s row show?',
      code: `${SUBQ}

SELECT name,
  (SELECT amount FROM orders o WHERE o.user_id = u.id) AS amt
FROM users u
WHERE u.id IN (2, 3);`,
      options: [
        'amt is NULL',
        'amt is 0',
        'cy is left out of the result',
        'An error: the subquery returned no rows',
      ],
      answer: 0,
      explain: 'A scalar subquery that returns zero rows evaluates to NULL; it never removes the outer row. bob gets 30.',
    },
    {
      q: 'Which employees earn more than their department\'s average?',
      code: `emp: (name, dept, salary)
  ('a','x',100), ('b','x',200), ('c','x',300),
  ('d','y',50),  ('e','y',50)

SELECT name FROM emp e
WHERE salary > (SELECT avg(salary) FROM emp e2
                WHERE e2.dept = e.dept);`,
      options: ['c', 'b and c', 'c, d and e', 'c and b, d and e'],
      answer: 0,
      explain: 'The subquery is correlated: it runs (logically) once per outer row with that row\'s dept. Dept x averages 200, so only c is above it. Dept y averages 50, and 50 is not greater than 50.',
    },
    {
      q: 'Salaries are 100, 200, 300, 50, 50. What does this return?',
      code: `SELECT max(salary)
FROM emp
WHERE salary < (SELECT max(salary) FROM emp);`,
      options: ['200', '300', '100', 'NULL'],
      answer: 0,
      explain: 'The inner query finds 300; the outer one takes the max of everything below it: 200. It returns NULL (not zero rows) if all salaries are equal, which is usually what "second highest" questions want.',
    },
    {
      q: 'What does this return?',
      code: `WITH RECURSIVE n(i) AS (
  SELECT 1
  UNION ALL
  SELECT i + 1 FROM n WHERE i < 5
)
SELECT count(*), sum(i) FROM n;`,
      options: ['5 and 15', '4 and 10', '6 and 21', 'It never stops'],
      answer: 0,
      explain: 'The anchor yields 1. Each step reads only the rows the previous step produced and adds i + 1 while i < 5, giving 2, 3, 4, 5. At i = 5 the step adds nothing and recursion stops: 1..5, sum 15.',
    },
    {
      q: 'Walking up the management chain from dev. Which rows come back?',
      code: `org: (1,'ceo',NULL), (2,'vp',1), (3,'dev',2), (5,'cfo',1)

WITH RECURSIVE chain AS (
  SELECT id, name, manager_id, 0 AS depth FROM org WHERE id = 3
  UNION ALL
  SELECT o.id, o.name, o.manager_id, c.depth + 1
  FROM org o JOIN chain c ON o.id = c.manager_id
)
SELECT name, depth FROM chain;`,
      options: [
        'dev 0, vp 1, ceo 2',
        'dev 0, vp 1, ceo 2, cfo 2',
        'dev 0 only',
        'ceo 0, vp 1, dev 2',
      ],
      answer: 0,
      explain: 'Each step joins to the manager of the rows found last time: dev to vp, vp to ceo. The ceo\'s manager_id is NULL, so the next step finds nothing. cfo is a sibling, not an ancestor.',
    },
    {
      q: 'edges form a cycle: 1→2, 2→3, 3→1. What happens with each version?',
      code: `WITH RECURSIVE r(n) AS (
  SELECT 1
  UNION ALL            -- version A
  -- UNION             -- version B
  SELECT e.b FROM edges e JOIN r ON e.a = r.n
)
SELECT count(*) FROM r;`,
      options: [
        'A runs until it is cancelled; B returns 3',
        'A returns 3; B returns 3',
        'Both run forever',
        'PostgreSQL detects the cycle in A and raises an error',
      ],
      answer: 0,
      explain: 'With UNION ALL, every lap around the cycle adds new rows, so it never stops. UNION discards rows already produced, so the step after 3→1 adds nothing. For rows that carry a path or depth, use the PostgreSQL 14+ `CYCLE` clause or track visited ids in an array.',
    },
    {
      q: 'PostgreSQL 16, index on `big(id)`. Which plan do you get?',
      code: `EXPLAIN
WITH c AS (SELECT * FROM big)
SELECT * FROM c WHERE id = 5;`,
      options: [
        'Index Scan using big_id_idx on big (the CTE is inlined)',
        'CTE Scan on c with Filter: (id = 5), over a Seq Scan on big',
        'Seq Scan on big, then Materialize',
        'Index Scan on c',
      ],
      answer: 0,
      explain: 'Since PostgreSQL 12, a non-recursive, side-effect-free CTE referenced once is inlined like a subquery, so `id = 5` is pushed down to the index. Before 12, CTEs were always an optimization fence. `WITH c AS MATERIALIZED (...)` gives the CTE Scan plan.',
    },
    {
      q: 'The CTE is now referenced twice. What does PostgreSQL 16 do by default, and how do you get index scans back?',
      code: `WITH c AS (SELECT * FROM big)
SELECT * FROM c a JOIN c b ON a.id = b.id
WHERE a.id = 5;`,
      options: [
        'Materializes it (Seq Scan on big, two CTE Scans); write `AS NOT MATERIALIZED` to inline it',
        'Inlines it twice; nothing to change',
        'Materializes it and builds a temporary index on it',
        'Raises an error: a CTE can only be referenced once',
      ],
      answer: 0,
      explain: 'A CTE used more than once is computed once into a work table, which has no indexes. `NOT MATERIALIZED` forces inlining, and then each reference becomes an Index Scan on big. Materializing is better when the CTE is expensive and small.',
    },
    {
      q: '`tmp` has 3 rows. How many remain after this statement?',
      code: `WITH d AS (DELETE FROM tmp RETURNING *)
SELECT 1;`,
      options: [
        '0',
        '3: the CTE is never referenced, so it is not executed',
        '3: a SELECT statement cannot delete',
        '2: RETURNING limits it to one row',
      ],
      answer: 0,
      explain: 'Data-modifying statements in WITH always run exactly once and to completion, whether or not the main query reads their output. This is how you write "move rows" queries: `WITH d AS (DELETE ... RETURNING *) INSERT INTO archive SELECT * FROM d`.',
    },
    {
      q: 'Each user\'s largest order. Which users appear in the result?',
      code: `${SUBQ}

SELECT u.name, o.amount
FROM users u
CROSS JOIN LATERAL (
  SELECT amount FROM orders o
  WHERE o.user_id = u.id
  ORDER BY amount DESC LIMIT 1
) o;`,
      options: [
        'ann (50) and bob (30)',
        'ann (50), bob (30) and cy (NULL)',
        'Every user paired with the overall largest order, 50',
        'An error: a subquery in FROM cannot reference u',
      ],
      answer: 0,
      explain: 'LATERAL lets the subquery reference the current `u` row, so it runs per user: a top-N-per-group with an index-friendly LIMIT. CROSS JOIN drops users for whom it returns nothing; `LEFT JOIN LATERAL (...) ON true` keeps cy with NULL.',
    },
    {
      q: 'What does this return?',
      code: `${SUBQ}

SELECT name FROM users u
WHERE EXISTS (SELECT NULL FROM orders o
              WHERE o.user_id = u.id);`,
      options: [
        'ann and bob',
        'No rows, because the subquery selects NULL',
        'ann, bob and cy',
        'ann twice and bob',
      ],
      answer: 0,
      explain: 'EXISTS only checks whether the subquery returns any row; the select list is ignored, so `SELECT 1`, `SELECT *` and `SELECT NULL` behave the same. It is a semi join: each user appears at most once.',
    },
  ],
  'db-join-algorithms': [
    {
      q: 'customers has 100k rows, orders 1M rows with an index on customer_id. Why does the planner pick a nested loop here?',
      code: `EXPLAIN SELECT * FROM customers c
JOIN orders o ON o.customer_id = c.id WHERE c.id < 10;

Nested Loop
  ->  Index Scan using customers_pkey on customers c
        Index Cond: (id < 10)
  ->  Bitmap Heap Scan on orders o
        Recheck Cond: (c.id = customer_id)
        ->  Bitmap Index Scan on orders_customer_id_idx
              Index Cond: (customer_id = c.id)`,
      options: [
        'Only ~9 outer rows, and each one needs just an index lookup into orders',
        'Nested loop is the default; hash join needs a hint',
        'Hash joins cannot be used when one side has an index',
        'The WHERE clause forces a nested loop',
      ],
      answer: 0,
      explain: 'Nested loop cost is roughly outer rows x cost of one inner lookup. With 9 outer rows and an index, that is a few dozen page reads, far less than hashing a whole table. Same query without the WHERE uses a hash join.',
    },
    {
      q: 'In this hash join, which table is loaded into the in-memory hash table?',
      code: `Hash Join  (cost=2791.00..20822.11 rows=1000000)
  Hash Cond: (o.customer_id = c.id)
  ->  Seq Scan on orders o     (rows=1000000)
  ->  Hash  (cost=1541.00..1541.00 rows=100000)
        ->  Seq Scan on customers c  (rows=100000)`,
      options: [
        'customers: the child of the Hash node is the build side; orders is streamed and probes it',
        'orders: the first child is always hashed',
        'Both: each side is hashed and the hashes are compared',
        'Neither: Hash Cond means the join is on a hashed index',
      ],
      answer: 0,
      explain: 'The inner child wrapped in a Hash node is built into the hash table; the outer child is read row by row to probe it. The planner puts the smaller input on the build side so the table fits in memory.',
    },
    {
      q: 'Why is this Hash Join\'s startup cost (2791) so high compared to its child Seq Scan on orders (0)?',
      code: `Hash Join  (cost=2791.00..20822.11 rows=1000000)
  ->  Seq Scan on orders o  (cost=0.00..15406.00 rows=1000000)
  ->  Hash  (cost=1541.00..1541.00 rows=100000)
        ->  Seq Scan on customers c  (cost=0.00..1541.00)`,
      options: [
        'It must read all of customers and build the hash table before it can return its first row',
        'It sorts orders before probing',
        'Startup cost is the time to open the table files',
        'It includes the cost of writing temporary files',
      ],
      answer: 0,
      explain: 'The first cost number is the work before the first row is produced. A hash join is blocking on its build side, so a LIMIT 1 on top still pays to hash all of customers. A nested loop has a low startup cost, which is why it wins for small LIMITs.',
    },
    {
      q: 'The join condition is an inequality, and `enable_nestloop` is off. Which join method does PostgreSQL use?',
      code: `SET enable_nestloop = off;
EXPLAIN SELECT count(*) FROM customers c
JOIN orders o ON o.customer_id < c.id
WHERE c.id < 3;`,
      options: [
        'Nested Loop anyway: hash and merge joins only support equality conditions',
        'Hash Join, because nested loops are disabled',
        'Merge Join, because both sides are indexed',
        'An error: no join method is available',
      ],
      answer: 0,
      explain: 'Hash join needs equal keys to land in the same bucket, and PostgreSQL merge join needs a mergejoinable (equality) operator. `enable_*` settings only add a huge cost penalty, so when nested loop is the only option it is still used.',
    },
    {
      q: 'When does a Merge Join like this win?',
      code: `EXPLAIN SELECT c.id, o.id FROM customers c
JOIN orders o ON o.customer_id = c.id
ORDER BY c.id;

Merge Join
  Merge Cond: (c.id = o.customer_id)
  ->  Index Only Scan using customers_pkey on customers c
  ->  Index Scan using orders_customer_id_idx on orders o`,
      options: [
        'Both inputs already come sorted on the join key (here from indexes), and the output must be sorted anyway',
        'One input is much smaller than the other',
        'The join condition is a range like BETWEEN',
        'There is not enough memory for any other method',
      ],
      answer: 0,
      explain: 'A merge join walks both sorted inputs once, so with sorted index scans it needs no hash table and no sort, and its output is already in `c.id` order for the ORDER BY. If inputs had to be sorted first, a hash join is usually cheaper.',
    },
    {
      q: '`work_mem` is 256kB. What does "Batches: 16" tell you?',
      code: `Hash Join (actual rows=1000000 loops=1)
  Hash Cond: (o.customer_id = c.id)
  ->  Seq Scan on orders o (actual rows=1000000 loops=1)
  ->  Hash (actual rows=100000 loops=1)
        Buckets: 16384  Batches: 16  Memory Usage: 350kB
        ->  Seq Scan on customers c (actual rows=100000 loops=1)`,
      options: [
        'The hash table did not fit in memory, so both inputs were split into 16 parts and spilled to temp files',
        'The join ran on 16 parallel workers',
        'The hash table was rebuilt 16 times, once per bucket',
        'The orders table was read 16 times from disk',
      ],
      answer: 0,
      explain: 'When the build side exceeds `work_mem` x `hash_mem_multiplier` (2.0 by default), PostgreSQL partitions both sides by hash into batches, keeps one in memory, writes the rest to temp files, and joins them batch by batch. With the default 4MB it fits: Batches: 1.',
    },
    {
      q: 'How many rows did the inner Index Scan return in total?',
      code: `Nested Loop (actual rows=1000 loops=1)
  ->  Index Scan using customers_pkey on customers c
        (actual rows=100 loops=1)
  ->  Index Scan using orders_customer_id_idx on orders o
        (actual rows=10 loops=100)`,
      options: ['1,000: rows is a per-loop average, multiply by loops', '10', '100', '1,100'],
      answer: 0,
      explain: 'In EXPLAIN ANALYZE, `rows` and time on a repeated node are averages per execution. The inner side ran once per outer row (100 loops) returning 10 each. Always multiply by loops when hunting for the expensive node.',
    },
    {
      q: 'Every city has exactly one zip. Why is the estimate 11 rows when 1,000 come back, and what fixes it?',
      code: `EXPLAIN ANALYZE SELECT * FROM addr
WHERE city = 'c1' AND zip = 'z1';

Seq Scan on addr (cost=0.00..2041.00 rows=11)
                 (actual rows=1000 loops=1)`,
      options: [
        'The planner assumes the columns are independent and multiplies selectivities (1/100 x 1/100); `CREATE STATISTICS ... (dependencies) ON city, zip` then ANALYZE',
        'Statistics are stale; only VACUUM FULL fixes it',
        'Seq scans always estimate 1% of a percent; add an index',
        'Text columns have no statistics; change them to integers',
      ],
      answer: 0,
      explain: 'Per-column stats say each value matches 1% of rows, and without extended statistics PostgreSQL multiplies them: 0.01% of 100k is about 10. Functional-dependency statistics teach it that zip follows from city; after ANALYZE the estimate becomes about 1,000.',
    },
    {
      q: 'The outer side was estimated at 23 rows but actually returned 2,000 (correlated columns again). What is the risk?',
      code: `Nested Loop  (rows=115)
  ->  Bitmap Heap Scan on ev e  (rows=23)
        Recheck Cond: (a = 1)
        Filter: (b = 1)
  ->  Bitmap Heap Scan on orders o  (rows=10)
        Recheck Cond: (customer_id = e.id)`,
      options: [
        'The nested loop was chosen for 23 lookups but must do 2,000; a hash join may have been far cheaper',
        'None: nested loops cost the same at any row count',
        'The query returns only 23 rows',
        'PostgreSQL will switch to a hash join mid-query',
      ],
      answer: 0,
      explain: 'Nested loop cost scales with outer rows, so an underestimate makes it look cheaper than it is, and the error compounds up a multi-join plan. PostgreSQL does not re-plan while running; fix the estimate (statistics, rewriting the predicate) instead.',
    },
    {
      q: 'What is the Memoize node doing (PostgreSQL 14+)?',
      code: `Nested Loop (actual rows=1990 loops=1)
  ->  Bitmap Heap Scan on orders o (actual rows=1990 loops=1)
  ->  Memoize (actual rows=1 loops=1990)
        Cache Key: o.plan_id
        Hits: 1940  Misses: 50  Evictions: 0
        ->  Index Scan using plans_pkey on plans p
              (actual rows=1 loops=50)`,
      options: [
        'Caching inner results per plan_id, so only 50 of 1,990 lookups hit the index',
        'Storing the whole result set for the next query',
        'Building a hash table on orders',
        'Sorting orders by plan_id before the join',
      ],
      answer: 0,
      explain: 'Memoize sits on the inner side of a nested loop and caches the rows returned for each distinct key. Orders repeat 50 plan ids, so 1,940 probes are cache hits and the index scan runs only 50 times.',
    },
    {
      q: 'PostgreSQL 16 produced this plan. Which query was it?',
      code: `Hash Right Anti Join
  Hash Cond: (o.customer_id = c.id)
  ->  Seq Scan on orders o
  ->  Hash
        ->  Seq Scan on customers c`,
      options: [
        'SELECT * FROM customers c WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)',
        'SELECT * FROM customers WHERE id NOT IN (SELECT customer_id FROM orders)',
        'SELECT * FROM customers c WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)',
        'SELECT * FROM customers c RIGHT JOIN orders o ON o.customer_id = c.id',
      ],
      answer: 0,
      explain: 'NOT EXISTS becomes an anti join. "Right" means the hashed side (customers) is the one being preserved: probing with orders marks matched customers, and unmatched ones are emitted at the end. NOT IN cannot use an anti join because of its NULL rules; it shows as `Filter: (NOT (hashed SubPlan 1))`.',
    },
    {
      q: 'For an EXISTS query PostgreSQL produced this plan. What is the HashAggregate for?',
      code: `SELECT * FROM customers c WHERE EXISTS
  (SELECT 1 FROM orders o WHERE o.customer_id = c.id);

Hash Join
  Hash Cond: (c.id = o.customer_id)
  ->  Seq Scan on customers c
  ->  Hash
        ->  HashAggregate
              Group Key: o.customer_id
              ->  Seq Scan on orders o`,
      options: [
        'It removes duplicate customer_ids, so a plain join returns each customer at most once (a semi join)',
        'It counts orders per customer for the SELECT list',
        'It sorts orders so a merge join can be used',
        'It is left over from a GROUP BY that the planner could not remove',
      ],
      answer: 0,
      explain: 'A semi join must emit each outer row once. The planner can either use a Semi Join node or make the inner side unique and do an ordinary join, which lets it choose either side as the build side. It picks by cost.',
    },
    {
      q: 'You write six tables with INNER JOINs in an order that starts with the largest table. What does PostgreSQL do?',
      options: [
        'Reorders them by cost; written order matters only beyond `join_collapse_limit` (8) or around outer joins that cannot be reordered',
        'Joins them in written order, so put the smallest table first',
        'Always joins the smallest table first',
        'Uses the genetic optimizer, because six tables is too many to plan',
      ],
      answer: 0,
      explain: 'The planner searches join orders for inner joins (exhaustively below `geqo_threshold` = 12 FROM items). Above `join_collapse_limit`, explicit JOINs are kept in written order. Outer joins limit reordering because moving them changes results.',
    },
    {
      q: 'MySQL 8.0.20+, InnoDB, an equi-join where neither join column is indexed. Which algorithm does MySQL use?',
      options: [
        'Hash join',
        'Merge join',
        'Block nested loop',
        'Index nested loop on a temporary index',
      ],
      answer: 0,
      explain: 'MySQL added hash join in 8.0.18, and from 8.0.20 it replaced block nested loop wherever BNL would have been used. MySQL has no merge join. With an index on the join column it usually picks an index nested loop instead.',
    },
    {
      q: 'Roughly, how does work grow for each method joining N outer and M inner rows?',
      options: [
        'Nested loop without index: N x M; with index: N x log M; hash: N + M; merge on presorted input: N + M',
        'All three are N x M; they differ only in memory use',
        'Hash: N x log M; nested loop with index: N + M; merge: N x M',
        'Nested loop: N + M; hash: N x M; merge: N log N',
      ],
      answer: 0,
      explain: 'A nested loop without an index rescans the inner side per outer row. An index makes each probe a B-tree descent. Hash and merge read each input once (merge adds N log N + M log M if it must sort first). This is why missing join indexes on large tables push PostgreSQL to hash joins.',
    },
  ],
}
