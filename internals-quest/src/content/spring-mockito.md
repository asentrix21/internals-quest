## The idea

A unit test should exercise one class and replace its collaborators with **test doubles**. Mockito is the standard library for that in Java, and it ships in `spring-boot-starter-test`. You will use it in two places:

- **Plain unit tests** with `@ExtendWith(MockitoExtension.class)`, `@Mock` and `@InjectMocks`. No Spring context at all; these run in milliseconds and should be most of your tests.
- **Spring slice or full tests** with `@MockitoBean`, which puts a mock *into the ApplicationContext* in place of a real bean.

The vocabulary: a **mock** is a fake whose every method does nothing and returns a default; a **spy** wraps a real object and calls the real methods unless you stub them; **stubbing** says what a call returns; **verification** checks that a call happened.

## How it works inside

`mock(PaymentGateway.class)` asks the mock maker to generate a subclass (or, with the default *inline* mock maker in Mockito 5, to instrument the class bytecode through a Java agent). Every method is routed to a Mockito handler that:

```text
call arrives -> record invocation (method + args) in the mock's history
             -> look for a matching stubbing (last one declared wins)
             -> found: run its Answer (return value, throw, callback)
             -> none: return a default (0, false, null, empty List/Optional/Stream)
```

`when(gateway.charge(100))` works by side effect: the call `gateway.charge(100)` runs first, is recorded as "the last invocation", and `when(...)` attaches the answer to it. That is why calling `when(spy.get(0))` on a spy of an empty list throws: the real `get(0)` runs before Mockito can intercept. For spies and `void` methods use the `doReturn(x).when(spy).get(0)` / `doThrow(e).when(mock).clear()` form, which never calls the real method.

**Argument matchers** (`any()`, `eq()`, `anyString()`) push a matcher onto a thread-local stack instead of a real value. If a call uses one matcher, every argument must be a matcher, otherwise Mockito cannot line them up and throws `InvalidUseOfMatchersException`. `any()` matches `null`; `anyString()` does not.

**Strict stubs.** `MockitoExtension` defaults to `Strictness.STRICT_STUBS`. After each test it fails with `UnnecessaryStubbingException` if a stubbing was never used, which also catches the common bug of stubbing `find(1L)` while the code calls `find(2L)`. Use `lenient()` for a deliberate catch-all stub. Plain `mock()` without the extension is not strict.

**`@MockitoBean` (Spring Framework 6.2).** Spring's test framework processes the field before the context refreshes: it replaces the bean definition of that type (or creates one if none exists) with a Mockito mock, injects the mock into your test field, and resets it after every test. Boot's older `@MockBean`/`@SpyBean` do the same and are **deprecated since Boot 3.4** for removal in 4.0. On Spring 5 / Boot 2 code you will only see `@MockBean`. The replacement annotations are `@MockitoBean` and `@MockitoSpyBean` in `org.springframework.test.context.bean.override.mockito`.

## Code you will write

```java
@ExtendWith(MockitoExtension.class)
class CheckoutServiceTest {

    @Mock PaymentGateway gateway;
    @Mock OrderRepository orders;
    @InjectMocks CheckoutService checkout;   // constructor injection with the mocks

    @Captor ArgumentCaptor<Order> saved;

    @Test
    void chargesAndSavesPaidOrder() {
        when(gateway.charge(eq("card-1"), anyLong())).thenReturn(new Receipt("r-9"));

        checkout.pay("card-1", 2500);

        verify(gateway).charge("card-1", 2500);       // exactly once
        verify(orders).save(saved.capture());
        assertEquals("r-9", saved.getValue().receiptId());
        assertEquals(OrderStatus.PAID, saved.getValue().status());
    }

    @Test
    void declinedCardSavesNothing() {
        when(gateway.charge(any(), anyLong())).thenThrow(new DeclinedException());

        assertThrows(DeclinedException.class, () -> checkout.pay("card-1", 2500));
        verify(orders, never()).save(any());
    }
}
```

