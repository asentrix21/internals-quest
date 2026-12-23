## The idea

An in-memory H2 database is fast but it is not PostgreSQL or MySQL. Native queries, `jsonb`, partial indexes, sequences, locking behaviour and your Liquibase/Flyway migrations can all pass on H2 and fail in production. **Testcontainers** is a Java library that starts real dependencies (databases, Kafka, Redis, RabbitMQ, LocalStack) in Docker for the duration of a test run, on random ports, and throws them away afterwards.

In a Spring Boot 3 project you combine three pieces:

- the Testcontainers module for your service (`PostgreSQLContainer`),
- its JUnit 5 extension (`@Testcontainers` + `@Container`) or a Spring-managed `@Bean`,
- Boot's `spring-boot-testcontainers` support, which wires the container's URL and credentials into Spring with `@ServiceConnection` (Boot 3.1+) or `@DynamicPropertySource` (Spring 5.2.5+, works anywhere).

## How it works inside

```text
JVM test run
  first container use -> DockerClientFactory finds a Docker daemon
                      -> starts the Ryuk sidecar (reaper), keeps a socket open
  container.start()   -> pull image if missing, docker create + start
                      -> publish port 5432 on a random host port (e.g. 55031)
                      -> block until the wait strategy passes (Postgres: the
                         "ready to accept connections" log line)
  Spring context      -> @ServiceConnection: Boot registers a JdbcConnectionDetails
                         bean from the container (url, user, password)
                      -> DataSource auto-config uses it instead of spring.datasource.*
  JVM exits           -> socket closes, Ryuk removes every labelled container
```

**Lifecycle with the JUnit extension.** `@Testcontainers` finds `@Container` fields. A **static** field is started once before the class's first test and stopped after its last. An **instance** field is started and stopped around every test method, which is rarely what you want.

**Lifecycle vs context caching.** This is the trap. Spring caches the ApplicationContext across test classes, but a static `@Container` is stopped when *its* class finishes. If two classes share one cached context, the second class gets a context whose `DataSource` points at a stopped container, or a restarted one on a new port. Two safe patterns:

1. **Singleton container**: declare it `static final` in a base class, start it in a static initializer, and do not use `@Container`. It lives for the whole JVM and Ryuk cleans it up.
2. **Container as a bean**: declare it as a `@Bean @ServiceConnection` method in a `@TestConfiguration`. Spring starts it with the context and stops it when the context closes, so container and context always share one lifecycle.

**`@ServiceConnection` vs `@DynamicPropertySource`.** `@DynamicPropertySource` adds lazy property suppliers (`spring.datasource.url` -> `pg::getJdbcUrl`) to the Environment. `@ServiceConnection` skips properties and registers a typed `ConnectionDetails` bean that auto-configuration prefers. Both count as "a test database", so since Boot 3.4 `@DataJpaTest` keeps the container instead of replacing it with H2. On Boot 3.3 and earlier, add `@AutoConfigureTestDatabase(replace = Replace.NONE)`.

A container does **not** isolate tests from each other. It is one database shared by every test that uses it, so you still need transactional rollback or cleanup between tests.

## Code you will write

```java
import org.testcontainers.containers.PostgreSQLContainer;   // TC 2.x: org.testcontainers.postgresql, no <?>

@TestConfiguration(proxyBeanMethods = false)
class PostgresTestConfig {
    @Bean
    @ServiceConnection
    PostgreSQLContainer<?> postgres() {
        return new PostgreSQLContainer<>("postgres:16-alpine");   // pin the version you run in prod
    }
}

@DataJpaTest
@Import(PostgresTestConfig.class)
class OrderRepositoryPostgresTest {

    @Autowired OrderRepository repo;

    @Test
    void jsonbQueryWorksOnRealPostgres() {
        repo.saveAndFlush(new Order("user-1", "{\"gift\": true}"));
        assertEquals(1, repo.findGiftOrders().size());   // native jsonb query
    }
}
```

The JUnit-extension style, with the singleton pattern so the context cache stays valid:

```java
abstract class PostgresIT {
    static final PostgreSQLContainer<?> PG = new PostgreSQLContainer<>("postgres:16-alpine");
    static { PG.start(); }                // once per JVM, reaped by Ryuk

    @DynamicPropertySource
    static void datasource(DynamicPropertyRegistry r) {
        r.add("spring.datasource.url", PG::getJdbcUrl);
        r.add("spring.datasource.username", PG::getUsername);
        r.add("spring.datasource.password", PG::getPassword);
    }
}

@SpringBootTest
class PaymentFlowIT extends PostgresIT { /* tests */ }
```

Testcontainers 2.0 (the line Boot 4 uses) renames artifacts to `testcontainers-postgresql` and moves classes into per-module packages; Boot 3.5 manages the 1.x line.

## Coming from Rails

| Rails | Spring + Testcontainers |
|---|---|
| `config/database.yml` `test:` block pointing at local Postgres | container started by the test run, random port |
| `services: postgres:` in CI config | Docker on the CI runner; the test starts the DB itself |
| `bin/rails db:test:prepare` / `schema.rb` load | Liquibase/Flyway runs against the container on context start |
| `use_transactional_fixtures` | `@Transactional` / `@DataJpaTest` rollback, same as before |
| DatabaseCleaner between system specs | still needed when the app commits on other threads |

Where it breaks: Rails has always tested against your real database engine, so Testcontainers is Spring catching up to Rails's default rather than something new. The difference is ownership: the test, not the developer's machine, provisions the database, so versions match and there is nothing to install except Docker. The cost is start-up time (seconds per container), which is why sharing one container per JVM matters.

## Gotchas

- No Docker daemon means the test errors at container start. `@Testcontainers(disabledWithoutDocker = true)` skips instead, which can hide that CI never ran them.
- Static `@Container` in a shared base class + context caching = stale connection details. Use the singleton or `@Bean` pattern.
- Never hard-code port `5432`; read `getMappedPort(5432)` or `getJdbcUrl()`.
- Use the image tag you run in production, not `latest`.
- `withReuse(true)` keeps containers alive between runs only if `testcontainers.reuse.enable=true` is set in `~/.testcontainers.properties`, and reused containers are not reaped.
- Every distinct `@DynamicPropertySource` or `@Import` set is a new cache key, so a new context. Put the container setup in one shared place.

## Interview questions

**Why not just use H2 for repository tests?** H2 differs from production databases in SQL dialect, types, locking and migration support, so tests pass on behaviour you don't ship. Testcontainers runs the real engine.

**What does `@ServiceConnection` do?** It turns a container into a `ConnectionDetails` bean (for example `JdbcConnectionDetails`) that Boot's auto-configuration uses instead of `spring.datasource.*`, so you write no property wiring.

**How are leftover containers cleaned up?** Testcontainers starts a Ryuk container that holds a connection from the JVM; when the JVM exits, Ryuk removes all containers carrying the session's labels.

**How do you keep Testcontainers tests fast?** Share one container per JVM (singleton or `@Bean` with a single cached context), keep one context configuration, roll back instead of recreating schema, and use small images.

**Static vs instance `@Container`?** Static is started once per test class; instance is restarted for every test method.

## Try it

Add a `PostgresTestConfig` with `@ServiceConnection` to a Boot 3 project and write a `@DataJpaTest` for a native query using a Postgres-only feature (`jsonb ->>` or `ON CONFLICT DO NOTHING`). Run it once against H2 by removing the `@Import` and read the error. Then add a second test class importing the same config, enable DEBUG for `org.springframework.test.context.cache`, and confirm both classes reuse one context and one container (`docker ps` while the suite runs).
