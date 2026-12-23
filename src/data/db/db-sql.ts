import type { Level } from '../../types.ts'

// Shared sample data shown in several code questions.
export const levels: Level[] = [
  // ───────────────────────────── 1. Joins ─────────────────────────────
  {
    id: 'db-joins',
    track: 'db',
    module: 'db-sql',
    title: 'Joins without surprises',
    blurb: 'Inner, outer, cross, self, semi and anti joins, NULL keys, and why ON vs WHERE changes a LEFT JOIN',
    lesson: [
      'A join pairs rows whose `ON` condition is **true**. NULL never equals anything, so NULL keys never match.',
      '- `LEFT JOIN` keeps every left row; unmatched ones get NULLs for the right columns. `FULL JOIN` keeps unmatched rows from both sides.',
      '- A filter on the right table in `WHERE` throws away the NULL-extended rows and turns a LEFT JOIN back into an inner join. Put it in `ON` to keep them.',
      '- Joining to a one-to-many table **multiplies** left rows: `SUM` and `COUNT(*)` over the result double-count.',
      '- Semi join (`EXISTS`) returns each left row once; anti join (`NOT EXISTS`, or `LEFT JOIN ... WHERE right.id IS NULL`) returns rows with no match.',
    ],
    quizSize: 5,
  },

  // ───────────────────────── 2. GROUP BY & aggregation ─────────────────────────
  {
    id: 'db-group-by',
    track: 'db',
    module: 'db-sql',
    title: 'GROUP BY & aggregation',
    blurb: 'HAVING vs WHERE, COUNT(*) vs COUNT(col), NULL groups, FILTER, and the logical order a query runs in',
    lesson: [
      'Logical order: `FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT`.',
      '- `WHERE` filters rows before grouping; `HAVING` filters groups and can use aggregates.',
      '- `count(*)` counts rows; `count(col)` skips NULLs; `count(DISTINCT col)` counts distinct non-NULL values. `SUM`/`AVG` ignore NULLs too.',
      '- All NULLs in a GROUP BY column land in **one** group. With no rows, `SUM` returns NULL and `count` returns 0.',
      '- `count(*) FILTER (WHERE ...)` (or `SUM(CASE ...)`) gives several conditional counts in one pass.',
    ],
    quizSize: 5,
  },

  // ───────────────────────── 3. Window functions ─────────────────────────
  {
    id: 'db-window-functions',
    track: 'db',
    module: 'db-sql',
    title: 'Window functions',
    blurb: 'ROW_NUMBER vs RANK vs DENSE_RANK, LAG/LEAD, running totals, frames, and top-N per group',
    lesson: [
      'A window function computes a value per row from a set of related rows **without** collapsing them like GROUP BY.',
      '- `OVER (PARTITION BY ... ORDER BY ...)`: partition splits rows into groups; ORDER BY orders rows inside each one.',
      '- On ties: `ROW_NUMBER` 1,2,3,4; `RANK` 1,2,2,4; `DENSE_RANK` 1,2,2,3.',
      '- With ORDER BY, the default frame is `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`, which includes **peers** (ties). Use `ROWS` for a strict running total; widen the frame for `last_value`.',
      '- Windows run after WHERE/GROUP BY/HAVING, so filter on them in an outer query: `WHERE rn <= 3` for top-N per group.',
    ],
    quizSize: 5,
  },

  // ───────────────────────── 4. CTEs & subqueries ─────────────────────────
  {
    id: 'db-subqueries-ctes',
    track: 'db',
    module: 'db-sql',
    title: 'Subqueries & CTEs',
    blurb: 'Correlated subqueries, EXISTS vs IN vs NOT IN with NULLs, recursive CTEs, and CTE inlining in PG 12+',
    lesson: [
      '`NOT IN (subquery)` returns **no rows** if the subquery yields a single NULL. Use `NOT EXISTS` for "has no matching row".',
      '- A correlated subquery references the outer row; the planner often rewrites `EXISTS` into a semi or anti join.',
      '- A scalar subquery must return at most one row: zero rows gives NULL, two or more is an error.',
      '- `WITH RECURSIVE`: an anchor query, `UNION [ALL]`, and a recursive part that reads the previous step. It stops when a step adds no rows.',
      '- Since PostgreSQL 12, a side-effect-free CTE used once is inlined; one used twice is materialized. Override with `MATERIALIZED` / `NOT MATERIALIZED`.',
    ],
    quizSize: 5,
  },

  // ───────────────────────── 5. Join algorithms & the planner ─────────────────────────
  {
    id: 'db-join-algorithms',
    track: 'db',
    module: 'db-sql',
    title: 'Join algorithms & the planner',
    blurb: 'Nested loop, hash join and merge join: how each works, when each wins, and how row estimates pick one',
    lesson: [
      '**Nested loop**: for each outer row, look up matches in the inner side. Great when the outer side is small and the inner side has an index; works for any join condition.',
      '- **Hash join**: build a hash table on the smaller input, then stream the bigger one and probe it. Equality joins only; best for large unsorted inputs. Spills to disk in batches if it exceeds `work_mem` x `hash_mem_multiplier`.',
      '- **Merge join**: walk two inputs sorted on the join key in step. Wins when both are already sorted (indexes) or the output must be sorted anyway.',
      '- The planner picks by **estimated cost**, which comes from row estimates, which come from `ANALYZE` statistics. Bad estimates (correlated columns, stale stats) are the usual cause of bad join plans.',
      '- PostgreSQL reorders inner joins itself (up to `join_collapse_limit` = 8). MySQL 8 has nested loops and, since 8.0.18, hash joins, but no merge join.',
    ],
    quizSize: 5,
  },
]
