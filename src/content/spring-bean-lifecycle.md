## The idea

The container does more than call a constructor. Between `new` and "ready to use", every bean goes through fixed steps: dependencies are injected, callbacks run, and post-processors may wrap the bean in a proxy. On shutdown it gets a chance to clean up. Knowing this order explains many "why is this null" and "why did my annotation do nothing" bugs.

A bean's **scope** decides how many instances exist and for how long. The default, **singleton**, means one instance per bean definition per container, shared by every thread. **Prototype** means a new instance every time one is requested. Web apps also get **request**, **session** and **application** scopes.

## How it works inside

For each singleton, during `refresh()`:

```text
1. instantiate            constructor runs (constructor-injected deps already resolved)
2. populate               @Autowired fields and setters are injected
3. Aware callbacks        BeanNameAware, BeanFactoryAware, ApplicationContextAware
4. BPP before-init        @PostConstruct runs here (CommonAnnotationBeanPostProcessor)
5. init callbacks         InitializingBean.afterPropertiesSet(), then @Bean(initMethod)
6. BPP after-init         AOP proxies are created here (@Transactional, @Async ...)
7. in singleton cache     what other beans receive is the result of step 6
   ... app runs ...
8. context.close()        @PreDestroy, then DisposableBean.destroy(), then destroyMethod
```

A `BeanPostProcessor` (BPP) is a hook that sees *every* bean, before and after initialization, and may return a different object. Much of Spring is built from BPPs. One of them processes `@Autowired`, another runs `@PostConstruct`, and the auto-proxy creator returns a proxy instead of your object in step 6. Because the proxy appears only in step 6, your `@PostConstruct` method runs on the raw object, not on the proxy.

A `BeanFactoryPostProcessor` runs earlier. It edits **bean definitions** before any bean exists. Examples are resolving `${...}` placeholders and parsing `@Configuration` classes.

**Destruction.** The container keeps singletons, so it destroys them on `close()`, in reverse dependency order. A `@Bean` method's default `destroyMethod` is *inferred*: a public no-arg `close()` or `shutdown()` method is called for you. Prototypes are different. Spring creates a prototype, hands it over and forgets it, so **destroy callbacks never run for prototypes**.

**Scope mismatch.** Injection happens once, when the outer bean is created. If a singleton has a prototype dependency, it gets one prototype instance and keeps it forever. To get a fresh one each time, ask the container at call time:

- `ObjectProvider<Cart>` and call `getObject()` (or `jakarta.inject.Provider<Cart>`);
- an abstract `@Lookup` method, which Spring overrides with a subclass;
- a **scoped proxy** (`proxyMode = ScopedProxyMode.TARGET_CLASS`): you inject a proxy, and each method call goes to the current target instance.

Request and session beans need the scoped proxy when injected into singletons. At startup no HTTP request exists, so a plain `@Scope("request")` dependency fails with "Scope 'request' is not active". `@RequestScope` and `@SessionScope` turn the proxy on for you.

## Code you will write

```java
@Component
class ExchangeRateCache implements DisposableBean {
    private final RateClient client;
    private volatile Map<String, BigDecimal> rates = Map.of();

    ExchangeRateCache(RateClient client) { this.client = client; }

    @PostConstruct                       // deps are injected; safe to use them
    void warmUp() { rates = client.fetchAll(); }

    @Override
    public void destroy() { client.disconnect(); }
}

@Component
@Scope("prototype")
class InvoiceBuilder { private final List<Line> lines = new ArrayList<>(); /* ... */ }

@Service
class InvoiceService {
    private final ObjectProvider<InvoiceBuilder> builders;

    InvoiceService(ObjectProvider<InvoiceBuilder> builders) { this.builders = builders; }

    Invoice create(Order o) {
        InvoiceBuilder b = builders.getObject();   // new builder per call
        return b.from(o).build();
    }
}

@Component
@RequestScope                                // proxied: safe to inject into singletons
class RequestContext { String tenantId; }
```

On Spring 5, `@PostConstruct` and `@PreDestroy` come from `javax.annotation`. On Spring 6 use `jakarta.annotation`.

## Coming from Rails

| Rails | Spring |
|---|---|
| `after_initialize` callback | `@PostConstruct` |
| `at_exit` / shutdown hooks | `@PreDestroy`, `DisposableBean`, inferred `close()` |
| A memoized `@client ||= Client.new` in a class-level singleton | A singleton bean |
| A fresh `InvoiceBuilder.new` per call | Prototype bean via `ObjectProvider` |
| `Current` attributes (`ActiveSupport::CurrentAttributes`) | `@RequestScope` bean |
| Rack middleware wrapping the app | `BeanPostProcessor` wrapping a bean in a proxy |

Where the analogy breaks: ActiveRecord callbacks (`before_save`) fire on *model data* events. Spring lifecycle callbacks fire once per *service object*, at container start and stop. Also, a Puma worker usually serves several threads, but Rails apps rarely keep state in long-lived service objects. In Spring, every singleton is shared by all request threads, so instance fields are shared state.

## Gotchas

- **Mutable fields in a singleton.** A `private int count` in a `@Service` is shared by every request thread. Keep singletons stateless, or use thread-safe types.
- **Prototype inside a singleton.** It is created once, so it is effectively a singleton too. Use `ObjectProvider`, `@Lookup` or a scoped proxy.
- **Expecting `@PreDestroy` on a prototype.** It never runs. Clean up yourself.
- **Work in the constructor that needs injected fields.** Fields are still `null` there. Move it to `@PostConstruct`, or use constructor injection.
- **An exception in `@PostConstruct`** fails bean creation, and with it the whole `refresh()`: the app does not start.
- **Heavy `@PostConstruct` work** slows startup and runs before the app takes traffic. For work that must wait until the app is fully started, listen for `ApplicationReadyEvent` (Boot).

## Interview questions

- **List the bean lifecycle steps.** Instantiate, inject properties, Aware callbacks, `postProcessBeforeInitialization` (where `@PostConstruct` runs), `afterPropertiesSet`/init-method, `postProcessAfterInitialization` (proxies), use, then `@PreDestroy`/`destroy()`/destroy-method on close.
- **`BeanPostProcessor` vs `BeanFactoryPostProcessor`?** A BFPP edits bean *definitions* before any bean is created (for example placeholders). A BPP sees each bean *instance* around initialization and may replace it (for example with an AOP proxy).
- **Are singleton beans thread-safe?** Not automatically. One instance is shared by all threads, so the bean is thread-safe only if it holds no mutable state, or guards it.
- **How do you get a new prototype instance from a singleton?** Inject `ObjectProvider<T>` and call `getObject()`, use a `@Lookup` method, or inject a scoped proxy.
- **Does Spring call destroy callbacks on prototypes?** No. The container does not track prototype instances after handing them out.

## Try it

Write a bean that implements `BeanNameAware`, `InitializingBean` and `DisposableBean`, has an `@Autowired` field, a `@PostConstruct` method and a `@PreDestroy` method, and prints a line in each one (and in the constructor, print the field). Run it with `AnnotationConfigApplicationContext`, then call `close()`. Check that the order matches the diagram and that the constructor prints `null`. Then make it `@Scope("prototype")`, fetch it twice, and confirm that the instances differ and that no destroy line is printed.
