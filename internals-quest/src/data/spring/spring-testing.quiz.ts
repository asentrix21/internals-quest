import type { Question } from '../../types.ts'

// Quiz questions for spring-testing, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'spring-junit5': [
    {
      q: 'Each test prints `count`. What is printed?',
      code: `class CounterTest {
    int count = 0;

    @BeforeEach void setUp() { count++; }

    @Test void a() { System.out.println(count); }
    @Test void b() { System.out.println(count); }
}`,
      options: ['1 and 1', '1 and 2', '0 and 1', 'It depends on which test runs first'],
      answer: 0,
      explain: 'The default lifecycle is `PER_METHOD`: JUnit creates a new `CounterTest` for every test, so `count` starts at 0 each time and `@BeforeEach` makes it 1.',
    },
    {
      q: 'What happens when this class runs (no `@TestInstance` annotation)?',
      code: `class ReportTest {
    @BeforeAll
    void loadFixtures() { /* ... */ }

    @Test void totals() { }
}`,
      options: [
        'The class fails before any test runs: `@BeforeAll` must be static',
        '`loadFixtures` runs before every test',
        '`loadFixtures` runs once and `totals` passes',
        'The method is silently ignored',
      ],
      answer: 0,
      explain: 'With a new instance per test method there is no instance to call a class-level hook on, so JUnit requires `static`. `@TestInstance(Lifecycle.PER_CLASS)` lifts that rule.',
    },
    {
      q: 'Does this test pass?',
      code: `@Test
void rejectsBadInput() {
    assertThrows(IllegalArgumentException.class,
                 () -> Integer.parseInt("abc"));
}`,
      options: [
        'Yes: `NumberFormatException` is a subclass of `IllegalArgumentException`',
        'No: the exception type is `NumberFormatException`, not `IllegalArgumentException`',
        'No: `assertThrows` needs the exact message too',
        'It does not compile: the lambda must return a value',
      ],
      answer: 0,
      explain: '`assertThrows` passes for the given type or any subtype. Use `assertThrowsExactly` when the precise class matters.',
    },
    {
      q: 'How does this test fail?',
      code: `@Test
void invoiceFields() {
    Invoice inv = new Invoice(100, "CA");   // totalCents()=100, region()="CA"
    assertAll(
        () -> assertEquals(200, inv.totalCents()),
        () -> assertEquals("OR", inv.region()));
}`,
      options: [
        'With a `MultipleFailuresError` listing both mismatches',
        'With one `AssertionFailedError` for `totalCents` only',
        'With one `AssertionFailedError` for `region` only',
        'It passes, because `assertAll` only logs failures',
      ],
      answer: 0,
      explain: '`assertAll` runs every executable even after one fails, then throws a single `MultipleFailuresError` that carries all failures, like RSpec `aggregate_failures`.',
    },
    {
      q: 'What is printed when this test runs?',
      code: `@Test
void steps() {
    System.out.println("start");
    assertEquals(1, 2);
    System.out.println("after first assert");
    assertEquals(3, 4);
}`,
      options: [
        'Only `start`; the test fails at the first assert',
        '`start` and `after first assert`; both failures are reported',
        'Nothing; JUnit evaluates assertions before running the method',
        '`start` and `after first assert`; only the last failure is reported',
      ],
      answer: 0,
      explain: 'A plain assertion throws `AssertionFailedError` immediately, which ends the method. Group checks with `assertAll` if you want every failure.',
    },
    {
      q: 'What does this parameterized test print?',
      code: `@ParameterizedTest
@CsvSource({"a,", "b,''"})
void show(String key, String value) {
    System.out.println(key + "=" + (value == null ? "NULL" : "[" + value + "]"));
}`,
      options: ['a=NULL then b=[]', 'a=[] then b=[]', "a=NULL then b=['']", 'a=[] then b=NULL'],
      answer: 0,
      explain: 'In `@CsvSource` an empty unquoted value becomes `null`, while a quoted empty string `\'\'` becomes `""`.',
    },
    {
      q: 'How many times does `setUp` run, and how many tests are reported?',
      code: `@BeforeEach void setUp() { System.out.println("setUp"); }

@ParameterizedTest
@ValueSource(ints = {1, 2, 3})
void isPositive(int n) { assertTrue(n > 0); }`,
      options: [
        '3 times; 3 tests reported',
        'Once; 1 test reported',
        'Once; 3 tests reported',
        '3 times; 1 test reported',
      ],
      answer: 0,
      explain: 'Each argument set is a separate invocation with the full lifecycle (`@BeforeEach`, test, `@AfterEach`) and is reported as its own test.',
    },
    {
      q: 'Why do you never write `@ExtendWith(SpringExtension.class)` on a `@SpringBootTest` class in a Boot 3 project?',
      options: [
        '`@SpringBootTest` is meta-annotated with `@ExtendWith(SpringExtension.class)`',
        'JUnit 5 discovers Spring automatically from the classpath',
        'Spring Boot replaces JUnit with its own test engine',
        'It is needed only for `@DataJpaTest`',
      ],
      answer: 0,
      explain: 'Boot test annotations (`@SpringBootTest`, `@WebMvcTest`, `@DataJpaTest`...) carry the extension as a meta-annotation. In JUnit 4 code you instead see `@RunWith(SpringRunner.class)`.',
    },
    {
      q: 'After upgrading an old project to Spring Boot 2.4+, its JUnit 4 tests (`org.junit.Test`) silently stop running. Why?',
      options: [
        '`spring-boot-starter-test` no longer includes the JUnit Vintage engine that runs JUnit 4 tests on the Platform',
        'JUnit 4 tests need `@ExtendWith(MockitoExtension.class)`',
        'Boot 2.4 removed `SpringRunner`',
        'The Jupiter engine runs JUnit 4 tests only in alphabetical order',
      ],
      answer: 0,
      explain: 'The JUnit Platform only runs tests some engine understands. Jupiter ignores `org.junit.Test`; add `junit-vintage-engine` or migrate the tests.',
    },
    {
      q: 'In what order do the hooks run for `hasOne`?',
      code: `class CartTest {
    @BeforeEach void outer() { /* A */ }

    @Nested class WhenOneItem {
        @BeforeEach void inner() { /* B */ }
        @AfterEach  void innerDone() { /* C */ }
        @Test void hasOne() { }
    }
    @AfterEach void outerDone() { /* D */ }
}`,
      options: ['A, B, test, C, D', 'B, A, test, D, C', 'A, B, test, D, C', 'B, A, test, C, D'],
      answer: 0,
      explain: 'Before-hooks run outer to inner, after-hooks inner to outer, like nested `before` blocks in RSpec `context`s.',
    },
    {
      q: 'Tests pass one by one in the IDE but fail when the whole class runs. Each test reads and writes a `static List<Order>` field. What is the likely cause?',
      options: [
        'Shared static state leaks between tests; JUnit\'s method order is deterministic but not tied to source order',
        'JUnit runs tests of one class in parallel by default',
        '`@BeforeEach` does not run when the whole class is executed',
        'The JIT caches the list between test methods',
      ],
      answer: 0,
      explain: 'A fresh instance per test does not reset `static` fields. Tests must not depend on each other; reset state in `@BeforeEach`. Parallel execution is off unless you enable it.',
    },
    {
      q: 'What is the result of this test?',
      code: `@Test
void sums() {
    assertEquals(0.3, 0.1 + 0.2);
}`,
      options: [
        'It fails: expected 0.3 but was 0.30000000000000004',
        'It passes, because `assertEquals` rounds doubles',
        'It does not compile: `assertEquals` has no double overload',
        'It passes, because both sides are autoboxed to `Double`',
      ],
      answer: 0,
      explain: 'Binary floating point cannot represent 0.1 or 0.2 exactly. Use `assertEquals(0.3, 0.1 + 0.2, 1e-9)` with a delta, or `BigDecimal` for money.',
    },
    {
      q: 'A test calls `Assumptions.assumeTrue(System.getenv("CI") != null)` and the variable is not set. How is it reported?',
      options: [
        'As aborted/skipped, not failed; the rest of the method does not run',
        'As failed with `AssertionFailedError`',
        'As passed, with the rest of the method run',
        'As an error that stops the whole class',
      ],
      answer: 0,
      explain: 'A failed assumption throws `TestAbortedException`, which the Platform reports as aborted (shown as skipped by most tools).',
    },
    {
      q: 'What does `@AfterAll` print?',
      code: `@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class PerClassTest {
    int count = 0;
    @Test void a() { count++; }
    @Test void b() { count++; }
    @AfterAll void done() { System.out.println(count); }
}`,
      options: ['2', '1', '0', 'Nothing: `@AfterAll` must be static'],
      answer: 0,
      explain: 'With `PER_CLASS` one instance is shared by every test, so the field accumulates and `@AfterAll` may be an instance method.',
    },
    {
      q: 'A `@Transactional` Spring test wraps its body in `assertTimeoutPreemptively(...)`. The repository writes inside it are not rolled back. Why?',
      options: [
        '`assertTimeoutPreemptively` runs the code on a different thread, outside the thread-bound test transaction',
        '`assertTimeoutPreemptively` commits the transaction when the timeout expires',
        'Spring disables rollback for tests that use timeouts',
        'The JUnit Platform starts its own transaction for timed code',
      ],
      answer: 0,
      explain: 'Spring transactions are bound to the current thread. The preemptive variant executes the lambda on a separate thread, so it does not participate. Plain `assertTimeout` runs on the calling thread.',
    },
  ],
  'spring-mockito': [
    {
      q: 'Nothing is stubbed. What does this print?',
      code: `interface OrderRepo {
    Optional<String> find(long id);
    List<String> all();
    int count();
    String save(String o);
}
OrderRepo repo = mock(OrderRepo.class);
System.out.println(repo.find(1) + " " + repo.all() + " " + repo.count() + " " + repo.save("x"));`,
      options: ['Optional.empty [] 0 null', 'null null 0 null', 'null [] 0 x', 'It throws `UnstubbedInvocationException`'],
      answer: 0,
      explain: 'Mockito\'s default answer returns empty `Optional`, empty collections and streams, zero for numbers and `null` for other objects.',
    },
    {
      q: 'What happens on the stubbing line?',
      code: `List<String> list = spy(new ArrayList<>());
when(list.get(0)).thenReturn("first");`,
      options: [
        '`IndexOutOfBoundsException`: the real `get(0)` runs on the empty list',
        'The stub is registered and `list.get(0)` returns "first"',
        '`UnnecessaryStubbingException` immediately',
        'Compile error: `when` cannot take a spy',
      ],
      answer: 0,
      explain: '`when(x)` evaluates its argument first, and a spy calls the real method. Write `doReturn("first").when(list).get(0)` to stub without calling it.',
    },
    {
      q: 'Does the verification pass?',
      code: `repo.save("a");
repo.save("a");
verify(repo).save("a");`,
      options: [
        'No: `verify(m)` means `times(1)`, so two calls fail with `TooManyActualInvocations`',
        'Yes: `verify` checks that the call happened at least once',
        'Yes: duplicate calls with equal arguments are merged',
        'No: `verify` must come before the calls',
      ],
      answer: 0,
      explain: '`verify(mock)` is shorthand for `verify(mock, times(1))`. Use `times(2)` or `atLeastOnce()` if more calls are expected.',
    },
    {
      q: 'What does this print?',
      code: `when(repo.count()).thenReturn(1, 2);
System.out.println("" + repo.count() + repo.count() + repo.count());`,
      options: ['122', '120', '121', '12 then `NoSuchElementException`'],
      answer: 0,
      explain: 'Consecutive return values are used in order; once exhausted, the last value repeats for every further call.',
    },
    {
      q: 'What do the two print statements show?',
      code: `ArgumentCaptor<String> c = ArgumentCaptor.forClass(String.class);
repo.save("a");
repo.save("b");
verify(repo, times(2)).save(c.capture());
System.out.println(c.getValue());
System.out.println(c.getAllValues());`,
      options: ['b and [a, b]', 'a and [a, b]', 'b and [b]', 'It throws because two values were captured'],
      answer: 0,
      explain: '`getValue()` returns the last captured argument and `getAllValues()` every one in call order.',
    },
    {
      q: 'What happens?',
      code: `Map<String, Integer> m = mock(Map.class);
when(m.getOrDefault(anyString(), 0)).thenReturn(1);`,
      options: [
        '`InvalidUseOfMatchersException`: once one argument is a matcher, all must be (use `eq(0)`)',
        'The stub matches any key with default 0',
        'The stub matches only the empty string key',
        'Compile error: `anyString()` is not a `String`',
      ],
      answer: 0,
      explain: 'Matchers are recorded on a stack; Mockito cannot pair one matcher with one raw value. Wrap literals in `eq(...)` when mixing.',
    },
    {
      q: 'With `@ExtendWith(MockitoExtension.class)` (default strictness), what is the outcome?',
      code: `@Mock OrderRepo repo;
@InjectMocks LabelService svc;   // label(id) = repo.find(id).orElse("none")

@Test void label() {
    when(repo.find(1L)).thenReturn(Optional.of("a"));
    System.out.println(svc.label(2L));
}`,
      options: [
        'Prints `none`, then the test fails with `UnnecessaryStubbingException`',
        'Prints `a` and the test passes',
        'Prints `none` and the test passes',
        'Throws `NullPointerException` because `find(2L)` returns null',
      ],
      answer: 0,
      explain: 'The unmatched call gets the default `Optional.empty()`. Strict stubs then report the `find(1L)` stubbing as never used, which usually points at the argument bug.',
    },
    {
      q: 'What does this print?',
      code: `class Mailer {
    String send(String to) { return "real:" + to; }
    String greet(String n) { return "hi " + send(n); }
}
Mailer m = spy(new Mailer());
doReturn("fake").when(m).send(anyString());
System.out.println(m.greet("bo"));`,
      options: ['hi fake', 'hi real:bo', 'null', 'fake'],
      answer: 0,
      explain: '`greet` is real on a spy, and its internal `send` call goes through the spy instance too, so the stub applies. (Spring AOP proxies differ: self-calls bypass them.)',
    },
    {
      q: 'Same `Mailer` class. What does this print?',
      code: `Mailer m = mock(Mailer.class);
System.out.println(m.greet("bo"));`,
      options: ['null', 'hi null', 'hi real:bo', 'hi '],
      answer: 0,
      explain: 'A mock runs no real code: unstubbed `greet` simply returns the default `null`.',
    },
    {
      q: 'A Boot 3.5 test uses `@MockBean` from `org.springframework.boot.test.mock.mockito`. What is its status and the replacement?',
      options: [
        'Deprecated since Boot 3.4 for removal; use `@MockitoBean` from Spring Framework\'s `spring-test`',
        'Removed in Boot 3.0; use `@Mock`',
        'Still the recommended API; `@MockitoBean` is for non-Boot apps only',
        'Deprecated; use `@SpyBean` instead',
      ],
      answer: 0,
      explain: '`@MockitoBean` / `@MockitoSpyBean` live in `org.springframework.test.context.bean.override.mockito` (Spring 6.2). Spring 5 / Boot 2 code only has `@MockBean`.',
    },
    {
      q: 'Two test classes use the same `@SpringJUnitConfig(AppConfig.class)`. Only one of them adds `@MockitoBean PriceClient priceClient`. How many contexts are created?',
      options: [
        'Two: the bean override is part of the context cache key',
        'One: the mock is swapped into the cached context per test',
        'One: `@MockitoBean` does not create a context',
        'Three: one per class plus a parent',
      ],
      answer: 0,
      explain: 'Bean overrides are context customizers, which are part of the cache key. Each distinct set of mocked beans boots another context, so keep mock sets consistent.',
    },
    {
      q: 'Test `a` runs before test `b` in the same class. What does `b` print?',
      code: `@MockitoBean PriceClient priceClient;
@Autowired CheckoutService checkout;   // total = price(sku) * qty

@Test void a() {
    when(priceClient.price("x")).thenReturn(7);
    assertEquals(21, checkout.total("x", 3));
}
@Test void b() { System.out.println(checkout.total("x", 3)); }`,
      options: ['0', '21', '7', 'It throws: the mock was removed after `a`'],
      answer: 0,
      explain: '`@MockitoBean` mocks are reset after every test by default, so in `b` `price` returns the default 0. The mock object itself stays in the cached context.',
    },
    {
      q: 'Using a plain `mock(OrderRepo.class)` (no extension), what does the last line print?',
      code: `when(repo.save(anyString())).thenReturn("ok");
System.out.println(repo.save(null));`,
      options: ['null', 'ok', '`NullPointerException`', '`InvalidUseOfMatchersException`'],
      answer: 0,
      explain: 'Since Mockito 2, `anyString()` does not match `null`, so the stub is skipped and the default `null` is returned. `any()` would match.',
    },
    {
      q: 'On Mockito 5 with default settings, what happens when you `mock()` a `final` class and stub one of its methods?',
      options: [
        'It works: the default inline mock maker can mock final classes and methods',
        'It throws: final classes cannot be mocked without `mockito-inline`',
        'It compiles but the stub is ignored and real code runs',
        'It works only for classes in the same package',
      ],
      answer: 0,
      explain: 'Mockito 5 switched the default mock maker to inline bytecode instrumentation. Mockito 2–4 needed the `mockito-inline` artifact for this.',
    },
    {
      q: 'A service calls `Instant.now()` to set `paidAt`, and the test needs a fixed time. What is the cleanest fix?',
      options: [
        'Inject a `java.time.Clock` bean, call `Instant.now(clock)`, and pass `Clock.fixed(...)` in the test',
        'Wrap the test in `mockStatic(Instant.class)` everywhere',
        'Assert that `paidAt` is within one second of now',
        'Spy the service and stub `paidAt` with `doReturn`',
      ],
      answer: 0,
      explain: 'Rails can stub `Time.now` at runtime; in Java designing for injection keeps tests simple and thread-safe. `mockStatic` works but is thread-scoped and must be closed.',
    },
  ],
  'spring-slice-tests': [
    {
      q: 'The controller has a constructor dependency on `OrderService` (a `@Service`). What happens?',
      code: `@WebMvcTest(OrderController.class)
class OrderControllerTest {
    @Autowired MockMvc mvc;

    @Test void lists() throws Exception {
        mvc.perform(get("/orders")).andExpect(status().isOk());
    }
}`,
      options: [
        'The context fails to start: no `OrderService` bean exists in the slice',
        'The test passes; Boot creates the real `OrderService`',
        'Boot injects a Mockito mock automatically',
        'The request returns 500 because the service is null',
      ],
      answer: 0,
      explain: '`@WebMvcTest` scans only MVC components. Add `@MockitoBean OrderService orders;` or `@Import` the real class.',
    },
    {
      q: 'Test `a` runs before test `b`. What does `b` print?',
      code: `@DataJpaTest
class OrderRepositoryTest {
    @Autowired OrderRepository repo;

    @Test void a() { repo.save(new Order("user-1")); }
    @Test void b() { System.out.println(repo.count()); }
}`,
      options: ['0', '1', 'It depends on whether H2 is in-memory', '`TransactionRequiredException`'],
      answer: 0,
      explain: '`@DataJpaTest` is `@Transactional`, and the test-managed transaction is rolled back after each test, so `a`\'s insert is never committed.',
    },
    {
      q: 'IDs come from a database sequence and `reference` has a unique constraint. Does this `@DataJpaTest` pass?',
      code: `@Test
void duplicateReference() {
    repo.save(new Order("REF-1"));
    repo.save(new Order("REF-1"));
    // no further queries
}`,
      options: [
        'Yes: no flush happens before the rollback, so the INSERTs never reach the database',
        'No: the second `save` throws `DataIntegrityViolationException`',
        'No: Hibernate checks unique constraints in memory',
        'Yes: H2 ignores unique constraints',
      ],
      answer: 0,
      explain: 'With sequence IDs, `persist` only queues the INSERT. The rollback discards it before any flush. Use `saveAndFlush` or `em.flush()` to make the test meaningful.',
    },
    {
      q: 'Inside one `@DataJpaTest` method, does `assertSame` pass, and is a SELECT issued?',
      code: `Order saved = repo.save(new Order("REF-2"));
Order found = repo.findById(saved.getId()).orElseThrow();
assertSame(saved, found);`,
      options: [
        'Passes; no SELECT, the entity comes from the persistence context',
        'Fails; `findById` always loads a new instance from the database',
        'Passes, but only after a SELECT',
        'Throws because the entity is not flushed',
      ],
      answer: 0,
      explain: 'Within one transaction the persistence context guarantees one instance per id. Call `em.flush(); em.clear();` before `findById` to test the real mapping.',
    },
    {
      q: 'A `@SpringBootTest(webEnvironment = RANDOM_PORT)` test is annotated `@Transactional` and POSTs an order with `TestRestTemplate`. After the test, is the order in the database?',
      options: [
        'Yes: the server handles the request on its own thread and commits outside the test transaction',
        'No: the test transaction rolls everything back',
        'No: `TestRestTemplate` requests are never committed',
        'Yes, but only if `@Commit` is absent',
      ],
      answer: 0,
      explain: 'Test transactions are thread-bound. With a real server, clean up yourself (`@Sql`, truncation), much like DatabaseCleaner truncation for Rails system specs. `MockMvc` runs on the test thread, so it does roll back.',
    },
    {
      q: 'Which of these beans is loaded by a default `@WebMvcTest`?',
      options: [
        'A `@RestControllerAdvice` exception handler',
        'A `@Service` the controller calls',
        'A `@Repository` interface',
        'A `@Component` scheduled job',
      ],
      answer: 0,
      explain: 'The MVC slice includes controllers, `@ControllerAdvice`, `@JsonComponent`, converters, filters, interceptors and `WebMvcConfigurer`s. Services, repositories and generic components are excluded.',
    },
    {
      q: 'Twenty test classes all use `@WebMvcTest` with the same controllers, `@MockitoBean` set and properties. How often does Spring build an ApplicationContext?',
      options: [
        'Once; later classes reuse the cached context',
        'Twenty times, once per class',
        'Once per test method',
        'Once per class unless `@DirtiesContext` is present',
      ],
      answer: 0,
      explain: 'The TestContext framework caches contexts statically for the JVM run, keyed by the merged configuration. Identical keys share one context.',
    },
    {
      q: 'One class adds `@TestPropertySource(properties = "feature.refunds=true")`; the others don\'t. What changes?',
      options: [
        'That class gets its own context, because test property sources are part of the cache key',
        'The property is applied to the shared cached context for that class only',
        'The property leaks into every later test class',
        'Nothing; `@TestPropertySource` is ignored by slice tests',
      ],
      answer: 0,
      explain: 'Properties, profiles, bean overrides, imports and customizers all go into `MergedContextConfiguration`, so a difference means a separate boot.',
    },
    {
      q: 'Boot 3.5, H2 on the test classpath, `application.properties` points `spring.datasource.url` at a local PostgreSQL, no Testcontainers. Which database does a plain `@DataJpaTest` use?',
      options: [
        'Embedded H2: the auto-configured DataSource is not a test database, so it is replaced',
        'The local PostgreSQL from `application.properties`',
        'None; the test fails because two databases are configured',
        'PostgreSQL, because `Replace.NON_TEST` never replaces a URL',
      ],
      answer: 0,
      explain: '`Replace.NON_TEST` keeps the DataSource only when it points at a test database (Testcontainers `@ServiceConnection`, `@DynamicPropertySource`, `jdbc:tc:` URL). Use `replace = Replace.NONE` to keep any DataSource.',
    },
    {
      q: 'Boot 3.2 project, H2 on the test classpath. A `@DataJpaTest` has a `@Container @ServiceConnection` PostgreSQL container and no `@AutoConfigureTestDatabase`. Which database do the repositories hit?',
      options: [
        'Embedded H2: before Boot 3.4 the default `Replace.ANY` replaced every DataSource',
        'The PostgreSQL container',
        'Both, depending on the repository',
        'Neither; the context fails because `@ServiceConnection` needs Boot 3.4',
      ],
      answer: 0,
      explain: 'Boot 3.4 introduced `Replace.NON_TEST` as the default. Older projects need `@AutoConfigureTestDatabase(replace = Replace.NONE)` to keep the container.',
    },
    {
      q: 'Is the row inserted in `@BeforeEach` still there when the next test starts?',
      code: `@DataJpaTest
class InvoiceRepositoryTest {
    @Autowired TestEntityManager em;

    @BeforeEach void seed() { em.persist(new Invoice("INV-1")); }

    @Test void a() { }
    @Test void b() { }
}`,
      options: [
        'No: `@BeforeEach` runs inside the test-managed transaction, which is rolled back',
        'Yes: only the test method body is transactional',
        'Yes: `TestEntityManager.persist` commits immediately',
        'No: the table is dropped and recreated between tests',
      ],
      answer: 0,
      explain: 'The transaction starts before `@BeforeEach` and ends after `@AfterEach`. Use `@BeforeTransaction` for setup that must run outside it.',
    },
    {
      q: 'What does `mvc.perform(get("/orders/7"))` in a `@WebMvcTest` actually do?',
      options: [
        'Builds a mock servlet request and runs it through the filter chain and `DispatcherServlet` on the test thread, no server or port',
        'Starts embedded Tomcat on a random port and sends a real HTTP request',
        'Calls the controller method directly, skipping filters and message converters',
        'Sends the request to the URL in `server.port`',
      ],
      answer: 0,
      explain: 'MockMvc exercises the real MVC machinery (routing, binding, JSON, advice, security filters) without a network. That is why it plays well with test transactions.',
    },
    {
      q: 'Test `a` runs before `b` in a `@DataJpaTest`. What does `b` print?',
      code: `@Test @Commit
void a() { repo.save(new Order("REF-9")); }

@Test
void b() { System.out.println(repo.count()); }`,
      options: [
        '1: `@Commit` commits, and the cached context shares one embedded database',
        '0: every `@DataJpaTest` recreates the database per test',
        '0: `@Commit` is ignored by `@DataJpaTest`',
        'It fails because `@Commit` requires `@SpringBootTest`',
      ],
      answer: 0,
      explain: '`@Commit` (same as `@Rollback(false)`) commits the test transaction. The committed row stays for every later test using that context, so it can break other classes too.',
    },
    {
      q: 'A `@SpringBootTest @Transactional` test calls `orderService.place()`, which calls `auditService.record()` annotated `@Transactional(propagation = REQUIRES_NEW)`. After the test, what remains in the database?',
      options: [
        'The audit row only: it was committed in its own transaction; the order is rolled back',
        'Nothing: the test transaction rolls back everything',
        'Both rows: `REQUIRES_NEW` disables test rollback',
        'The order only: `REQUIRES_NEW` is ignored in tests',
      ],
      answer: 0,
      explain: '`REQUIRES_NEW` suspends the test transaction and commits independently, so its data leaks past the rollback. Clean it up explicitly.',
    },
    {
      q: 'Which Spring setup is the closest equivalent of a Rails **request spec** that runs the full stack in-process?',
      options: [
        '`@SpringBootTest` + `@AutoConfigureMockMvc`',
        '`@WebMvcTest` with every service mocked',
        '`@DataJpaTest`',
        'A plain JUnit test calling the controller method',
      ],
      answer: 0,
      explain: 'It loads the whole application and drives it through MockMvc. `@WebMvcTest` with mocked services is closer to a controller spec.',
    },
  ],
  'spring-testcontainers': [
    {
      q: 'The class has 3 test methods. How many times is the container started?',
      code: `@Testcontainers
class PaymentRepoIT {
    @Container
    static PostgreSQLContainer<?> pg = new PostgreSQLContainer<>("postgres:16-alpine");

    @Test void a() { } @Test void b() { } @Test void c() { }
}`,
      options: ['Once, stopped after the last test', 'Three times', 'Once per JVM, never stopped', 'Zero: `@Container` needs `start()`'],
      answer: 0,
      explain: 'The extension starts static `@Container` fields before the first test of the class and stops them after the last. Without `static`, it would restart for every test.',
    },
    {
      q: 'Why does this test fail to connect?',
      code: `@Container
static PostgreSQLContainer<?> pg = new PostgreSQLContainer<>("postgres:16-alpine");

@Test void connects() throws Exception {
    DriverManager.getConnection(
        "jdbc:postgresql://localhost:5432/test", "test", "test");
}`,
      options: [
        'Container port 5432 is published on a random host port; use `pg.getJdbcUrl()`',
        'Testcontainers forbids direct JDBC connections',
        'The container has no database named `test`',
        'The container starts only after the first test',
      ],
      answer: 0,
      explain: 'Random host ports avoid clashes with a local database and parallel builds. `getMappedPort(5432)` or `getJdbcUrl()` give the real address.',
    },
    {
      q: 'What happens when the context loads?',
      code: `@DynamicPropertySource
void datasource(DynamicPropertyRegistry r) {
    r.add("spring.datasource.url", pg::getJdbcUrl);
}`,
      options: [
        'Spring rejects it: `@DynamicPropertySource` methods must be static',
        'The property is registered once per test instance',
        'The property is ignored without an error',
        'It works, because the registry calls it after the container starts',
      ],
      answer: 0,
      explain: 'Dynamic properties feed the ApplicationContext, which is built (and cached) before any test instance exists, so the method must be `static`.',
    },
    {
      q: 'Boot 3.5, H2 also on the test classpath. Which database does the repository use?',
      code: `@DataJpaTest
@Testcontainers
class OrderRepoIT {
    @Container @ServiceConnection
    static PostgreSQLContainer<?> pg = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired OrderRepository repo;
}`,
      options: [
        'The PostgreSQL container: `Replace.NON_TEST` keeps a `@ServiceConnection` test database',
        'Embedded H2, because `@DataJpaTest` always replaces the DataSource',
        'H2 for writes and PostgreSQL for reads',
        'The context fails: two DataSources',
      ],
      answer: 0,
      explain: 'Since Boot 3.4, `@AutoConfigureTestDatabase` leaves a container-backed DataSource alone. On 3.3 and earlier you need `replace = Replace.NONE`.',
    },
    {
      q: 'An abstract base class declares `@Testcontainers` and a static `@Container` Postgres with `@DynamicPropertySource`. Two subclasses use identical Spring config. The second subclass fails with connection errors. Why?',
      options: [
        'The container is stopped after the first class, but the second class reuses the cached context whose DataSource points at the old container',
        'Static fields are not inherited by subclasses',
        'Ryuk removes containers after each test method',
        'Testcontainers allows only one test class per container image',
      ],
      answer: 0,
      explain: 'Container lifecycle (per class) and context lifecycle (cached per JVM) disagree. Start the container once in a static initializer (singleton) or declare it as a `@Bean`.',
    },
    {
      q: 'What is Ryuk in Testcontainers?',
      options: [
        'A sidecar container that removes the session\'s containers when the test JVM disconnects',
        'The wait strategy that checks a port is open',
        'A JUnit extension that injects containers into fields',
        'The image cache that avoids re-pulling images',
      ],
      answer: 0,
      explain: 'Ryuk holds a connection from the JVM; when it closes (even after a crash), Ryuk deletes containers carrying the session labels.',
    },
    {
      q: 'What does `@ServiceConnection` on a `PostgreSQLContainer` do in Boot 3.1+?',
      options: [
        'Registers a `JdbcConnectionDetails` bean from the container that DataSource auto-configuration uses instead of `spring.datasource.*`',
        'Starts the container lazily on the first JDBC call',
        'Copies the container URL into `application.properties`',
        'Marks the container to be reused across JVM runs',
      ],
      answer: 0,
      explain: 'Connection details beans take precedence over properties, so no `@DynamicPropertySource` wiring is needed. It requires `spring-boot-testcontainers`.',
    },
    {
      q: 'A non-transactional `@SpringBootTest` suite shares one singleton Postgres container. Test `a` inserts a user via the API; test `b` asserts the users table is empty. What happens?',
      options: [
        '`b` fails: the container is one shared database and nothing rolled back `a`\'s commit',
        '`b` passes: each test gets a fresh database',
        '`b` passes: Ryuk cleans tables between tests',
        'It depends on the image tag',
      ],
      answer: 0,
      explain: 'Testcontainers isolates the build from your machine, not tests from each other. Use test transactions, `@Sql` cleanup or truncation between tests.',
    },
    {
      q: 'How does the lifecycle of this container compare with a static `@Container` field?',
      code: `@TestConfiguration(proxyBeanMethods = false)
class PostgresTestConfig {
    @Bean @ServiceConnection
    PostgreSQLContainer<?> postgres() {
        return new PostgreSQLContainer<>("postgres:16-alpine");
    }
}`,
      options: [
        'Spring starts it with the context and stops it when the context closes, so it matches context caching',
        'It is started per test method',
        'It is never started; beans need `@Container`',
        'It is started per test class and stopped after the class',
      ],
      answer: 0,
      explain: 'As a bean the container lives exactly as long as the ApplicationContext that owns it, so cached contexts never point at a stopped database.',
    },
    {
      q: 'A repository has `@Query(value = "select * from orders where meta ->> \'gift\' = \'true\'", nativeQuery = true)`. Why test it with Testcontainers rather than H2?',
      options: [
        'It uses PostgreSQL `jsonb` syntax that H2 does not support, so H2 cannot run it',
        'H2 cannot run any native query',
        'Spring Data refuses native queries against embedded databases',
        'H2 runs it but returns rows in a different order',
      ],
      answer: 0,
      explain: 'Vendor-specific SQL, types and migrations are exactly what an in-memory stand-in gets wrong. Testcontainers runs the same engine and version as production.',
    },
    {
      q: 'No `~/.testcontainers.properties` exists. What does this do across two test runs?',
      code: `static final PostgreSQLContainer<?> PG =
    new PostgreSQLContainer<>("postgres:16-alpine").withReuse(true);
static { PG.start(); }`,
      options: [
        'Nothing special: reuse is off unless `testcontainers.reuse.enable=true`, so each run gets a fresh, reaped container',
        'The second run reuses the first run\'s container',
        'Startup fails because reuse is not enabled',
        'The container is reused but data is wiped',
      ],
      answer: 0,
      explain: 'Reuse is an opt-in developer setting in the user\'s Testcontainers properties; without it `withReuse(true)` is ignored with a warning.',
    },
    {
      q: 'Tests use `@Testcontainers(disabledWithoutDocker = true)`. The CI runner has no Docker. What does the build report?',
      options: [
        'The container tests are skipped and the build can go green without running them',
        'The tests fail with "Could not find a valid Docker environment"',
        'Testcontainers falls back to H2',
        'The tests run against a remote shared database',
      ],
      answer: 0,
      explain: 'The flag disables the class when Docker is unavailable. Convenient locally, but check CI actually ran the tests.',
    },
    {
      q: 'When does `container.start()` return for a `PostgreSQLContainer`?',
      options: [
        'After its wait strategy passes: Postgres has logged that it is ready to accept connections',
        'As soon as `docker run` returns a container id',
        'After the first test connects',
        'After Liquibase/Flyway migrations finish',
      ],
      answer: 0,
      explain: 'Each module ships a wait strategy (log line, open port, HTTP check) so tests never connect to a half-started service. Migrations run later, when the Spring context starts.',
    },
    {
      q: 'Why does `DynamicPropertyRegistry.add` take a `Supplier` (`pg::getJdbcUrl`) rather than a `String`?',
      options: [
        'So the value is resolved lazily when the property is read, after the container is running',
        'Because property values must be serializable',
        'So the URL changes for every test method',
        'Because Spring only accepts lambdas in test annotations',
      ],
      answer: 0,
      explain: 'The mapped port is only known once the container has started; a supplier defers the lookup until Spring actually needs the value.',
    },
    {
      q: 'What happens with this configuration (Testcontainers PostgreSQL module and JDBC driver on the test classpath)?',
      code: `# src/test/resources/application.properties
spring.datasource.url=jdbc:tc:postgresql:16-alpine:///orders`,
      options: [
        'The Testcontainers JDBC driver starts a PostgreSQL container on the first connection and points the DataSource at it',
        'Spring fails: `tc` is not a known JDBC subprotocol',
        'It connects to a local PostgreSQL named `orders`',
        'It starts H2 in PostgreSQL compatibility mode',
      ],
      answer: 0,
      explain: 'The special `jdbc:tc:` URL needs no container code at all. Boot 3.4+ also treats it as a test database, so `@DataJpaTest` will not replace it.',
    },
  ],
}
