import type { Question } from '../../types.ts'

// Quiz questions for spring-aop, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'spring-proxy-mechanics': [
    {
      q: 'Plain Spring (not Boot), `@EnableTransactionManagement` with defaults. What does this print?',
      code: `public interface Payments { void charge(long id); }

@Service
public class CardPayments implements Payments {
    @Transactional public void charge(long id) { }
}

Payments p = ctx.getBean(Payments.class);
System.out.println(p instanceof CardPayments);`,
      options: ['false', 'true', 'It throws NoSuchBeanDefinitionException'],
      answer: 0,
      explain: 'With `proxyTargetClass = false` and an interface present, Spring builds a JDK dynamic proxy that implements only `Payments`, so it is not a `CardPayments`.',
    },
    {
      q: 'Same setup as a JDK proxy (plain Spring, defaults, bean implements `Payments`). Another bean declares this. What happens at startup?',
      code: `@Service
public class Checkout {
    @Autowired CardPayments payments;   // the class, not the interface
}`,
      options: [
        'Startup fails: the bean is a proxy, not a `CardPayments` (`BeanNotOfRequiredTypeException`)',
        'It injects the raw target, skipping the proxy',
        'Spring switches that bean to a CGLIB proxy automatically',
        'It injects `null` and fails later with a NullPointerException',
      ],
      answer: 0,
      explain: 'The bean in the context is the JDK proxy, which only implements `Payments`. Inject the interface, or use class-based proxies (`proxyTargetClass = true`, the Boot default).',
    },
    {
      q: 'In a Spring Boot 3 app with default settings, what kind of proxy wraps a `@Transactional` bean that implements an interface?',
      options: [
        'A CGLIB subclass, because Boot sets `spring.aop.proxy-target-class=true`',
        'A JDK dynamic proxy, because the bean has an interface',
        'No proxy: Boot weaves `@Transactional` into the bytecode at build time',
      ],
      answer: 0,
      explain: 'Boot defaults to class-based proxies so injection by concrete class works. JDK proxies only appear in Boot if you set `spring.aop.proxy-target-class=false`.',
    },
    {
      q: 'Spring Boot 3 defaults. What is printed?',
      code: `@Service
public class InvoiceService {
    @Transactional public void issue() { }
}

System.out.println(invoiceService.getClass().getSimpleName());`,
      options: ['InvoiceService$$SpringCGLIB$$0', 'InvoiceService', '$Proxy53', 'InvoiceService$$EnhancerBySpringCGLIB$$1a2b3c'],
      answer: 0,
      explain: 'You hold a CGLIB subclass generated at runtime. Spring 6 names it `$$SpringCGLIB$$n`; the `$$EnhancerBySpringCGLIB$$` form is Spring 5.',
    },
    {
      q: 'When does Spring replace a bean with its proxy?',
      options: [
        'After instantiation, injection and init callbacks, in a `BeanPostProcessor`\'s `postProcessAfterInitialization`',
        'At compile time, when the annotation processor sees `@Transactional`',
        'Lazily, on the first call to an annotated method',
        'Before the constructor runs, so the constructor executes inside the proxy',
      ],
      answer: 0,
      explain: 'An auto-proxy creator (a `BeanPostProcessor`) checks the finished bean against all advisors and, if any pointcut matches, stores a proxy in place of the raw bean.',
    },
    {
      q: 'Spring Boot 3 defaults. How many times does this print `created` when the context starts?',
      code: `@Service
public class LedgerService {
    public LedgerService() { System.out.println("created"); }

    @Transactional public void post() { }
}`,
      options: ['Once', 'Twice: once for the target, once for the CGLIB subclass', 'Zero: proxied beans are created lazily'],
      answer: 0,
      explain: 'Spring instantiates the CGLIB proxy with Objenesis, which skips constructors. Only the target is constructed, so the proxy\'s own fields stay null.',
    },
    {
      q: 'Spring Boot 3 defaults. What happens when the context starts?',
      code: `@Service
public final class RefundService {
    @Transactional public void refund(long id) { }
}`,
      options: [
        'Startup fails: CGLIB cannot subclass a final class',
        'It starts and `refund` runs in a transaction',
        'It starts, and `refund` silently runs without a transaction',
        'Spring falls back to a JDK proxy',
      ],
      answer: 0,
      explain: 'A class-based proxy is a subclass, and a final class can\'t have one, so bean creation fails. There is no interface here for a JDK proxy to fall back to.',
    },
    {
      q: 'Spring Boot 3 defaults. A controller calls `audit()` on the injected bean. What happens?',
      code: `@Service
public class AuditService {
    @Autowired private AuditRepository repo;

    @Transactional
    public final void audit() {
        repo.save(new AuditEntry());
    }
}`,
      options: [
        'NullPointerException: the final method runs on the proxy instance, whose `repo` field is null',
        'It saves the entry inside a transaction',
        'It saves the entry without a transaction',
        'Startup fails because a `@Transactional` method is final',
      ],
      answer: 0,
      explain: 'CGLIB can\'t override a final method, so the call executes the inherited code on the proxy object itself. That instance was never injected, so `repo` is null.',
    },
    {
      q: 'In Spring AOP terms, what is a pointcut?',
      options: [
        'An expression that selects which method executions advice applies to',
        'The code that runs around the method',
        'The object that ends up wrapped by the proxy',
        'A pairing of advice with a transaction manager',
      ],
      answer: 0,
      explain: 'A pointcut like `execution(* com.shop..*Service.*(..))` picks join points. The code that runs is advice; an advisor pairs one pointcut with one advice.',
    },
    {
      q: 'What does the caller of `issue()` receive?',
      code: `@Aspect @Component
public class Guard {
    @Around("execution(* com.shop.InvoiceService.issue(..))")
    public Object check(ProceedingJoinPoint pjp) {
        System.out.println("checked");
        return null;
    }
}`,
      options: [
        '`null`, and `issue()` never runs because the advice never calls `pjp.proceed()`',
        'The real invoice: Spring calls the target after the advice returns',
        'An exception, because `@Around` advice must declare `throws Throwable`',
      ],
      answer: 0,
      explain: '`@Around` advice decides whether to continue. Without `pjp.proceed()` the chain stops and the advice\'s return value goes back to the caller.',
    },
    {
      q: 'Which of these can Spring AOP (proxy-based) intercept?',
      options: [
        'A public method call on a bean, made from another bean',
        'A write to a field of a bean',
        'The constructor of a bean',
        'A call to a static utility method',
      ],
      answer: 0,
      explain: 'Spring AOP only supports method-execution join points on beans, reached through the proxy. Fields, constructors and static methods need full AspectJ weaving.',
    },
    {
      q: 'An `@Aspect` class has a correct pointcut but its advice never runs. Which cause is most likely?',
      code: `@Aspect
public class MetricsAspect {
    @Before("execution(* com.shop..*Service.*(..))")
    public void count(JoinPoint jp) { /* ... */ }
}`,
      options: [
        'The aspect is not a bean: it has no `@Component` and no `@Bean` method',
        '`@Before` only works on interfaces',
        'The pointcut needs `@annotation` instead of `execution`',
      ],
      answer: 0,
      explain: '`@Aspect` alone does not register a bean. The auto-proxy creator only uses aspects it finds in the context, so add `@Component` or declare it with `@Bean`.',
    },
    {
      q: 'What does this print?',
      code: `interface Greeter { String hi(); }
Greeter real = () -> "hi";
Greeter p = (Greeter) Proxy.newProxyInstance(
    Greeter.class.getClassLoader(),
    new Class<?>[] { Greeter.class },
    (proxy, m, args) -> m.invoke(real, args).toString().toUpperCase());
System.out.println(p.hi());`,
      options: ['HI', 'hi, since the handler only observes the call', 'ClassCastException', 'null'],
      answer: 0,
      explain: 'Every call on a JDK proxy goes to the `InvocationHandler`. This one forwards to the real object and upper-cases the result, which is what an `@Around` advice does.',
    },
    {
      q: 'Spring Boot 3 defaults. You need the real class of an injected `@Transactional` bean for a log message. What should you use?',
      options: [
        '`AopUtils.getTargetClass(bean)`',
        '`bean.getClass()`',
        '`bean.getClass().getInterfaces()[0]`',
      ],
      answer: 0,
      explain: 'On a CGLIB proxy `getClass()` returns the generated subclass. `AopUtils.getTargetClass` (or `ClassUtils.getUserClass`) unwraps it to your class.',
    },
    {
      q: 'Which statement about how `@Transactional` is implemented in proxy mode is correct?',
      options: [
        'An advisor whose advice is `TransactionInterceptor` is applied to the bean\'s proxy',
        'The compiler rewrites the method body to call `begin` and `commit`',
        'Hibernate intercepts the method through the `EntityManager`',
        'The JVM opens a transaction whenever it sees the annotation in bytecode',
      ],
      answer: 0,
      explain: '`@EnableTransactionManagement` registers an advisor with a pointcut that matches `@Transactional` and a `TransactionInterceptor` advice; the proxy runs it around matching calls.',
    },
  ],
  'spring-self-invocation': [
    {
      q: 'A controller calls `importAll()`. Does `saveOne` run in a transaction?',
      code: `@Service
public class OrderService {
    public void importAll(List<OrderDto> rows) {
        rows.forEach(this::saveOne);
    }

    @Transactional
    public void saveOne(OrderDto row) { /* insert */ }
}`,
      options: [
        'No: the call goes through `this`, the target, so the proxy never sees it',
        'Yes: `@Transactional` is on a public method',
        'Yes, but only with a CGLIB proxy',
        'No, because method references are not intercepted but a normal call would be',
      ],
      answer: 0,
      explain: 'The proxy only sees calls made through its own reference. `this::saveOne` and `saveOne(row)` both target the raw object, so no transaction starts.',
    },
    {
      q: 'Is the self-invocation problem specific to JDK dynamic proxies?',
      options: [
        'No: a CGLIB proxy also forwards to a separate target object, so `this` inside your code is never the proxy',
        'Yes: CGLIB subclasses intercept self-calls because they override the method',
        'Yes: Spring Boot\'s CGLIB default fixed it in Boot 2',
      ],
      answer: 0,
      explain: 'Spring\'s CGLIB proxy delegates to a distinct target instance rather than calling `super`, so internal calls stay on the target and bypass advice in both proxy types.',
    },
    {
      q: 'A controller calls `importAll`. Row 3 throws a RuntimeException inside `saveOne`. What is committed?',
      code: `@Service
public class OrderService {
    @Transactional
    public void importAll(List<OrderDto> rows) {
        rows.forEach(this::saveOne);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void saveOne(OrderDto row) { /* insert; row 3 throws */ }
}`,
      options: [
        'Nothing: every row ran in the one outer transaction, which rolls back',
        'Rows 1 and 2: each row had its own committed transaction',
        'Rows 1, 2 and 4 onward: only row 3 rolls back',
      ],
      answer: 0,
      explain: 'The self-call skips the proxy, so `REQUIRES_NEW` is never read. All inserts share `importAll`\'s transaction, and the exception rolls the whole thing back.',
    },
    {
      q: 'Spring Boot 3 defaults. A controller calls `refund()`. Does `writeLedger` run in a transaction?',
      code: `@Service
public class RefundService {
    public void refund(long id) { writeLedger(id); }

    @Transactional
    private void writeLedger(long id) { /* insert */ }
}`,
      options: [
        'No: a private method can\'t be intercepted, and it is also a self-call',
        'Yes: Spring 6 supports private `@Transactional` methods on CGLIB proxies',
        'No, and startup fails with an error about the private method',
      ],
      answer: 0,
      explain: 'A subclass can\'t override a private method, so no proxy can advise it. Spring silently ignores the annotation; there is no startup error.',
    },
    {
      q: 'Spring Boot 3 (Spring 6), class-based proxies. Another bean in the same package calls `orders.recalculate()`. What happens?',
      code: `@Service
public class OrderService {
    @Transactional
    void recalculate() { /* package-private */ }
}`,
      options: [
        'It runs in a transaction: Spring 6 honours `@Transactional` on non-private methods of class-based proxies',
        'No transaction: `@Transactional` only works on public methods',
        'Startup fails: transactional methods must be public',
      ],
      answer: 0,
      explain: 'Since Spring 6.0, protected and package-private methods are transactional with class-based proxies. On Spring 5 the same code silently ran without a transaction.',
    },
    {
      q: 'Which fix is usually the cleanest for a self-invoked `@Transactional` method?',
      options: [
        'Move the method into a separate bean and call it through that bean',
        'Make the method `final` so CGLIB treats it specially',
        'Add `@Transactional` to the class instead of the method',
        'Change the propagation to `NESTED`',
      ],
      answer: 0,
      explain: 'A call to another bean goes through that bean\'s proxy, so advice applies. Class-level `@Transactional` and other propagation settings don\'t change the fact that `this` is the target.',
    },
    {
      q: 'Spring Boot 3 defaults. What happens at startup?',
      code: `@Service
public class OrderService {
    @Autowired private OrderService self;

    public void importAll(List<OrderDto> rows) { rows.forEach(self::saveOne); }

    @Transactional public void saveOne(OrderDto row) { }
}`,
      options: [
        'Startup fails with a circular reference error, because Boot 2.6+ disallows circular references by default',
        'It starts and `self` is the proxy, so `saveOne` is transactional',
        'It starts and `self` is the raw target, so nothing changes',
      ],
      answer: 0,
      explain: 'Injecting a bean into itself is a circular reference. Boot sets `spring.main.allow-circular-references=false`; use `@Lazy` on the field or an `ObjectProvider<OrderService>`.',
    },
    {
      q: 'Spring Boot 3 defaults. A controller calls `importAll`. Is `saveOne` transactional?',
      code: `@Service
public class OrderService {
    @Autowired @Lazy private OrderService self;

    public void importAll(List<OrderDto> rows) { rows.forEach(self::saveOne); }

    @Transactional public void saveOne(OrderDto row) { }
}`,
      options: [
        'Yes: `self` is a lazy reference that resolves to the bean\'s proxy',
        'No: `@Lazy` injects the raw target',
        'Startup fails with a circular reference error',
      ],
      answer: 0,
      explain: '`@Lazy` injects a lightweight proxy that looks up the real bean on first use, which avoids the circular reference and routes calls through the transactional proxy.',
    },
    {
      q: 'What happens when `outer()` is called, given only `@EnableTransactionManagement` (no `exposeProxy`)?',
      code: `public void outer() {
    ((OrderService) AopContext.currentProxy()).inner();
}

@Transactional public void inner() { }`,
      options: [
        '`IllegalStateException`: the current proxy is only exposed with `@EnableAspectJAutoProxy(exposeProxy = true)`',
        '`inner()` runs in a transaction',
        '`inner()` runs without a transaction',
      ],
      answer: 0,
      explain: '`AopContext.currentProxy()` reads a thread-local that is set only when `exposeProxy = true`. Without it Spring throws `IllegalStateException`.',
    },
    {
      q: 'A controller calls `sendAll()`. On which thread does each `sendOne` run?',
      code: `@Service
public class MailService {
    public void sendAll(List<String> to) { to.forEach(this::sendOne); }

    @Async public void sendOne(String address) { /* SMTP */ }
}`,
      options: [
        'The controller\'s request thread, one after another',
        'A task-executor thread, in parallel',
        'A new virtual thread per address',
      ],
      answer: 0,
      explain: '`@Async` is applied by a proxy too. The self-call bypasses it, so the method runs synchronously on the caller\'s thread.',
    },
    {
      q: 'What does `findPrice(42)` cost on its second call from a controller?',
      code: `@Service
public class PriceService {
    public Money findPrice(long id) { return lookup(id); }

    @Cacheable("prices")
    public Money lookup(long id) { return repo.queryPrice(id); }
}`,
      options: [
        'A database query every time, because the cache is checked by the proxy and the self-call skips it',
        'A cache hit: `lookup` was cached on the first call',
        'A cache hit, but only on CGLIB proxies',
      ],
      answer: 0,
      explain: 'Cache lookups happen in the proxy\'s `CacheInterceptor`. `findPrice` itself isn\'t cached and its internal call to `lookup` never passes through the proxy.',
    },
    {
      q: 'Does `seed()` run in a transaction during startup?',
      code: `@Service
public class CatalogService {
    @PostConstruct
    public void init() { seed(); }

    @Transactional
    public void seed() { /* insert defaults */ }
}`,
      options: [
        'No: `@PostConstruct` runs on the raw bean before the proxy is created, and the call is a self-call anyway',
        'Yes: `@PostConstruct` runs after the proxy is created',
        'Yes, because init callbacks are always run inside a transaction',
      ],
      answer: 0,
      explain: 'Init callbacks run before `postProcessAfterInitialization` builds the proxy. Use an `ApplicationRunner` or `@EventListener(ApplicationReadyEvent.class)` that calls the bean from outside.',
    },
    {
      q: 'You need a transaction around one block inside a method of the same bean, without creating a new class. Which option does not depend on the proxy at all?',
      options: [
        '`TransactionTemplate.execute` / `executeWithoutResult` around the block',
        'Annotating the block\'s helper method with `@Transactional`',
        'Making the helper method `protected`',
        'Calling the helper with `this.` written explicitly',
      ],
      answer: 0,
      explain: '`TransactionTemplate` opens and commits the transaction in code, much like `ActiveRecord::Base.transaction do ... end`, so self-invocation doesn\'t matter.',
    },
    {
      q: 'Which setup makes `this.saveOne()` transactional without changing the call site?',
      options: [
        'AspectJ mode, `@EnableTransactionManagement(mode = AdviceMode.ASPECTJ)`, with compile-time or load-time weaving',
        'Setting `spring.aop.proxy-target-class=true`',
        'Putting `@Transactional` on the interface instead of the class',
      ],
      answer: 0,
      explain: 'AspectJ weaving puts the transaction code into the class\'s bytecode, so even internal calls are advised. Switching proxy types never helps, since both proxy styles forward to a separate target.',
    },
    {
      q: 'A unit test does `new OrderService(repo).saveOne(row)` and asserts that the row was rolled back on failure. Why is this test misleading?',
      options: [
        'An object created with `new` has no proxy, so no transaction exists; the test does not exercise `@Transactional` at all',
        '`@Transactional` only works in production profiles',
        'Unit tests always roll back, so the assertion is always true',
      ],
      answer: 0,
      explain: 'Advice comes from the container-built proxy. To test transactional behaviour, get the bean from a Spring context, for example in a `@SpringBootTest` or `@DataJpaTest`.',
    },
  ],
}
