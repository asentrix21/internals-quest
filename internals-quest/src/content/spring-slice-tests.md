## The idea

`@SpringBootTest` boots your whole application: every bean, every auto-configuration, a database connection. That is slow and makes failures hard to localise. A **slice test** boots only the layer you are testing:

- **`@WebMvcTest`**: controllers, `@ControllerAdvice`, Jackson, converters, filters, `WebMvcConfigurer`s and Spring Security, plus a `MockMvc` to send fake HTTP requests. No `@Service`, `@Repository` or plain `@Component` beans.
- **`@DataJpaTest`**: entities, Spring Data repositories, `EntityManager`, `TestEntityManager`, a `DataSource` and schema migrations. No web layer, no services. Every test runs in a transaction that is **rolled back** at the end.

Collaborators outside the slice are supplied with `@MockitoBean` or `@Import`.

## How it works inside

Every Spring test goes through the **TestContext framework**. `SpringExtension` asks a `TestContextManager` for an `ApplicationContext`, and test execution listeners do the rest (dependency injection, mock reset, transactions).

A slice annotation changes how that context is built:

```text
@WebMvcTest(OrderController.class)
  -> WebMvcTestContextBootstrapper
       find @SpringBootConfiguration by walking up packages
       @OverrideAutoConfiguration(enabled = false)    # turn off "all" auto-config
       @ImportAutoConfiguration(web-mvc slice list)   # turn on only MVC ones
       @TypeExcludeFilters(WebMvcTypeExcludeFilter)   # component scan keeps
                                                      # controllers, advice, filters...
  -> MergedContextConfiguration  (the cache key)
  -> ContextCache hit?  yes: reuse   no: refresh a new context and store it
```

**Context caching** is what makes a suite of Spring tests bearable. The cache key includes the configuration classes, active profiles, test property sources, context initializers and customizers, and the context loader. Any test class with the same key reuses the same running context, across the whole JVM run. Things that change the key and force a new boot: a different `@MockitoBean` set, a different `@TestPropertySource` or `properties = ...`, `@ActiveProfiles`, a different `@Import`, different `@DynamicPropertySource` methods. `@DirtiesContext` evicts a context. The cache holds 32 contexts by default (`spring.test.context.cache.maxSize`) and evicts least recently used.

**Test-managed transactions.** If a test method or class is `@Transactional` (and `@DataJpaTest` is), `TransactionalTestExecutionListener` starts a transaction **before `@BeforeEach`** and rolls it back **after `@AfterEach`**. Your repository calls join that transaction because they run on the same thread. `@Commit` (or `@Rollback(false)`) commits instead; `@BeforeTransaction` methods run outside it.

Two consequences matter with JPA:

1. Rolling back means Hibernate may **never flush**. A `save()` of an entity that violates a `NOT NULL` or unique constraint can pass because no `INSERT` was sent. Call `flush()` (or `saveAndFlush`) when the test is about the database.
2. `findById` after `save` in the same transaction returns the instance from the persistence context, with no `SELECT`. Call `entityManager.clear()` to prove the mapping round-trips.

**Which database?** `@DataJpaTest` includes `@AutoConfigureTestDatabase`. Since Boot 3.4 its default `Replace.NON_TEST` swaps your `DataSource` for an embedded one (H2, HSQLDB or Derby on the classpath) **unless** it already points at a test database: a Testcontainers `@ServiceConnection`, a `@DynamicPropertySource` URL or a `jdbc:tc:` URL. Before 3.4 the default was `Replace.ANY`, so Boot 2.x and early 3.x projects add `@AutoConfigureTestDatabase(replace = Replace.NONE)` to keep a real database.

**`MockMvc` is not a server.** It builds a `MockHttpServletRequest`, runs it through the filter chain and `DispatcherServlet` on the test thread, and gives you the `MockHttpServletResponse`. No port, no Tomcat.

## Code you will write

