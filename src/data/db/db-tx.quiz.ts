import type { Question } from '../../types.ts'

// Quiz questions for db-tx, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'db-mvcc': [
    {
      q: 'PostgreSQL 16, fresh table. What are `xmin` and `xmax` of the row with id 1 after this runs?',
      code: `CREATE TABLE accounts (id int PRIMARY KEY, balance int);
INSERT INTO accounts VALUES (1, 100);   -- runs as xid 731
UPDATE accounts SET balance = 70
WHERE id = 1;                           -- runs as xid 732
SELECT xmin, xmax, balance FROM accounts WHERE id = 1;`,
      options: [
        'xmin 732, xmax 0, balance 70',
        'xmin 731, xmax 732, balance 70',
        'xmin 731, xmax 0, balance 70',
        'xmin 732, xmax 731, balance 70',
      ],
      answer: 0,
      explain: 'The UPDATE created a new tuple whose creator (`xmin`) is 732 and which nobody has deleted (`xmax` 0). The old tuple with xmin 731 / xmax 732 still exists on the page but is no longer visible.',
    },
    {
      q: 'PostgreSQL 16. Session B runs these statements. What does the final SELECT show for row 2?',
      code: `BEGIN;
SELECT txid_current();          -- 733
DELETE FROM accounts WHERE id = 2;
ROLLBACK;
SELECT xmin, xmax, id FROM accounts WHERE id = 2;`,
      options: [
        'The row is visible with xmax 733',
        'The row is visible with xmax 0, because ROLLBACK reset it',
        'No row: the tuple stays dead until VACUUM restores it',
        'The row is visible with a new xmin of 733',
      ],
      answer: 0,
      explain: 'An abort does not rewrite tuples. It marks xid 733 as aborted in the commit log, and visibility checks treat an aborted `xmax` as if it were not set, so the row stays visible with `xmax` 733.',
    },
    {
      q: 'PostgreSQL 16. Session A started first and B updates in between. What does A\'s second SELECT return?',
      code: `-- A
BEGIN ISOLATION LEVEL REPEATABLE READ;
SELECT balance FROM accounts WHERE id = 1;   -- 70
-- B (autocommit)
UPDATE accounts SET balance = 50 WHERE id = 1;
-- A
SELECT balance FROM accounts WHERE id = 1;`,
      options: [
        '70: A keeps the snapshot from its first statement',
        '50: B committed before A\'s second statement',
        'A waits until B\'s transaction ends, then returns 50',
        'An error: could not serialize access due to concurrent update',
      ],
      answer: 0,
      explain: 'REPEATABLE READ takes one snapshot at the first statement. B\'s new tuple has an xmin that is not visible to that snapshot, so A still sees the old version. Serialization errors only happen when A tries to write the row.',
    },
    {
      q: 'Same as before, but A runs at the PostgreSQL default isolation level. What does A\'s second SELECT return?',
      code: `-- A
BEGIN;
SELECT balance FROM accounts WHERE id = 1;   -- 70
-- B (autocommit)
UPDATE accounts SET balance = 50 WHERE id = 1;
-- A
SELECT balance FROM accounts WHERE id = 1;`,
      options: [
        '50: READ COMMITTED takes a new snapshot for each statement',
        '70: a transaction always sees one snapshot',
        '70 until A commits, then 50',
        'A blocks because B holds a row lock',
      ],
      answer: 0,
      explain: 'The default is READ COMMITTED, which takes a fresh snapshot per statement, so the second SELECT sees B\'s committed version. B\'s autocommit UPDATE has already released its lock, and readers never wait for row locks anyway.',
    },
    {
      q: 'PostgreSQL 16. While a `REPEATABLE READ` transaction that started earlier is still open in another session, you update a row twice and vacuum. What does VACUUM report?',
      code: `UPDATE accounts SET balance = balance + 1 WHERE id = 1;
UPDATE accounts SET balance = balance + 1 WHERE id = 1;
VACUUM (VERBOSE) accounts;`,
      options: [
        'The two old versions are "dead but not yet removable"',
        'The two old versions are removed, since the other session never read them',
        'VACUUM waits until the other transaction commits',
        'VACUUM fails because a snapshot is open',
      ],
      answer: 0,
      explain: 'VACUUM may only remove tuples deleted before the oldest open snapshot (the removable cutoff). The old snapshot could still need those versions, so they stay; VACUUM does not wait or fail.',
    },
    {
      q: 'Where does InnoDB keep the older version of a row that has just been updated?',
      options: [
        'In the undo log; the clustered index row has the new values and a roll pointer to the old ones',
        'As a second copy of the row in the clustered index, like PostgreSQL',
        'In the redo log, which readers replay to reach older versions',
        'Nowhere: InnoDB locks the row so no reader can need the old version',
      ],
      answer: 0,
      explain: 'InnoDB updates in place and writes the previous values to undo. A reader whose read view cannot see the new version follows `DB_ROLL_PTR` back through the undo chain. The redo log is for crash recovery, not for reads.',
    },
    {
      q: 'A job opens a transaction, updates one row, then waits 40 minutes on an external API before committing. What is the main effect on a PostgreSQL database with heavy updates on other tables?',
      options: [
        'Dead tuples pile up in every busy table, because vacuum cannot remove anything newer than that snapshot',
        'Other transactions block on the job\'s snapshot until it commits',
        'Only the tables the job read get bloated',
        'Only the row it updated is affected, and only until it commits',
      ],
      answer: 0,
      explain: 'The job\'s xid is still running, so vacuum cannot remove versions deleted after it started, in **any** table of the database, even ones the job never touched. Nothing blocks, which is why this goes unnoticed.',
    },
    {
      q: 'PostgreSQL 16. Three sessions are idle in transaction. Which ones stop VACUUM from removing rows deleted after they started?',
      code: `-- S1
BEGIN; SELECT count(*) FROM accounts;          -- READ COMMITTED
-- S2
BEGIN ISOLATION LEVEL REPEATABLE READ;
SELECT count(*) FROM accounts;
-- S3
BEGIN; UPDATE jobs SET status = 'y' WHERE id = 5;
-- all three now sit idle`,
      options: [
        'S2 and S3',
        'S1, S2 and S3',
        'Only S2',
        'Only S3',
      ],
      answer: 0,
      explain: 'S2 keeps its snapshot (`backend_xmin` set) and S3 has a running xid (`backend_xid` set); both hold back the cleanup horizon. S1 at READ COMMITTED drops its snapshot when the statement ends, so an idle read-only transaction holds nothing back.',
    },
    {
      q: 'A 100k-row PostgreSQL table is 4.3 MB. You run `UPDATE invoices SET amount = amount + 1;` (no other sessions), then `VACUUM invoices;`. About how big is the table file now?',
      options: [
        '8.7 MB: vacuum marks the old versions free for reuse but does not shrink the file',
        '4.3 MB: vacuum removes the old versions and truncates the file',
        '13 MB: vacuum writes a cleaned copy alongside the old file',
        '4.3 MB: the update was done in place since no index column changed',
      ],
      answer: 0,
      explain: 'Every row got a new version, doubling the heap. Plain VACUUM records the dead space in the free space map so later updates reuse it; only `VACUUM FULL` (with an ACCESS EXCLUSIVE lock) or pg_repack rewrites the file smaller. HOT avoids index entries, not new heap tuples.',
    },
    {
      q: 'What makes a PostgreSQL update a HOT (heap-only tuple) update?',
      options: [
        'No indexed column changes and the new version fits on the same page',
        'The row is in the buffer cache when it is updated',
        'The table has no primary key',
        'The update runs inside a short transaction',
      ],
      answer: 0,
      explain: 'With HOT, the new version is chained from the old one on the same page and no new index entries are written. Changing an indexed column (for example `updated_at` with an index on it) prevents HOT.',
    },
    {
      q: 'A PostgreSQL snapshot is shown as `800:805:802`. Which transaction\'s committed changes are **not** visible to it?',
      options: [
        'xid 802, which was still in progress when the snapshot was taken',
        'xid 799, because it is below xmin',
        'xid 801, because it is between xmin and xmax',
        'xid 804, because it committed after xid 802',
      ],
      answer: 0,
      explain: 'The format is `xmin:xmax:xip_list`. Xids below 800 are finished; 805 and above had not started; between them, only those in the in-progress list (802) are invisible. 801, 803 and 804 had finished and are visible if they committed.',
    },
    {
      q: 'Rails: `Invoice.where(status: "open").update_all(status: "void")` touches 5 million rows in one statement on PostgreSQL. What should you expect?',
      options: [
        '5 million new tuples and 5 million dead ones until vacuum catches up, in one long transaction',
        'An in-place change of 5 million rows with no extra space',
        'Rails runs it in batches of 1,000 automatically',
        'Only the index on status grows; the heap is unchanged',
      ],
      answer: 0,
      explain: 'Each updated row gets a new version, so the table can roughly double, and the single long statement holds back vacuum. Batch big backfills (for example by id range) so each transaction is short.',
    },
    {
      q: 'In InnoDB, a long-running transaction keeps an old read view open. What grows as a result?',
      options: [
        'The undo history ("History list length"), because purge cannot discard undo the read view may need',
        'The redo log, which cannot be checkpointed',
        'The binlog, which waits for the transaction',
        'The clustered index, which keeps a copy of every old row',
      ],
      answer: 0,
      explain: 'Purge can only remove undo records older than the oldest read view. The history list length in `SHOW ENGINE INNODB STATUS` shows the backlog, and readers with old views walk longer undo chains.',
    },
    {
      q: 'Why must PostgreSQL vacuum "freeze" old tuples even if they are never updated?',
      options: [
        'Transaction ids are 32-bit and wrap around; frozen tuples are visible regardless of xid comparison',
        'Frozen tuples are compressed to save space',
        'Freezing moves tuples to the end of the file for faster scans',
        'Replicas can only read frozen tuples',
      ],
      answer: 0,
      explain: 'Xids are compared modulo 2^32, so a very old xmin would eventually look like it is in the future. Freezing marks tuples as visible to everyone, which is why autovacuum must not be turned off.',
    },
    {
      q: 'Which statement about readers and writers under MVCC in PostgreSQL is correct?',
      options: [
        'A plain SELECT never waits for a row lock held by an UPDATE',
        'A SELECT waits for any uncommitted UPDATE on the rows it reads',
        'An UPDATE waits for SELECTs on the same rows to finish',
        'REPEATABLE READ readers take shared row locks',
      ],
      answer: 0,
      explain: 'Readers pick a visible version from the chain, so they never need the writer\'s lock. Writers only conflict with other writers and locking reads (`FOR UPDATE`, `FOR SHARE`).',
    },
  ],
  'db-locks-deadlocks': [
    {
      q: 'PostgreSQL 16. Session A holds the lock below. What happens to B\'s statement?',
      code: `-- A
BEGIN;
SELECT * FROM accounts WHERE id = 1 FOR UPDATE;
-- B
SELECT balance FROM accounts WHERE id = 1;`,
      options: [
        'It returns immediately with the last committed balance',
        'It waits until A commits or rolls back',
        'It fails with "could not obtain lock on row"',
        'It returns no rows while the row is locked',
      ],
      answer: 0,
      explain: 'A plain SELECT reads through MVCC and takes no row lock, so `FOR UPDATE` does not block it. Only other writers and locking reads wait.',
    },
    {
      q: 'PostgreSQL 16, balance of account 1 is 50. A runs first and has not committed. What does B report once A commits?',
      code: `-- A
BEGIN;
UPDATE accounts SET balance = balance - 40
WHERE id = 1 AND balance >= 40;          -- UPDATE 1
-- B (READ COMMITTED, autocommit)
UPDATE accounts SET balance = balance - 40
WHERE id = 1 AND balance >= 40;
-- A
COMMIT;`,
      options: [
        'UPDATE 0: B re-checks the WHERE clause on the new version (10)',
        'UPDATE 1: B already matched the row before it waited, leaving -30',
        'ERROR: could not serialize access due to concurrent update',
        'UPDATE 1: B overwrites A and leaves 10',
      ],
      answer: 0,
      explain: 'At READ COMMITTED, a waiter that finds the row updated re-reads the newest version and re-evaluates the WHERE (EvalPlanQual). 10 >= 40 is false, so nothing changes. That is why the atomic conditional UPDATE is safe.',
    },
    {
      q: 'Same race, but B runs at REPEATABLE READ and its UPDATE is its first statement. What does B get after A commits?',
      code: `-- A
BEGIN;
UPDATE accounts SET balance = balance - 40 WHERE id = 1;
-- B
BEGIN ISOLATION LEVEL REPEATABLE READ;
UPDATE accounts SET balance = balance - 40 WHERE id = 1;
-- A
COMMIT;`,
      options: [
        'ERROR: could not serialize access due to concurrent update',
        'UPDATE 1, applied on top of A\'s change',
        'UPDATE 0, because the row no longer matches',
        'ERROR: deadlock detected',
      ],
      answer: 0,
      explain: 'B\'s snapshot was taken before A committed, so A\'s new version is invisible to B. Under REPEATABLE READ PostgreSQL refuses to update a row changed by a concurrent committed transaction. If A had rolled back, B\'s UPDATE would proceed.',
    },
    {
      q: 'PostgreSQL 16. B is stuck behind A\'s uncommitted UPDATE of the same row. Which lock does `pg_locks` show B waiting for (granted = false)?',
      options: [
        'A ShareLock on A\'s transactionid',
        'An ExclusiveLock on the accounts table',
        'A RowExclusiveLock on accounts_pkey',
        'A ShareLock on the page that holds the row',
      ],
      answer: 0,
      explain: 'Row locks are recorded in the tuple, not in the lock table, so a waiter waits for the holder\'s transaction to end by requesting ShareLock on its transactionid. B also holds a tuple lock that marks its place in line.',
    },
    {
      q: 'Two workers run this at the same moment on PostgreSQL 16, with jobs 1–5 ready. Worker 1 gets jobs 1 and 2 and has not committed. What does worker 2 get?',
      code: `SELECT id FROM jobs
WHERE status = 'ready'
ORDER BY id
LIMIT 2
FOR UPDATE SKIP LOCKED;`,
      options: [
        'Jobs 3 and 4, immediately',
        'Jobs 1 and 2, after worker 1 commits',
        'No rows, because the first two matches are locked',
        'An error: could not obtain lock on row',
      ],
      answer: 0,
      explain: '`SKIP LOCKED` treats rows locked by others as if they were not there, so the scan moves on to 3 and 4 without waiting. This is the standard database job-queue pattern.',
    },
    {
      q: 'PostgreSQL 16. A holds `FOR UPDATE` on account 1. What does B\'s statement do?',
      code: `SELECT id FROM accounts WHERE id = 1 FOR UPDATE NOWAIT;`,
      options: [
        'Fails at once with "could not obtain lock on row in relation accounts"',
        'Returns the row without locking it',
        'Waits for lock_timeout, then fails',
        'Returns no rows',
      ],
      answer: 0,
      explain: '`NOWAIT` raises an error instead of waiting. `SKIP LOCKED` would return no rows; `lock_timeout` applies only to normal waits.',
    },
    {
      q: 'PostgreSQL 16, default settings. Both sessions follow this timeline. What happens?',
      code: `-- t=0.0 A: BEGIN; UPDATE accounts SET balance = balance - 10 WHERE id = 1;
-- t=0.3 B: BEGIN; UPDATE accounts SET balance = balance - 10 WHERE id = 2;
-- t=1.0 A: UPDATE accounts SET balance = balance + 10 WHERE id = 2;  -- waits
-- t=1.3 B: UPDATE accounts SET balance = balance + 10 WHERE id = 1;  -- waits`,
      options: [
        'About 1 s after A starts waiting, A gets "deadlock detected" and B\'s update proceeds',
        'Both wait forever, because lock_timeout is 0',
        'B gets "deadlock detected" at once, because it closed the cycle',
        'PostgreSQL rolls back whichever transaction changed fewer rows',
      ],
      answer: 0,
      explain: 'A backend checks for deadlocks only after waiting `deadlock_timeout` (1 s). A started waiting first, so its check runs first, finds the cycle and aborts A. Picking the smaller transaction is InnoDB\'s rule, not PostgreSQL\'s.',
    },
    {
      q: 'Which change prevents the deadlock between two concurrent transfers (one from 3 to 7, one from 7 to 3)?',
      code: `BEGIN;
UPDATE accounts SET balance = balance - :amt WHERE id = :from;
UPDATE accounts SET balance = balance + :amt WHERE id = :to;
COMMIT;`,
      options: [
        'First run SELECT ... WHERE id IN (:from, :to) ORDER BY id FOR UPDATE, so both lock the lower id first',
        'Switch both transactions to SERIALIZABLE',
        'Add NOWAIT to both UPDATE statements',
        'Increase deadlock_timeout to 10 s',
      ],
      answer: 0,
      explain: 'Deadlocks need a cycle; if every transaction acquires locks in the same order, the second one simply waits. SERIALIZABLE still takes row locks for writes, and a longer deadlock_timeout only delays detection.',
    },
    {
      q: 'PostgreSQL 16. `orders.account_id` references `accounts(id)`. Session A has not committed. Does B\'s INSERT wait?',
      code: `-- A
BEGIN;
UPDATE accounts SET balance = balance + 1 WHERE id = 1;
-- B
INSERT INTO orders (account_id, total) VALUES (1, 5);`,
      options: [
        'No: the UPDATE takes FOR NO KEY UPDATE, which does not conflict with the FK check\'s FOR KEY SHARE',
        'Yes: the FK check must wait for A because the parent row is locked',
        'Yes: the INSERT waits for a table lock on accounts',
        'No: foreign keys are checked only at commit',
      ],
      answer: 0,
      explain: 'An UPDATE that changes no key column takes `FOR NO KEY UPDATE`; the FK check takes `FOR KEY SHARE` on the parent row, and those two do not conflict. If A had used `SELECT ... FOR UPDATE`, the INSERT would wait.',
    },
    {
      q: 'A report holds a long SELECT on `accounts`. A migration runs `ALTER TABLE accounts ADD COLUMN note text`. What happens to new simple SELECTs on `accounts` from the app?',
      options: [
        'They queue behind the waiting ALTER, which waits for the report: the app stalls',
        'They run normally, since the ALTER has not got its lock yet',
        'They run, and the ALTER is cancelled automatically',
        'They fail immediately with a lock error',
      ],
      answer: 0,
      explain: 'ALTER TABLE needs ACCESS EXCLUSIVE. New lock requests that conflict with a queued request wait behind it, so ordinary reads pile up. Set `lock_timeout` in migrations so the ALTER gives up and retries.',
    },
    {
      q: 'Which node appears in the PostgreSQL plan for `SELECT * FROM accounts WHERE id = 1 FOR UPDATE`?',
      code: `                    QUERY PLAN
--------------------------------------------------
 ???
   ->  Index Scan using accounts_pkey on accounts
         Index Cond: (id = 1)`,
      options: ['LockRows', 'ModifyTable', 'Lock', 'Materialize'],
      answer: 0,
      explain: '`LockRows` locks each row its child returns (waiting, skipping or failing as asked). `ModifyTable` is the node for INSERT, UPDATE and DELETE.',
    },
    {
      q: 'MySQL 8 InnoDB, default REPEATABLE READ, `id` is the primary key and no row has id 50. Both sessions run this. What happens?',
      code: `-- A and B, interleaved
BEGIN;
SELECT * FROM orders WHERE id = 50 FOR UPDATE;   -- both succeed
INSERT INTO orders (id, total) VALUES (50, 10);  -- A, then B`,
      options: [
        'Deadlock: both hold the gap lock, and each insert waits for the other\'s gap lock',
        'A inserts, B waits, then B gets a duplicate key error',
        'The second SELECT FOR UPDATE blocks, so there is no conflict',
        'Both inserts succeed with id 50',
      ],
      answer: 0,
      explain: 'Searching for a missing key takes a gap lock, and gap locks do not conflict with each other, so both SELECTs succeed. An INSERT needs an insert-intention lock that conflicts with the other session\'s gap lock, so each waits for the other and InnoDB reports a deadlock.',
    },
    {
      q: 'How does InnoDB\'s deadlock handling differ from PostgreSQL\'s by default?',
      options: [
        'InnoDB detects the cycle immediately and rolls back the smaller transaction; PostgreSQL checks after deadlock_timeout',
        'InnoDB never detects deadlocks and relies on innodb_lock_wait_timeout',
        'PostgreSQL detects immediately; InnoDB checks every second',
        'Both abort the transaction that started most recently',
      ],
      answer: 0,
      explain: 'With `innodb_deadlock_detect` on (the default), InnoDB checks when a wait begins and picks a victim by size (rows changed). PostgreSQL waits `deadlock_timeout` (1 s) first, then the waiting backend checks and aborts itself.',
    },
    {
      q: 'Rails on PostgreSQL. What SQL does this run, and when is the lock released?',
      code: `account = Account.find(1)
account.with_lock do
  account.balance -= 30
  account.save!
end`,
      options: [
        'BEGIN, SELECT ... FOR UPDATE (a reload), UPDATE, COMMIT; the lock is released at COMMIT',
        'SELECT ... FOR UPDATE without a transaction; the lock is released after the SELECT',
        'An UPDATE with WHERE lock_version = ?; no row lock at all',
        'LOCK TABLE accounts; released when the block ends',
      ],
      answer: 0,
      explain: '`with_lock` opens a transaction and calls `lock!`, which reloads the row with `FOR UPDATE`. Row locks always last until the transaction ends, so the block should do only quick work.',
    },
    {
      q: 'Why can PostgreSQL lock millions of rows with `FOR UPDATE` without escalating to a table lock?',
      options: [
        'Row locks are stored in the tuples themselves (xmax), not in the shared-memory lock table',
        'It escalates silently after 5,000 rows',
        'It locks pages instead of rows',
        'FOR UPDATE locks are held only until the statement ends',
      ],
      answer: 0,
      explain: 'Marking each tuple\'s `xmax` costs disk writes but no lock-table memory, so there is nothing to escalate. Only waiters and heavyweight locks use the shared lock table.',
    },
  ],
  'db-optimistic-locking': [
    {
      q: 'Row 1 has version 3. Two requests both read it and then run their writes. A commits first. What is the final row?',
      code: `-- A
UPDATE accounts SET balance = 70, version = version + 1
WHERE id = 1 AND version = 3;
-- B
UPDATE accounts SET balance = 80, version = version + 1
WHERE id = 1 AND version = 3;`,
      options: [
        'balance 70, version 4; B reports 0 rows',
        'balance 80, version 5; both report 1 row',
        'balance 80, version 4; A\'s write is lost',
        'balance 70, version 4; B gets a deadlock error',
      ],
      answer: 0,
      explain: 'After A commits, the row has version 4, so B\'s `WHERE version = 3` matches nothing. The application sees 0 affected rows and knows it lost the race.',
    },
    {
      q: 'PostgreSQL 16, READ COMMITTED. A ran its compare-and-set UPDATE and has **not** committed yet. What does B\'s identical CAS UPDATE do?',
      code: `-- A (open transaction, UPDATE 1 already)
UPDATE accounts SET balance = 70, version = version + 1 WHERE id = 1 AND version = 3;
-- B
UPDATE accounts SET balance = 80, version = version + 1 WHERE id = 1 AND version = 3;`,
      options: [
        'Waits for A; after A commits it re-checks version and returns UPDATE 0',
        'Returns UPDATE 0 immediately, since optimistic locking never waits',
        'Returns UPDATE 1 immediately, because A has not committed',
        'Fails with "could not obtain lock on row"',
      ],
      answer: 0,
      explain: 'Every UPDATE takes a row lock, so B waits on A\'s transaction. When A commits, B re-evaluates its WHERE against version 4 and matches nothing. If A rolled back instead, B would succeed.',
    },
    {
      q: 'What SQL does Hibernate send when it flushes a change to an entity with `@Version long version` currently loaded as 3?',
      code: `@Entity
class Invoice {
    @Id Long id;
    String status;
    @Version long version;
}
// in a transaction: invoice.setStatus("paid");`,
      options: [
        'update invoice set status=?, version=? where id=? and version=?  (with 4 and 3)',
        'select ... for update, then update invoice set status=? where id=?',
        'update invoice set status=? where id=?  then a separate version bump',
        'update invoice set status=?, version=version+1 where id=?',
      ],
      answer: 0,
      explain: 'Hibernate computes the next version itself and adds the old version to the WHERE. It then checks the update count; 0 means a concurrent change and leads to an optimistic locking exception.',
    },
    {
      q: 'In a Spring Boot app, when does the optimistic lock failure for this method usually surface?',
      code: `@Transactional
public void rename(long id, String name) {
    Customer c = customers.findById(id).orElseThrow();
    c.setName(name);
    log.info("renamed");
}`,
      options: [
        'At commit, when Hibernate flushes the UPDATE, as ObjectOptimisticLockingFailureException',
        'At setName, because Hibernate checks the version on each setter',
        'At findById, if the row has changed since the last request',
        'Never: Spring retries optimistic failures automatically',
      ],
      answer: 0,
      explain: 'The UPDATE is not sent until flush, which normally happens at commit. Hibernate throws when the update count is 0, and Spring translates it. There is no built-in retry.',
    },
    {
      q: 'What is wrong with this retry?',
      code: `@Transactional
public void markPaid(long id) {
    for (int i = 0; i < 3; i++) {
        try {
            Invoice inv = invoices.findById(id).orElseThrow();
            inv.setStatus("paid");
            invoices.flush();
            return;
        } catch (ObjectOptimisticLockingFailureException e) { }
    }
}`,
      options: [
        'It retries inside the same transaction and persistence context, so it reuses the stale entity',
        'Nothing; three attempts is the usual pattern',
        'findById always hits the database, so the retry is too slow',
        'flush() cannot throw an optimistic locking exception',
      ],
      answer: 0,
      explain: 'findById returns the cached, stale entity from the same persistence context, and the failed transaction is typically marked rollback-only. Put the retry loop outside, so each attempt is a fresh transaction that re-reads the row.',
    },
    {
      q: 'Rails: `Invoice` has a `lock_version` column. Which call updates the row **without** checking or bumping `lock_version`?',
      options: [
        '`Invoice.where(id: 1).update_all(status: "void")`',
        '`invoice.update!(status: "void")`',
        '`invoice.save!` after changing status',
        '`invoice.update(status: "void")`',
      ],
      answer: 0,
      explain: '`update_all` (like `update_columns`) writes SQL directly and skips optimistic locking. The other calls go through `save`, which adds `AND lock_version = ?` and increments it.',
    },
    {
      q: 'Which JPQL bulk update bumps `@Version` on the matched rows?',
      code: `-- 1
update Invoice i set i.status = 'void' where i.dueDate < :d
-- 2
update versioned Invoice i set i.status = 'void' where i.dueDate < :d`,
      options: [
        'Only 2: Hibernate increments the version only with the versioned keyword',
        'Both: Hibernate always increments @Version',
        'Only 1: versioned means "check the version", not bump it',
        'Neither: bulk updates cannot touch the version column',
      ],
      answer: 0,
      explain: 'Plain bulk updates bypass entity versioning, so open forms holding the old version would not notice the change. `update versioned` makes Hibernate add the version increment.',
    },
    {
      q: 'Users edit an invoice in a web form for several minutes before saving. Which approach protects against overwriting someone else\'s edit?',
      options: [
        'Send the version to the form and back, and update WHERE version = the one the user saw',
        'SELECT ... FOR UPDATE when the form opens and commit when it is saved',
        'Reload the entity on submit and save it with its current version',
        'Use SERIALIZABLE for the save transaction',
      ],
      answer: 0,
      explain: 'Only the version the user saw proves nobody wrote in between. Reloading on submit compares against a fresh version and detects nothing; holding a row lock for minutes is the long-transaction problem.',
    },
    {
      q: 'A flash sale updates one `stock` row thousands of times a second. Which is the best way to decrement it?',
      code: `UPDATE products SET stock = stock - 1
WHERE id = :id AND stock > 0;
-- check rows affected: 0 means sold out`,
      options: [
        'This atomic UPDATE: no read-modify-write and no retries',
        'Optimistic locking with a version column and retries',
        'SELECT stock, then UPDATE with the new value, at READ COMMITTED',
        'SERIALIZABLE transactions that read and then write',
      ],
      answer: 0,
      explain: 'On a hot row, optimistic locking turns into retry storms and SERIALIZABLE into many aborts. The atomic UPDATE still serializes on the row lock, but each attempt succeeds or cleanly reports sold out.',
    },
    {
      q: 'Which is a real weakness of using `updated_at` as the version for optimistic locking?',
      options: [
        'Two writes in the same clock tick, or clocks that disagree, can share a value and slip through',
        'Timestamps cannot be used in a WHERE clause',
        'PostgreSQL cannot index timestamp columns',
        'It forces every read to take a lock',
      ],
      answer: 0,
      explain: 'The check only works if every write produces a new, distinct value. An integer counter guarantees that; timestamps depend on resolution and clock agreement between app servers.',
    },
    {
      q: 'An order has line items. Adding a line item must conflict with someone else editing the order. What is needed with JPA?',
      options: [
        'Force a version bump on the order, e.g. LockModeType.OPTIMISTIC_FORCE_INCREMENT',
        'Nothing: inserting a child row bumps the parent\'s @Version',
        'A @Version column on the line item only',
        'Cascade = ALL on the association',
      ],
      answer: 0,
      explain: 'A new child row does not change the parent row, so the parent\'s version stays the same. Forcing an increment makes the parent\'s UPDATE part of the transaction and turns concurrent edits into a conflict.',
    },
    {
      q: 'Same CAS race, but B runs at REPEATABLE READ on PostgreSQL 16 and starts after A\'s UPDATE. A then commits. What does B see?',
      code: `-- A: BEGIN; UPDATE accounts SET balance=70, version=4 WHERE id=1 AND version=3;
-- B
BEGIN ISOLATION LEVEL REPEATABLE READ;
UPDATE accounts SET balance=80, version=4 WHERE id=1 AND version=3;
-- A: COMMIT;`,
      options: [
        'ERROR: could not serialize access due to concurrent update',
        'UPDATE 0, exactly like READ COMMITTED',
        'UPDATE 1, overwriting A',
        'B returns immediately with UPDATE 1 because its snapshot still shows version 3',
      ],
      answer: 0,
      explain: 'B waits for A\'s row lock; when A commits a change B\'s snapshot cannot see, REPEATABLE READ raises a serialization failure instead of re-checking. Either way the app must retry the whole transaction.',
    },
    {
      q: 'Which situation favours pessimistic locking over optimistic?',
      options: [
        'Many short transactions contend on a few rows, so retries would waste more work than waiting',
        'Users hold an edit screen open for minutes',
        'Conflicts are rare and transactions read many rows',
        'The client is a mobile app that syncs later',
      ],
      answer: 0,
      explain: 'With high contention, optimistic attempts mostly fail and redo work; making others wait briefly on a row lock is cheaper. Long think time and rare conflicts favour optimistic.',
    },
    {
      q: 'Rails on PostgreSQL. Two processes run this at the same time on the same order with `lock_version` 7. What happens?',
      code: `order = Order.find(1)          # both read lock_version 7
order.status = "shipped"
order.save!`,
      options: [
        'One save succeeds (lock_version 8); the other raises ActiveRecord::StaleObjectError',
        'Both succeed; the second overwrites the first',
        'The second blocks forever on the first\'s lock',
        'Both raise StaleObjectError',
      ],
      answer: 0,
      explain: 'Rails sends `UPDATE ... WHERE id = 1 AND lock_version = 7` and bumps it to 8. The loser\'s UPDATE matches 0 rows (after a short wait if the winner had not committed yet), and Rails raises StaleObjectError.',
    },
    {
      q: 'How should a correct retry of an optimistic lock failure be structured?',
      options: [
        'New transaction, re-read the row, reapply the change, write; stop after a few attempts',
        'Repeat only the failed UPDATE with the same values',
        'Catch the exception and increment the version in memory, then save again',
        'Switch the retry to READ UNCOMMITTED so it sees the latest data',
      ],
      answer: 0,
      explain: 'The point of the failure is that your data is stale, so the decision must be made again from a fresh read. Bumping the version in memory just overwrites the other writer, which is the lost update you were preventing.',
    },
  ],
}
