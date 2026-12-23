## The idea

JUnit 5 (Jupiter) is the test framework almost every Spring Boot 3 project uses: `spring-boot-starter-test` pulls it in along with Mockito, AssertJ and Spring's own test support. It plays the role RSpec plays in Rails, but its shape is plainer: a test is a method annotated `@Test` inside a class, hooks are annotated methods, and everything optional (Spring, Mockito, temp dirs, timeouts) is plugged in through **extensions**.

Three ideas carry most of the weight:

- **A fresh test-class instance per test method** by default, so fields never leak between tests.
- **Assertions are plain static methods** that throw `AssertionFailedError`. The first failing one ends the test unless you group them with `assertAll`.
- **Extensions** (`@ExtendWith`) are the one hook mechanism. `@SpringBootTest`, `@WebMvcTest` and `@DataJpaTest` already carry `@ExtendWith(SpringExtension.class)`, which is why you never write it yourself.

## How it works inside

JUnit 5 is split into the **Platform** (launches test engines; what Maven Surefire, Gradle and the IDE talk to) and **Jupiter** (the engine that understands `@Test`). Older JUnit 4 tests run on the separate Vintage engine. Spring 5-era codebases often still have JUnit 4 tests with `@RunWith(SpringRunner.class)`; Boot 2.4+ no longer ships Vintage by default.

For each test class the engine discovers test methods, then runs this lifecycle:

```text
@BeforeAll (static, once)
  for each @Test method:
    new OrderServiceTest()        <- new instance (Lifecycle.PER_METHOD)
    extensions: postProcessTestInstance (Spring/Mockito inject fields here)
    @BeforeEach (outer class first, then @Nested inner)
    the @Test method
    @AfterEach (inner first, then outer)
@AfterAll (static, once)
```

Because each test gets a new instance, `@BeforeAll` and `@AfterAll` have no instance to run on, so they must be `static`. Annotate the class `@TestInstance(Lifecycle.PER_CLASS)` and JUnit creates one instance for all methods, allowing non-static `@BeforeAll` and shared fields (and shared state bugs).

Method order is deterministic but deliberately not the source order. Tests that depend on each other are a bug; if you truly need an order, use `@TestMethodOrder(MethodOrderer.OrderAnnotation.class)` with `@Order`.

**Extensions** implement callback interfaces: `BeforeEachCallback`, `ParameterResolver`, `TestInstancePostProcessor`, `TestExecutionExceptionHandler` and others. The engine calls every registered extension at each point. `SpringExtension` uses them to load (or fetch from cache) the `ApplicationContext`, inject `@Autowired` fields and resolve constructor parameters. `MockitoExtension` creates `@Mock` fields before each test and checks strict stubbing after it.

**Parameterized tests** (`junit-jupiter-params`) turn one method into many invocations. A source annotation (`@ValueSource`, `@CsvSource`, `@MethodSource`, `@EnumSource`, `@NullSource`) supplies argument sets, each run is reported as its own test, and each gets the full `@BeforeEach`/`@AfterEach` cycle.

## Code you will write

```java
import org.junit.jupiter.api.*;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.*;
import static org.junit.jupiter.api.Assertions.*;

class InvoiceCalculatorTest {

    InvoiceCalculator calc;              // fresh for every test

    @BeforeEach
    void setUp() { calc = new InvoiceCalculator(); }

    @Test
    void totalIncludesTax() {
        Invoice inv = calc.build(10000, "CA");
        assertAll(                       // reports every failure, not just the first
            () -> assertEquals(10825, inv.totalCents()),
            () -> assertEquals("CA", inv.region()));
    }

    @Test
    void rejectsNegativeAmounts() {
        var ex = assertThrows(IllegalArgumentException.class, () -> calc.build(-1, "CA"));
        assertTrue(ex.getMessage().contains("negative"));
    }

    @ParameterizedTest(name = "{0} cents in {1} -> {2}")
    @CsvSource({"10000, CA, 10825", "10000, OR, 10000"})
    void taxByRegion(int cents, String region, int expected) {  // strings converted
        assertEquals(expected, calc.build(cents, region).totalCents());
    }

    @Nested
    class WhenRegionUnknown {
        @Test
        void fallsBackToZeroTax() {
            assertEquals(50, calc.build(50, "ZZ").totalCents());
        }
    }
}
```