```java
@WebMvcTest(OrderController.class)
class OrderControllerTest {

    @Autowired MockMvc mvc;
    @MockitoBean OrderService orders;   // the controller's dependency

    @Test
    void returnsOrderAsJson() throws Exception {
        when(orders.find(7L)).thenReturn(new OrderDto(7L, "PAID", 2500));

        mvc.perform(get("/orders/7").accept(MediaType.APPLICATION_JSON))
           .andExpect(status().isOk())
           .andExpect(jsonPath("$.status").value("PAID"));
    }

    @Test
    void missingOrderIs404() throws Exception {
        when(orders.find(8L)).thenThrow(new OrderNotFoundException(8L));
        mvc.perform(get("/orders/8")).andExpect(status().isNotFound());
    }
}

@DataJpaTest
class OrderRepositoryTest {

    @Autowired OrderRepository repo;
    @Autowired TestEntityManager em;

    @Test
    void findsPaidOrdersForUser() {
        em.persist(new Order("user-1", OrderStatus.PAID));
        em.persist(new Order("user-1", OrderStatus.NEW));
        em.flush();
        em.clear();                      // force a real SELECT below

        assertEquals(1, repo.findByUserIdAndStatus("user-1", OrderStatus.PAID).size());
    }   // rolled back: the next test sees an empty table
}
```

With security on the classpath, `@WebMvcTest` applies your `SecurityFilterChain`; use `@WithMockUser` or `.with(user("u"))` from `spring-security-test`, and `.with(csrf())` for POSTs.

## Coming from Rails

| Rails | Spring |
|---|---|
| request spec (full stack) | `@SpringBootTest` + `@AutoConfigureMockMvc` |
| controller spec with stubbed services | `@WebMvcTest` + `@MockitoBean` |
| model spec hitting the DB | `@DataJpaTest` |
| `use_transactional_fixtures = true` | `@Transactional` on the test (built into `@DataJpaTest`) |
| DatabaseCleaner `:truncation` for JS/system specs | `@Sql` cleanup scripts, or truncation in `@AfterEach`, for tests whose server runs on another thread |
| FactoryBot `create(:order)` | `TestEntityManager.persist`, builder helpers, `@Sql` fixtures |
| app boots once per `rspec` process | contexts cached per distinct configuration |

Where it breaks: Rails loads one app per process, so test setup never changes what is loaded. In Spring every configuration difference is a separate context boot, so an innocent `@MockitoBean` in one class can add seconds. ActiveRecord also sends each `save` to the database immediately; JPA queues writes until flush, which hides constraint errors in rolled-back tests.

## Gotchas

- A controller depending on a service with no mock fails context startup with `NoSuchBeanDefinitionException`. Slices do not load services.
- `@SpringBootTest` is **not** transactional by default. With `webEnvironment = RANDOM_PORT`, the server handles requests on its own threads, so a `@Transactional` test cannot roll back what the server wrote.
- Spring-managed code that opens `REQUIRES_NEW` or runs `@Async` commits outside the test transaction and leaks data into other tests.
- `@DataJpaTest` sets `spring.jpa.show-sql=true`; turn it off with `showSql = false` if logs are noisy.
- Slices start from your `@SpringBootApplication` class, so annotations you pile onto it (`@EnableScheduling`, `@EnableBatchProcessing`, custom `@ComponentScan`) apply to every slice. Keep them in separate `@Configuration` classes.
- `@DirtiesContext` everywhere defeats caching; treat it as a last resort.

## Interview questions

**What does `@WebMvcTest` load?** Only the MVC infrastructure: controllers, advice, converters, filters, `WebMvcConfigurer`s, Jackson and security, plus `MockMvc`. Services and repositories must be mocked or imported.

**Why do `@DataJpaTest` tests not see each other's data?** Each test runs in a test-managed transaction that is rolled back after the test, so nothing is committed.

**How does Spring's test context caching work?** Contexts are cached in a static cache keyed by the merged configuration (classes, profiles, properties, customizers like bean overrides). Identical keys share one context for the JVM run; `@DirtiesContext` evicts.

**Why can a rolled-back JPA test give a false positive?** Hibernate defers SQL until flush, and a rollback may happen before any flush, so constraint violations never reach the database. Flush explicitly.

**Slice test or `@SpringBootTest`?** Slices for one layer's behaviour; a few `@SpringBootTest` tests to check wiring end to end. Most logic belongs in plain unit tests with no context.

## Try it

Write `@WebMvcTest` tests for a `POST /orders` endpoint that validates `@Valid` input: assert `400` with a field error for a negative amount and `201` with a `Location` header for a valid one, mocking the service. Then write a `@DataJpaTest` that saves an `Order` with a null required column: first without `flush()` (it passes) and then with `flush()` (it fails). Turn on DEBUG for `org.springframework.test.context.cache` and count how many contexts the two classes create.
