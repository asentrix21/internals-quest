## The idea

A schema is a set of promises about your data. **Normalization** keeps each fact in exactly one place, so an update can't leave two copies disagreeing. **Constraints** make the database refuse rows that break the promises, whatever code path wrote them.

The normal forms, in practice:

- **1NF**: one value per column. No `tags = 'a,b,c'`, no `phone1, phone2, phone3`. A list becomes a child table (or, deliberately, an array or `jsonb` column you never need to join on).
- **2NF**: with a composite key, every non-key column depends on the *whole* key. In `order_items(order_id, product_id, quantity, product_name)`, `product_name` depends only on `product_id`, so it belongs in `products`.
- **3NF**: no non-key column depends on another non-key column. `orders(customer_id, customer_email)` stores the email once per order; change it and old orders are stale.
- **BCNF**: every determinant is a candidate key; it differs from 3NF only in rare overlapping-key cases.

**Denormalize on purpose**, for a measured read path: a `comments_count` on `posts`, a copied `unit_price_cents` on an order line (that one is not even denormalization: the price *at the time of sale* is a separate fact), or a reporting table built from the normalized source. Every copy needs an owner that keeps it correct.

**Keys.** A natural key (email, ISBN, country code) is meaningful and can change; a surrogate key (`bigint` identity, UUID) never does. The usual design: surrogate primary key, plus a `UNIQUE` constraint on the natural key.

## How it works inside

Every constraint is checked by the database on every write, inside the writing transaction:

```text
INSERT INTO accounts(email, ...) VALUES ('a@x.com', ...)
  ├─ NOT NULL / CHECK   evaluated on the new row, before it is stored
  ├─ UNIQUE / PK        insert into the unique B-tree; if a live entry with the
  │                     same key exists, wait for its writer, then error 23505
  ├─ FOREIGN KEY        an internal trigger looks up the parent row
  │                     (SELECT ... FOR KEY SHARE) so it can't be deleted mid-insert
  └─ commit             (DEFERRABLE INITIALLY DEFERRED constraints are checked here)
```

The unique index is why constraints beat application checks. Two requests running `exists?` then `INSERT` both see "no row" and both insert. With a unique index, the second insert blocks on the first one's index entry and fails once it commits. Only the database sees both transactions.

Surprises in PostgreSQL 16:

- A **foreign key does not create an index** on the child column. Deleting a parent then scans the child table to check for references. MySQL InnoDB creates the index for you.
- `UNIQUE` allows **many NULLs** (NULL is not equal to NULL). Use `UNIQUE NULLS NOT DISTINCT` (PG 15+) if you want at most one.
- A **partial unique index** expresses rules like "one live account per email": `ON accounts (lower(email)) WHERE deleted_at IS NULL`.

**UUID vs bigint.** A random UUIDv4 primary key is 16 bytes against 8, and every insert lands on a random leaf page of the B-tree, so the index splits pages all over and the working set is the whole index. On one million rows in PG 16, the UUIDv4 primary key index was 39 MB against 21 MB for `bigint`. In InnoDB it hurts more: the table *is* the primary key B-tree and every secondary index stores the primary key. Time-ordered UUIDs (v7) keep inserts at the right edge; PG 16 has `gen_random_uuid()` (v4) built in but no v7 generator. Pick UUIDs when ids are generated outside the database or exposed publicly; `bigint` otherwise.

## Code you will write

```sql
CREATE TABLE products (
  id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  sku   text NOT NULL UNIQUE                  -- natural key, kept unique
);

CREATE TABLE customers (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email       text NOT NULL,
  deleted_at  timestamptz
);
CREATE UNIQUE INDEX customers_email_live
  ON customers (lower(email)) WHERE deleted_at IS NULL;

CREATE TABLE orders (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id  bigint NOT NULL REFERENCES customers(id),
  status       text NOT NULL DEFAULT 'pending'
               CHECK (status IN ('pending', 'paid', 'shipped', 'cancelled')),
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON orders (customer_id);          -- the FK index PG won't make

CREATE TABLE order_items (
  order_id          bigint NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id        bigint NOT NULL REFERENCES products(id),
  quantity          int    NOT NULL CHECK (quantity > 0),
  unit_price_cents  bigint NOT NULL CHECK (unit_price_cents >= 0),
  PRIMARY KEY (order_id, product_id)
);
```

Store money as integer cents (or `numeric`), never `float`. Write races as upserts so the unique index does the arbitration: `INSERT ... ON CONFLICT DO NOTHING` (or `ON CONFLICT (sku) DO UPDATE ...` when the target is a plain unique column).

## Coming from Rails

| Rails | In the database |
|---|---|
| `validates :email, uniqueness: true` | A `SELECT` before the insert; racy. Add `add_index ..., unique: true` |
| `validates :name, presence: true` | Nothing; add `null: false` |
| `belongs_to :customer` (required by default) | Nothing; add `add_foreign_key` / `t.references foreign_key: true` |
| `add_check_constraint` (Rails 6.1+) | A real `CHECK` |
| `counter_cache: true` | Denormalized column updated with `UPDATE posts SET comments_count = comments_count + 1` |
| `id: :uuid` | UUID primary key |

Where it breaks: validations skip `update_column`, `insert_all`, raw SQL and other services writing the same table. Keep validations for friendly error messages and constraints for truth; map `ActiveRecord::RecordNotUnique` (Spring: `DataIntegrityViolationException`) to the same user-facing error.

## Gotchas

- **Polymorphic associations** (`commentable_type`, `commentable_id`) cannot have a foreign key. Consider one nullable FK column per parent with a `CHECK (num_nonnulls(post_id, photo_id) = 1)`.
- **Soft delete** breaks plain unique constraints; use a partial unique index.
- **`ON DELETE CASCADE`** on a big hierarchy can delete millions of rows in one statement. Be deliberate.

## Interview questions

- **What problem does normalization solve?** Update, insert and delete anomalies: with one fact stored once, you can't update one copy and miss another.
- **When would you denormalize?** When a hot read path needs it and you can measure the win: counters, precomputed totals, read models. Accept the cost of keeping copies in sync.
- **Why is a uniqueness validation not enough?** Two concurrent requests both pass the check and both insert. Only a unique index serializes them.
- **Natural or surrogate primary key?** Usually a surrogate (`bigint` identity) as the PK, with a unique constraint on the natural key, because natural keys change and are often wide.
- **UUIDv4 primary key: what's the cost?** Twice the key size and random inserts across the whole B-tree, so a bigger index, more page splits and worse cache hit rates; worse in InnoDB's clustered index. UUIDv7 avoids most of it.

## Try it

Create `customers` with a plain `email text` column and no index. In two psql sessions, run `BEGIN; SELECT count(*) FROM customers WHERE email = 'a@x.com';` in both, then `INSERT` the same email in both and `COMMIT`. You now have a duplicate. Delete it, add `CREATE UNIQUE INDEX ON customers (email)`, repeat, and watch the second `INSERT` wait until the first session commits, then fail with `duplicate key value violates unique constraint`.
