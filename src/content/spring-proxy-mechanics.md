## The idea

Put `@Transactional` on a method and a transaction opens before it runs and commits after, yet your bytecode never changes. Spring hands everyone who asks for your bean a **proxy**: a generated object with the same methods that runs extra code (advice) around each call and then forwards the call to your real object, the **target**.

The same trick powers `@Transactional`, `@Async`, `@Cacheable`, `@Retryable`, `@PreAuthorize` and your own `@Aspect` classes.

The AOP vocabulary:

- **Join point**: where advice can run. In Spring AOP, always *a method call on a bean*.
- **Advice**: the extra code (`@Before`, `@AfterReturning`, `@AfterThrowing`, `@After`, `@Around`).
- **Pointcut**: an expression that picks which methods get the advice, e.g. `execution(* com.shop.billing..*(..))` or `@annotation(com.shop.Audited)`.
- **Advisor**: one pointcut plus one advice. `@Transactional` support is an advisor whose advice is `TransactionInterceptor`.
- **Weaving**: attaching advice to code. Spring AOP does it at runtime with proxies; AspectJ rewrites bytecode.

## How it works inside

Proxies are made by a `BeanPostProcessor`, a hook that runs on every bean the container creates. `@EnableTransactionManagement` registers `InfrastructureAdvisorAutoProxyCreator`; `@EnableAspectJAutoProxy` (or Boot's AOP auto-configuration) registers `AnnotationAwareAspectJAutoProxyCreator`. Either way:

1. The container instantiates `OrderService`, injects its dependencies and runs init callbacks such as `@PostConstruct`. This is still the raw object.
2. In `postProcessAfterInitialization`, the auto-proxy creator collects every advisor and asks: does any pointcut match a method of this class?
3. No match: the raw bean is stored. Most beans are never proxied.
4. Match: a `ProxyFactory` builds a proxy around the raw bean, and **the proxy** goes into the context. Every `@Autowired OrderService` gets the proxy.
5. On each call the proxy runs the interceptors that match *that method*, in order; the last step calls the target.

```text
caller ──▶ proxy.placeOrder()
             │  TransactionInterceptor: begin
             │    YourAuditAspect (@Around): before
             │      ──▶ target.placeOrder()    (your real object)
             │    YourAuditAspect: after
             │  TransactionInterceptor: commit, or roll back on RuntimeException
             ◀── return value
```

There are two ways to build the proxy.

| | JDK dynamic proxy | CGLIB proxy |
|---|---|---|
| How | `java.lang.reflect.Proxy` generates a class that **implements the bean's interfaces** | Generates a **subclass** of the bean's class at runtime |
| Class name | `jdk.proxy2.$Proxy53` | `OrderService$$SpringCGLIB$$0` (Spring 5: `$$EnhancerBySpringCGLIB$$1a2b3c`) |
| `instanceof OrderService` | false, only the interfaces | true |
| Can intercept | interface methods | public, protected and package-private methods that are not `final` |
| Cannot proxy | classes with no interfaces | `final` classes (startup fails); `final` and `private` methods are skipped |

Which one you get:

- `proxyTargetClass = true`: CGLIB. **Spring Boot sets this by default** (`spring.aop.proxy-target-class=true`), so in a Boot app almost every proxy is CGLIB, interfaces or not.
- Plain Spring with the default `proxyTargetClass = false`: JDK proxy if the bean implements at least one interface, CGLIB otherwise.

Two CGLIB details matter. The proxy is instantiated with Objenesis, so **your constructor is not run again** and the proxy's own fields are all `null`. Every overridden method forwards to the separate target instance, which holds the injected fields.

## Code you will write

A custom annotation plus an `@Around` aspect. This is the shape of most hand-written aspects:

```java
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)    // must survive to runtime for the pointcut to see it
public @interface LogExecution {}

@Aspect
@Component
public class ExecutionLogger {
    private static final Logger log = LoggerFactory.getLogger(ExecutionLogger.class);

    @Around("@annotation(com.shop.LogExecution)")
    public Object time(ProceedingJoinPoint pjp) throws Throwable {
        long start = System.nanoTime();
        try {
            return pjp.proceed();                       // run the next interceptor or the target
        } finally {
            log.info("{} took {} µs", pjp.getSignature().toShortString(),
                     (System.nanoTime() - start) / 1_000);
        }
    }
}

@Service
public class InvoiceService {
    @LogExecution
    public Invoice issue(long orderId) { /* ... */ }
}
```

Forget `pjp.proceed()` and the target never runs. When debugging, check what you hold:

```java
AopUtils.isAopProxy(invoiceService);       // true
AopUtils.isCglibProxy(invoiceService);     // true in a Boot app
AopUtils.getTargetClass(invoiceService);   // InvoiceService.class, not the proxy class
```

## Coming from Rails

| Rails | Spring |
|---|---|
| `around_action`, `before_action` on a controller | `@Around`, `@Before` advice on bean methods |
| `ActiveRecord::Base.transaction do ... end` | `@Transactional`, run by `TransactionInterceptor` in the proxy |
| `Module#prepend` wrapping a method and calling `super` | CGLIB subclass overriding a method and calling the target |
| `ActiveSupport::Notifications.instrument` | A logging or metrics `@Around` aspect |

Where it breaks: `prepend` changes the class itself, so *every* call goes through the wrapper, even `self.other_method`. A Spring proxy is a **separate object in front of yours**; only calls that come in through it get advice.

## Gotchas

- **Casting to the class under a JDK proxy.** With `proxyTargetClass = false` and an interface, `@Autowired OrderService` (the class) fails with `BeanNotOfRequiredTypeException`. Inject the interface, or use class-based proxies.
- **`final` class or method with CGLIB.** A `final` class fails at startup with "Cannot subclass final class". A `final` method can't be overridden, so it runs on the empty proxy instance: no advice, and injected fields are `null`.
- **`getClass()` lies.** On a CGLIB proxy it returns the generated subclass. Use `AopUtils.getTargetClass` or `ClassUtils.getUserClass` when you need the real one.
- **`new` skips everything.** `new OrderService()` has no proxy and no advice.
- **`@Aspect` alone is not a bean.** Add `@Component` (or a `@Bean` method) or the auto-proxy creator never sees it.

## Interview questions

- **JDK dynamic proxy vs CGLIB?** JDK proxies implement the bean's interfaces and can only intercept interface methods. CGLIB generates a subclass, so it works without interfaces but can't intercept `final` or `private` methods or proxy `final` classes.
- **Which does Spring Boot use by default?** CGLIB. Boot sets `spring.aop.proxy-target-class=true`, so beans are proxied by subclassing even when they implement interfaces.
- **When is the proxy created?** After the bean is instantiated, injected and initialized, in a `BeanPostProcessor`'s `postProcessAfterInitialization`. The container then stores the proxy instead of the raw bean.
- **Can Spring AOP intercept field access or constructors?** No. Spring AOP only intercepts method calls on beans through a proxy. You need AspectJ compile-time or load-time weaving for other join points.

## Try it

Build a transaction proxy by hand with nothing but the JDK. Save as `ProxyDemo.java` and run `java ProxyDemo.java`:

```java
import java.lang.reflect.*;

public class ProxyDemo {
    interface PaymentService { void charge(String id); void refund(String id); }

    static class RealPaymentService implements PaymentService {
        public void charge(String id) { System.out.println("  charging " + id); refund(id); }
        public void refund(String id) { System.out.println("  refunding " + id); }
    }

    public static void main(String[] args) {
        PaymentService target = new RealPaymentService();
        InvocationHandler handler = (proxy, method, a) -> {
            System.out.println("BEGIN " + method.getName());
            Object r = method.invoke(target, a);
            System.out.println("COMMIT " + method.getName());
            return r;
        };
        PaymentService proxy = (PaymentService) Proxy.newProxyInstance(
            PaymentService.class.getClassLoader(), new Class<?>[] { PaymentService.class }, handler);

        System.out.println(proxy.getClass().getName() + " " + (proxy instanceof RealPaymentService));
        proxy.charge("o-1");
    }
}
```

It prints `$Proxy0 false`, `BEGIN charge`, both work lines, `COMMIT charge`. No `BEGIN refund`: `charge` called `refund` on `this`, the real object, so the handler never saw it. The next level is about exactly that.