The same mock inside a Spring test:

```java
@WebMvcTest(CheckoutController.class)
class CheckoutControllerTest {
    @Autowired MockMvc mvc;
    @MockitoBean CheckoutService checkout;   // replaces the bean in the context
}
```

## Coming from Rails

| rspec-mocks | Mockito |
|---|---|
| `instance_double(Gateway)` | `mock(Gateway.class)` / `@Mock` |
| `allow(g).to receive(:charge).and_return(r)` | `when(g.charge(...)).thenReturn(r)` |
| `and_raise(E)` | `thenThrow(new E())` / `doThrow` |
| `expect(g).to have_received(:charge).with(1)` | `verify(g).charge(1)` |
| `.exactly(2).times`, `not_to have_received` | `times(2)`, `never()` |
| `allow(real).to receive(:x)` (partial double) | `spy(real)` + `doReturn` |
| `and_call_original` | spy default behaviour |
| block args / `with(satisfy { })` | `ArgumentCaptor`, `argThat` |
| `stub_const`, `allow(Time).to receive(:now)` | `mockStatic` (scoped), or inject a `Clock` |

Where it breaks: Ruby can stub anything at runtime, so Rails code calls `Time.now` freely. In Java, prefer designing for injection (`Clock`, interfaces) over `mockStatic`. Mockito's mock types are checked by the compiler, like `verify_partial_doubles` always on. And Mockito stubs are *allow* by default; there is no `expect(...).to receive` that fails if unused, except what strict stubs give you.

## Gotchas

- `verify(m).save("a")` means **exactly once**. Two calls fail with `TooManyActualInvocations`.
- A mock's unstubbed method returns `null` for most objects, so a mocked `greet()` that internally calls `send()` returns `null`; a mock never runs real code.
- `when(spy.method())` executes the real method. Use `doReturn` on spies.
- Strict stubs flag stubbings with the wrong arguments as unused. Read the failure before reaching for `lenient()`.
- `@MockitoBean` changes the context cache key, so each distinct set of mocked beans boots a new context. Centralise mocks in a shared base class or composed annotation.
- Mocking types you don't own (an HTTP client, `EntityManager`) gives tests that pass while the real thing fails. Wrap it, or use an integration test.
- `mockStatic` must be closed (try-with-resources); it only affects the current thread.

## Interview questions

**Mock vs spy?** A mock replaces every method with a stub returning defaults; a spy delegates to a real instance and only stubbed methods are faked. Spies suit legacy code; needing many suggests a design problem.

**Why `doReturn().when()` instead of `when().thenReturn()`?** `when(x.m())` calls `m()` first, which on a spy runs real code and on a `void` method doesn't compile. `doReturn` stubs without invoking it.

**What does strict stubbing catch?** Unused stubbings, including ones whose arguments don't match the real call, raised as `UnnecessaryStubbingException` after the test. It keeps tests honest and readable.

**`@Mock` vs `@MockitoBean`?** `@Mock` creates a plain mock with no Spring involved. `@MockitoBean` replaces a bean in the ApplicationContext so everything that autowires it gets the mock, and it affects context caching.

**When would you use an `ArgumentCaptor`?** When you need to assert on a complex object passed to a collaborator, such as the `Order` given to `save`, rather than matching it inline.

## Try it

Write a `RefundService` that loads an order from `OrderRepository`, calls `PaymentGateway.refund(receiptId, cents)` and saves the order as `REFUNDED`. Test it with `MockitoExtension`: a happy path with a captor, a path where `findById` returns `Optional.empty()` and nothing is refunded (`verifyNoInteractions(gateway)`), and a deliberately mismatched stub to see the strict-stubs failure message. Then replace `Instant.now()` in the service with an injected `Clock` and fix the time in the test with `Clock.fixed(...)`.
