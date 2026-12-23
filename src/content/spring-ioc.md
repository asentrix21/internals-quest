## The idea

In plain Java, a class that needs a collaborator builds it: `new StripeGateway(new HttpClient(...))`. The class now decides which implementation to use, how to configure it and how long it lives. **Inversion of Control** (IoC) turns this around. Your classes only *declare* what they need, usually as constructor parameters, and a **container** creates the objects and passes the dependencies in. Passing them in is called **dependency injection** (DI).

In Spring the container is the `ApplicationContext`, and the objects it manages are **beans**. A bean is an ordinary Java object. What makes it a bean is that the container created it, wired it, and controls its lifecycle. An object you build with `new` yourself is not a bean, even when its class has `@Service` on it.

## How it works inside

Startup happens in two phases: first Spring collects *recipes*, then it builds *objects*.

1. **Collect bean definitions.** Component scanning finds classes annotated with `@Component` or a stereotype (`@Service`, `@Repository`, `@Controller`, `@Configuration`) under the base package. Each `@Bean` method in a `@Configuration` class is another recipe. Every recipe becomes a `BeanDefinition`: its class, scope, dependencies, init/destroy methods and lazy flag. No business objects exist yet.
2. **`refresh()`.** The context runs post-processors that can still edit the definitions, then registers `BeanPostProcessor`s, then **eagerly creates every non-lazy singleton**.
3. **Resolve each dependency by type.** For a constructor parameter `PaymentGateway gateway` the container asks for all beans assignable to `PaymentGateway`:
   - exactly one: inject it;
   - none: fail, unless the dependency is optional (`Optional<T>`, `ObjectProvider<T>`, `@Autowired(required = false)`);
   - several: narrow by `@Qualifier`, then `@Primary`, then a bean whose name equals the parameter name. If it is still ambiguous, startup fails with `NoUniqueBeanDefinitionException`.
4. **Create in dependency order.** To build `CheckoutService` it first builds (or fetches from the singleton cache) everything the constructor needs, all the way down the graph.

```text
scan + @Bean methods ──▶ BeanDefinitions ──▶ refresh()
                                               │
           getBean(CheckoutService) ◀──────────┘ (each non-lazy singleton)
             ├─ needs PaymentGateway ─▶ 2 candidates ─▶ @Qualifier / @Primary / name
             ├─ needs OrderRepository ─▶ create or reuse cached singleton
             └─ call constructor ─▶ store in singleton cache
```

**Circular dependencies.** If `A(B b)` and `B(A a)` both use constructor injection, neither can be built first, and Spring fails with `BeanCurrentlyInCreationException`. With field or setter injection, plain Spring can work around a cycle: it exposes a half-built "early reference" to A while B is created. Spring Boot 2.6+ turns this off by default (`spring.main.allow-circular-references=false`), so a field-injection cycle also fails at startup.

## Code you will write

```java
public interface PaymentGateway { Receipt charge(Order order); }

@Service
@Primary                                    // the default when several gateways exist
class StripeGateway implements PaymentGateway { /* ... */ }

@Service("paypalGateway")
class PaypalGateway implements PaymentGateway { /* ... */ }

@Service
class CheckoutService {
    private final PaymentGateway gateway;   // final: set once, never null
    private final OrderRepository orders;

    // The only constructor, so no @Autowired is needed (Spring 4.3+)
    CheckoutService(PaymentGateway gateway, OrderRepository orders) {
        this.gateway = gateway;
        this.orders = orders;
    }
}

@Service
class RefundService {
    private final PaymentGateway paypal;
    private final List<PaymentGateway> all;            // every gateway, sorted by @Order

    RefundService(@Qualifier("paypalGateway") PaymentGateway paypal,
                  List<PaymentGateway> all) {
        this.paypal = paypal;
        this.all = all;
    }
}
```

In a unit test you need no container at all: `new CheckoutService(fakeGateway, fakeRepo)`. That is the main practical benefit of constructor injection.

## Coming from Rails

| Rails | Spring |
|---|---|
| `PaymentGateway.new` called wherever you need it | The container builds it once; you ask for it in a constructor |
| Zeitwerk autoloading files from `app/` | Component scanning registers classes from packages |
| `Rails.application.config.x.gateway = StripeGateway.new` (a hand-rolled global) | A singleton bean, injected by type |
| Swapping a constant in an initializer | `@Primary`, `@Qualifier`, or a `@Profile` bean |
| RSpec `instance_double` + `allow(...).to receive` | Pass a fake to the constructor, or `@MockitoBean` in a Spring test |

Where the analogy breaks: Ruby lets you reopen classes and stub constants, so Rails apps rarely need DI. Java is statically typed and has no monkey-patching, so the container is how you get swappable implementations. Rails also loads lazily. Spring resolves the whole object graph at startup and fails fast: a missing or ambiguous bean stops the app from booting instead of failing on the first request.

## Gotchas

- **`new` on a bean class.** `new OrderService()` gives you an object Spring has never seen. Its `@Autowired` fields stay `null`, and no proxy (transactions, security) is applied. Inject it instead.
- **Using an injected field in the constructor.** Field injection happens *after* the constructor returns, so the field is still `null` there. Use constructor parameters.
- **Two implementations, one injection point.** Adding a second `PaymentGateway` breaks every place that injects the interface without a qualifier. Mark one `@Primary`, or qualify the injection points.
- **Name matching needs `-parameters`.** Since Spring 6.1, matching a bean by *parameter name* only works if the code was compiled with `-parameters`. Boot's Maven and Gradle plugins set this flag; a hand-rolled build may not.
- **Scanning misses your package.** `@SpringBootApplication` scans its own package and sub-packages only. A `@Service` in a sibling package is never registered.

## Interview questions

- **What is IoC, and how is DI one form of it?** IoC means a framework, not your code, controls when objects are created and how they are wired. DI is the form where dependencies are passed in through constructors, setters or fields instead of being looked up or built by the class itself.
- **Why prefer constructor injection over field injection?** Dependencies can be `final`, they are visible in the signature, the object is never half-initialized, tests can call `new` without reflection, and constructor cycles fail fast instead of being hidden.
- **How does Spring choose between two beans of the same type?** `@Qualifier` narrows the candidates first, then `@Primary` decides, then a bean whose name matches the parameter name. If it is still ambiguous you get `NoUniqueBeanDefinitionException`.
- **`BeanFactory` vs `ApplicationContext`?** `BeanFactory` is the core container that creates beans on request. `ApplicationContext` extends it with events, message sources, resource loading, the `Environment`, automatic post-processor registration, and eager creation of singletons at startup.
- **How do you inject an optional dependency?** Use `Optional<T>`, `ObjectProvider<T>#getIfAvailable()`, or `@Autowired(required = false)`.

## Try it

Write a `PaymentGateway` interface with two `@Component` implementations and a `CheckoutService` that takes a `PaymentGateway` in its constructor. Start the context with `new AnnotationConfigApplicationContext(StripeGateway.class, PaypalGateway.class, CheckoutService.class)` and read the `NoUniqueBeanDefinitionException` in the stack trace. Fix it three ways, one at a time: `@Primary`, `@Qualifier`, and a `List<PaymentGateway>` parameter.