Most Spring projects also use AssertJ (`assertThat(inv.totalCents()).isEqualTo(10825)`), which reads more like RSpec matchers. Both styles throw the same kind of error.

## Coming from Rails

| RSpec | JUnit 5 |
|---|---|
| `describe` / `context` | test class / `@Nested` inner class |
| `it "..."` | `@Test` method, `@DisplayName` for prose |
| `before(:each)` / `after(:each)` | `@BeforeEach` / `@AfterEach` |
| `before(:all)` | `static @BeforeAll` |
| `let(:calc) { ... }` | field assigned in `@BeforeEach` (eager, not lazy) |
| `expect(x).to eq(y)` | `assertEquals(y, x)` (expected first) or AssertJ |
| `aggregate_failures` | `assertAll(...)` |
| `expect { }.to raise_error(E)` | `assertThrows(E.class, () -> ...)` |
| table-driven examples | `@ParameterizedTest` + `@CsvSource` |
| `RSpec.configure` hooks, metadata | extensions, `@Tag` |
| `skip` / `pending` | `@Disabled`, `Assumptions.assumeTrue` |

Where it breaks: there is no `let` laziness and no `subject` magic. RSpec builds a fresh example object per `it` too, so per-method instances will feel familiar, but `before(:all)` state in RSpec is copied into examples while JUnit simply forbids non-static `@BeforeAll` unless you opt into `PER_CLASS`. Also note `assertEquals(expected, actual)` argument order: swap them and failure messages lie.

## Gotchas

- `assertThrows(IllegalArgumentException.class, ...)` passes for any **subclass** such as `NumberFormatException`. Use `assertThrowsExactly` when the type matters.
- `assertEquals(0.3, 0.1 + 0.2)` fails; pass a delta for doubles, or use `BigDecimal` for money.
- A non-static `@BeforeAll` without `PER_CLASS` fails the whole class before any test runs.
- In `@CsvSource`, an empty unquoted value is `null`; `''` is the empty string.
- `@ParameterizedTest` with no source annotation fails; `@ValueSource` cannot supply `null` (add `@NullSource`).
- `assertTimeout` waits for the code to finish then fails; `assertTimeoutPreemptively` runs it on another thread and aborts it, which breaks thread-bound things like Spring test transactions.
- Mixing JUnit 4 `org.junit.Test` and Jupiter `org.junit.jupiter.api.Test` imports: the wrong one is silently not run if Vintage is absent.

## Interview questions

**Why must `@BeforeAll` be static by default?** The default lifecycle creates a new instance per test method, so at "before all" time there is no instance to call it on. With `@TestInstance(PER_CLASS)` one instance is shared and it can be an instance method.

**What is the difference between JUnit Platform, Jupiter and Vintage?** The Platform discovers and launches engines and is what build tools call; Jupiter is the JUnit 5 programming model; Vintage runs JUnit 3/4 tests on the Platform.

**How does Spring hook into JUnit 5?** Through `SpringExtension`, which implements JUnit callback and `ParameterResolver` interfaces to load or reuse an `ApplicationContext`, inject dependencies and manage test transactions. Boot's test annotations meta-annotate it.

**`assertAll` vs several asserts?** Plain asserts stop at the first failure. `assertAll` runs every executable and reports all failures together in a `MultipleFailuresError`.

**How do you run one test with many inputs?** `@ParameterizedTest` with a source such as `@CsvSource` or `@MethodSource`; each input set is a separately reported invocation with its own lifecycle callbacks.

## Try it

Write `SlugifierTest` for a method `slugify(String)` that lowercases, trims and replaces runs of non-alphanumerics with `-`. Use one `@ParameterizedTest` with `@CsvSource` for six cases (include `"  Hello, World!  "`), a `@NullSource` case that expects `IllegalArgumentException`, and a `@Nested` class for unicode input. Then add a counter field incremented in `@BeforeEach`, print it in two tests, and confirm it is `1` both times. Switch to `PER_CLASS` and watch it change.
