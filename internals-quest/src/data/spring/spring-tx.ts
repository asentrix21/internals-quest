import type { Level } from '../../types.ts'

export const levels: Level[] = [
  {
    id: 'spring-transactional',
    track: 'spring',
    module: 'spring-tx',
    title: '@Transactional in depth',
    blurb: 'What TransactionInterceptor does, how the transaction manager works, why the connection is thread-bound',
    lesson: [
      'A proxy runs `TransactionInterceptor` around the method: begin, call, then commit or roll back.',
      '- The interceptor delegates to a `PlatformTransactionManager` (`DataSourceTransactionManager`, `JpaTransactionManager`, `JtaTransactionManager`).',
      '- The manager binds the connection (and `EntityManager`) to the **current thread** via `TransactionSynchronizationManager`; repositories and `JdbcTemplate` find it there.',
      '- Default rollback: `RuntimeException` and `Error` roll back; **checked exceptions commit**.',
      '- Other threads (`@Async`, `CompletableFuture`, parallel streams) and self-invocation see **no** transaction.',
    ],
    quizSize: 5,
  },
  {
    id: 'spring-tx-propagation',
    track: 'spring',
    module: 'spring-tx',
    title: 'Propagation & rollback rules',
    blurb: 'REQUIRED vs REQUIRES_NEW vs NESTED, checked exceptions, rollbackFor and UnexpectedRollbackException',
    lesson: [
      '`REQUIRED` (default) joins an existing transaction; `REQUIRES_NEW` suspends it and runs an independent one on a **second connection**.',
      '- `NESTED` uses a savepoint on the same connection; `MANDATORY` throws without a transaction; `NEVER` throws with one.',
      '- A joined method that fails marks the **whole** transaction rollback-only. Catching it in the outer method leads to `UnexpectedRollbackException` at commit.',
      '- Checked exceptions commit by default. Use `rollbackFor`, or Spring 6.2 `@EnableTransactionManagement(rollbackOn = ALL_EXCEPTIONS)`.',
      '- Propagation only applies when the call goes through the proxy (a different bean).',
    ],
    quizSize: 5,
  },
  {
    id: 'spring-tx-isolation',
    track: 'spring',
    module: 'spring-tx',
    title: 'Isolation & read-only transactions',
    blurb: 'Dirty, non-repeatable and phantom reads, lost updates, and what readOnly really changes in Hibernate',
    lesson: [
      '`Isolation.DEFAULT` uses the database default: `READ COMMITTED` on PostgreSQL/Oracle, `REPEATABLE READ` on MySQL InnoDB.',
      '- Isolation and readOnly apply **only when a new transaction begins**; a joined `REQUIRED` method inherits the outer settings.',
      '- `READ COMMITTED` allows lost updates; fix with `@Version`, `SELECT ... FOR UPDATE`, an atomic `UPDATE`, or `SERIALIZABLE` + retry.',
      '- `readOnly = true` with Hibernate: flush mode `MANUAL`, read-only entities, no dirty-check snapshots. Changes are **silently not saved**.',
      '- readOnly is a hint to the driver; it does not reliably block writes.',
    ],
    quizSize: 5,
  },
]
