import type { Question } from '../../types.ts'

// Quiz questions for spring-core, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'spring-ioc': [
    {
      q: 'Two beans implement `PaymentGateway`, neither is `@Primary`, and the code is compiled with `-parameters`. What happens at startup?',
      code: `@Service class StripeGateway implements PaymentGateway { }
@Service class PaypalGateway implements PaymentGateway { }

@Service
class CheckoutService {
    CheckoutService(PaymentGateway gateway) { }
}`,
      options: [
        'Startup fails: `NoUniqueBeanDefinitionException` (wrapped in `UnsatisfiedDependencyException`)',
        'The first bean found by the classpath scan is injected',
        '`gateway` is `null` because the dependency is ambiguous',
        'Spring injects a proxy that picks a gateway on each call',
      ],
      answer: 0,
      explain: 'Resolution is by type, and two beans match. The parameter name `gateway` matches neither bean name (`stripeGateway`, `paypalGateway`), so Spring cannot choose and refuses to start.',
    },
    {
      q: 'Same two gateways, now with `@Primary` on `StripeGateway`. What does `CheckoutService` receive?',
      code: `@Service @Primary class StripeGateway implements PaymentGateway { }
@Service class PaypalGateway implements PaymentGateway { }

@Service
class CheckoutService {
    CheckoutService(PaymentGateway gateway) { }
}`,
      options: [
        'The `StripeGateway` bean',
        'The `PaypalGateway` bean',
        'A `List` with both beans',
        'Startup still fails: `@Primary` only applies to `@Bean` methods',
      ],
      answer: 0,
      explain: '`@Primary` marks the default candidate when several beans match a single-valued injection point. It works on `@Component` classes and `@Bean` methods alike.',
    },
    {
      q: 'What does `refunds.order()` return?',
      code: `@Component @Order(2) class StripeGateway implements PaymentGateway { }
@Component @Order(1) class PaypalGateway implements PaymentGateway { }

@Service
class RefundService {
    private final List<PaymentGateway> all;
    RefundService(List<PaymentGateway> all) { this.all = all; }
    List<String> order() {
        return all.stream().map(g -> g.getClass().getSimpleName()).toList();
    }
}`,
      options: [
        '[PaypalGateway, StripeGateway]',
        '[StripeGateway, PaypalGateway]',
        'Startup fails with `NoUniqueBeanDefinitionException`',
        'An empty list: collections must be declared as `@Bean`s',
      ],
      answer: 0,
      explain: 'A `List<T>` injection point receives every bean of type `T`, sorted by `@Order` or `Ordered` (lower value first). Ambiguity is only a problem for single-valued injection points.',
    },
    {
      q: 'What does the constructor print when Spring creates `ReportService`?',
      code: `@Service
class ReportService {
    @Autowired
    private InvoiceRepository invoices;

    ReportService() {
        System.out.println("repo = " + invoices);
    }
}`,
      options: [
        '`repo = null`',
        '`repo = ` followed by the repository bean',
        'Startup fails: `@Autowired` fields need a setter',
        'It does not compile',
      ],
      answer: 0,
      explain: 'Spring has to construct the object before it can set its fields, so field injection happens after the constructor returns. Use constructor injection if you need the dependency there.',
    },
    {
      q: 'What happens when the context starts?',
      code: `@Service
class OrderService {
    OrderService(InvoiceService invoices) { }
}

@Service
class InvoiceService {
    InvoiceService(OrderService orders) { }
}`,
      options: [
        'Startup fails; the root cause is `BeanCurrentlyInCreationException`',
        'Spring injects an early reference to break the cycle, and both beans are created',
        'Both constructors receive `null`',
        'It works only if one class is marked `@Lazy` at class level',
      ],
      answer: 0,
      explain: 'Neither object can be constructed before the other exists, and an early reference only exists after a constructor has run. Field or setter injection can be resolved this way in plain Spring; constructor cycles cannot. `@Lazy` on one constructor *parameter* breaks the cycle with a proxy.',
    },
    {
      q: 'Spring Boot 3 app with default settings. What happens at startup?',
      code: `@Service
class OrderService {
    @Autowired InvoiceService invoices;
}

@Service
class InvoiceService {
    @Autowired OrderService orders;
}`,
      options: [
        'Startup fails: Boot disallows circular references by default',
        'It starts: field injection always resolves cycles',
        'It starts, but one of the fields is `null`',
        'Compile error: circular class references',
      ],
      answer: 0,
      explain: 'Since Boot 2.6, `spring.main.allow-circular-references` defaults to `false`. A plain `AnnotationConfigApplicationContext` would resolve this field cycle with an early reference.',
    },
    {
      q: 'Why does this class need no `@Autowired` on its constructor?',
      code: `@Service
class CheckoutService {
    private final PaymentGateway gateway;
    CheckoutService(PaymentGateway gateway) { this.gateway = gateway; }
}`,
      options: [
        'Since Spring 4.3, a class with a single constructor has it autowired automatically',
        'Spring always uses the constructor with the most parameters',
        'The `final` field tells Spring to inject it',
        'It does need `@Autowired`; without it Spring calls a no-arg constructor and fails',
      ],
      answer: 0,
      explain: 'With exactly one constructor there is nothing to choose, so Spring uses it. With several constructors, mark the one to use with `@Autowired`.',
    },
    {
      q: 'What is "inverted" in Inversion of Control?',
      options: [
        'Who creates and wires the objects: the container, not the class that uses them',
        'The call order: callees run before callers',
        'The dependency direction: interfaces depend on their implementations',
        'Control flow: the framework runs code in reverse dependency order',
      ],
      answer: 0,
      explain: 'Instead of a class building or looking up its collaborators, it declares them and the framework supplies them. DI is the usual way to do that.',
    },
    {
      q: 'A controller does this. What happens on `create()`?',
      code: `@RestController
class OrderController {
    @PostMapping("/orders")
    Order create(@RequestBody OrderRequest req) {
        OrderService svc = new OrderService();   // has @Autowired fields
        return svc.place(req);
    }
}`,
      options: [
        '`svc`\'s `@Autowired` fields are `null`, so `place` likely throws `NullPointerException`',
        'Spring intercepts `new` and injects the fields',
        'It works but creates a second singleton',
        'Compile error: `@Service` classes cannot be instantiated',
      ],
      answer: 0,
      explain: 'Spring only wires objects it creates. `new` gives an unmanaged object, without injection and without proxies such as `@Transactional`. Inject `OrderService` into the controller instead.',
    },
    {
      q: 'Which bean does `ExportService` receive?',
      code: `@Repository("jdbcRepo") class JdbcOrderRepo implements OrderRepo { }
@Repository("memRepo") @Primary class InMemoryOrderRepo implements OrderRepo { }

@Service
class ExportService {
    ExportService(@Qualifier("jdbcRepo") OrderRepo repo) { }
}`,
      options: [
        '`JdbcOrderRepo`: the qualifier narrows candidates before `@Primary` is considered',
        '`InMemoryOrderRepo`: `@Primary` always wins',
        'Startup fails: `@Primary` and `@Qualifier` conflict',
        'A list containing both repositories',
      ],
      answer: 0,
      explain: '`@Qualifier` filters the candidate set to beans with that qualifier or name. Only `jdbcRepo` is left, so `@Primary` never comes into play.',
    },
    {
      q: 'A notification sender is only present in some deployments. Which injection works when no such bean exists?',
      options: [
        '`ObjectProvider<SmsSender>` and calling `getIfAvailable()`',
        'A plain `SmsSender` constructor parameter; Spring passes `null`',
        '`@Qualifier("optional") SmsSender sender`',
        '`@Lazy SmsSender sender` on a constructor parameter',
      ],
      answer: 0,
      explain: '`ObjectProvider` (or `Optional<SmsSender>`, or `@Autowired(required = false)`) tolerates a missing bean. A plain parameter fails with `NoSuchBeanDefinitionException`, and `@Lazy` only defers the failure to the first call.',
    },
    {
      q: 'What does `ApplicationContext` add over a bare `BeanFactory`?',
      options: [
        'Events, message sources, resource loading, the `Environment`, automatic post-processor registration and eager singleton creation',
        'Dependency injection, which a `BeanFactory` cannot do',
        'Support for prototype scope',
        'Thread safety for singleton beans',
      ],
      answer: 0,
      explain: 'A `BeanFactory` already does DI and scopes, creating beans when they are requested. The `ApplicationContext` builds on it with application-level services and creates singletons at `refresh()`.',
    },
    {
      q: '`@SpringBootApplication` is on `com.shop.app.ShopApplication`. `BillingService` is annotated `@Service` in `com.shop.billing`. What happens when `OrderService` injects it?',
      options: [
        'Startup fails with `NoSuchBeanDefinitionException`: `com.shop.billing` is not under the scanned package',
        'It is injected: component scanning covers the whole classpath',
        'It is injected lazily on first use',
        '`OrderService` gets `null`',
      ],
      answer: 0,
      explain: 'Component scanning starts at the package of the `@SpringBootApplication` class and includes only its sub-packages. Move the main class up to `com.shop`, or add `scanBasePackages`.',
    },
    {
      q: 'Two `Notifier` beans exist, none `@Primary`. The build passes `-parameters` (as Boot\'s plugins do). Which bean is injected?',
      code: `@Component("emailNotifier") class EmailNotifier implements Notifier { }
@Component("smsNotifier") class SmsNotifier implements Notifier { }

@Service
class AlertService {
    AlertService(Notifier smsNotifier) { }
}`,
      options: [
        '`SmsNotifier`: the parameter name matches a bean name',
        '`EmailNotifier`: it is registered first',
        'Startup fails with `NoUniqueBeanDefinitionException`',
        'A composite `Notifier` that calls both',
      ],
      answer: 0,
      explain: 'When type and qualifiers leave several candidates and none is primary, Spring falls back to matching the parameter name to a bean name. Since Spring 6.1 this needs `-parameters`; without it you get `NoUniqueBeanDefinitionException`.',
    },
    {
      q: 'What is the strongest reason to prefer constructor injection over `@Autowired` fields?',
      options: [
        'The object can never exist half-wired: dependencies are `final`, visible in the signature, and tests can just call `new`',
        'Constructor injection is faster at runtime',
        'Field injection does not work with interfaces',
        'Only constructor injection supports `@Qualifier`',
      ],
      answer: 0,
      explain: 'Field injection works, but it hides dependencies, prevents `final`, and needs reflection or a container in tests. Performance is not the issue, and `@Qualifier` works on fields too.',
    },
  ],
  'spring-bean-lifecycle': [
    {
      q: 'In what order are the lines printed when the context starts?',
      code: `@Component
class Probe implements BeanNameAware, InitializingBean {
    @Autowired Clock clock;
    Probe() { System.out.println("A constructor"); }
    public void setBeanName(String n) { System.out.println("B aware"); }
    @PostConstruct void init() { System.out.println("C postConstruct"); }
    public void afterPropertiesSet() { System.out.println("D afterPropertiesSet"); }
}`,
      options: ['A, B, C, D', 'A, C, B, D', 'A, D, C, B', 'B, A, C, D'],
      answer: 0,
      explain: 'Construct, inject, `Aware` callbacks, then `@PostConstruct` (run by a BeanPostProcessor before initialization), then `afterPropertiesSet`.',
    },
    {
      q: 'What does this print?',
      code: `@Component @Scope("prototype") class Cart { }

@Component class CartHolder {
    @Autowired Cart cart;
}

// later
var h1 = ctx.getBean(CartHolder.class);
var h2 = ctx.getBean(CartHolder.class);
System.out.println(h1.cart == h2.cart);`,
      options: ['true', 'false', 'It throws: prototypes cannot be injected into singletons', 'It depends on the thread'],
      answer: 0,
      explain: '`CartHolder` is a singleton, so `h1 == h2`, and its field was injected once, at creation. The prototype was asked for once and is now effectively a singleton too.',
    },
    {
      q: 'What does this print?',
      code: `@Component @Scope("prototype") class Cart { }

@Component class CartHolder {
    @Autowired ObjectProvider<Cart> carts;
}

var h = ctx.getBean(CartHolder.class);
System.out.println(h.carts.getObject() == h.carts.getObject());`,
      options: ['false', 'true', 'It throws `NoUniqueBeanDefinitionException`', 'It does not compile: `ObjectProvider` needs a qualifier'],
      answer: 0,
      explain: 'Each `getObject()` call asks the container again, and for a prototype that means a new instance every time.',
    },
    {
      q: 'The app fetched three `Cart` instances, then calls `ctx.close()`. How many times is `bye` printed?',
      code: `@Component
@Scope("prototype")
class Cart {
    @PreDestroy
    void cleanup() { System.out.println("bye"); }
}`,
      options: ['0', '1', '3', 'Once per thread that fetched a cart'],
      answer: 0,
      explain: 'Spring does not keep track of prototype instances after handing them out, so it never calls their destroy callbacks. The caller owns their cleanup.',
    },
    {
      q: 'In what order do these run on `ctx.close()`?',
      code: `@Component
class Pool implements DisposableBean {
    @PreDestroy void drain() { System.out.println("A drain"); }
    public void destroy() { System.out.println("B destroy"); }
}`,
      options: ['A then B', 'B then A', 'Only B: `@PreDestroy` is ignored when `DisposableBean` is implemented', 'A and B in parallel'],
      answer: 0,
      explain: 'Destruction mirrors initialization: the annotation callback (`@PreDestroy`) runs first, then `DisposableBean.destroy()`, then any configured destroy-method.',
    },
    {
      q: 'At which lifecycle step does Spring usually replace a bean with an AOP proxy (for `@Transactional`, `@Async`, etc.)?',
      options: [
        '`BeanPostProcessor.postProcessAfterInitialization`, after init callbacks',
        'Before the constructor runs',
        'During `BeanFactoryPostProcessor` processing of bean definitions',
        'On the first method call, lazily',
      ],
      answer: 0,
      explain: 'The auto-proxy creator is a BeanPostProcessor that wraps the fully initialized bean. Other beans receive the proxy, while `@PostConstruct` ran earlier on the raw object.',
    },
    {
      q: 'Two requests hit this endpoint at the same time. What is true?',
      code: `@Service
class VisitCounter {
    private int count;
    int hit() { return ++count; }
}`,
      options: [
        'Both threads share one instance, so `++count` races and updates can be lost',
        'Each request gets its own `VisitCounter`, so there is no race',
        'Spring synchronizes singleton methods automatically',
        'The second request waits until the first one finishes',
      ],
      answer: 0,
      explain: 'A singleton is one object shared by every thread. Spring adds no locking, so mutable fields need `AtomicInteger`, locking, or no state at all.',
    },
    {
      q: 'What does this print?',
      code: `@Configuration
class MailConfig {
    @Bean Mailer primaryMailer() { return new Mailer(); }
    @Bean Mailer backupMailer()  { return new Mailer(); }
}

var a = ctx.getBean("primaryMailer");
var b = ctx.getBean("backupMailer");
System.out.println(a == b);`,
      options: ['false', 'true', 'It throws `NoUniqueBeanDefinitionException`', 'It does not compile'],
      answer: 0,
      explain: 'Singleton means one instance per *bean definition*, not per class. Two `@Bean` methods are two definitions, so two instances. Lookup by name is not ambiguous.',
    },
    {
      q: 'In a web app, a singleton injects this bean. What happens at startup?',
      code: `@Component
@Scope("request")              // no proxyMode
class RequestContext { String tenantId; }

@Service
class TenantService {
    TenantService(RequestContext ctx) { }
}`,
      options: [
        'Startup fails: no request is active when the singleton is created',
        'Spring injects a proxy automatically',
        'The bean from the first request is injected and reused',
        '`ctx` is `null` until the first request arrives',
      ],
      answer: 0,
      explain: 'Creating `TenantService` at startup asks the request scope for an instance, and there is no request yet ("Scope \'request\' is not active"). Use `@RequestScope` or `proxyMode = TARGET_CLASS` so a proxy is injected.',
    },
    {
      q: 'How does `@RequestScope` differ from `@Scope("request")`?',
      options: [
        'It defaults to `proxyMode = TARGET_CLASS`, so the bean can be injected into singletons',
        'It creates one instance per thread instead of per request',
        'It works outside web applications too',
        'There is no difference; it is only an alias',
      ],
      answer: 0,
      explain: '`@RequestScope` is a composed annotation for `@Scope("request")` with a class-based scoped proxy turned on. The same is true for `@SessionScope`.',
    },
    {
      q: 'What is the difference between a `BeanFactoryPostProcessor` and a `BeanPostProcessor`?',
      options: [
        'A BFPP edits bean definitions before beans exist; a BPP processes each bean instance around initialization',
        'A BFPP runs on shutdown; a BPP runs on startup',
        'A BFPP applies to prototypes only; a BPP to singletons only',
        'They are two names for the same extension point',
      ],
      answer: 0,
      explain: 'Placeholder resolution and `@Configuration` parsing are BFPP work done on definitions. `@Autowired` injection, `@PostConstruct` and proxy creation are BPP work done on instances.',
    },
    {
      q: 'What does this print?',
      code: `@Component @Scope("prototype") class Job { }

@Component
abstract class JobRunner {
    @Lookup abstract Job newJob();
}

var r = ctx.getBean(JobRunner.class);
System.out.println(r.newJob() == r.newJob());`,
      options: ['false', 'true', 'It throws: abstract classes cannot be beans', 'It returns `null` twice, so `true`'],
      answer: 0,
      explain: 'Spring generates a subclass that implements a `@Lookup` method as `getBean(Job.class)`. Each call returns a new prototype, and the abstract class becomes a concrete bean.',
    },
    {
      q: 'What does `@Lazy` on a `@Component` singleton class change?',
      options: [
        'The bean is created the first time it is requested or injected, not at `refresh()`',
        'It becomes a prototype',
        'Its `@PostConstruct` runs in a background thread',
        'Its dependencies are injected on first method call',
      ],
      answer: 0,
      explain: 'Singletons are normally created eagerly at startup. `@Lazy` defers creation, but if an eagerly created bean injects it directly, that injection still creates it at startup.',
    },
    {
      q: 'This bean has no destroy configuration. What happens on `ctx.close()`?',
      code: `@Configuration
class DbConfig {
    @Bean
    HikariDataSource dataSource() {   // has a public close() method
        return new HikariDataSource();
    }
}`,
      options: [
        'Spring calls `close()`: `@Bean` infers a public no-arg `close` or `shutdown` method',
        'Nothing: destroy methods must be declared explicitly',
        'Spring calls `finalize()`',
        'Only beans implementing `DisposableBean` are cleaned up',
      ],
      answer: 0,
      explain: '`@Bean(destroyMethod)` defaults to "(inferred)", which finds a public no-arg `close()` or `shutdown()` method. Set `destroyMethod = ""` to turn it off.',
    },
    {
      q: 'What happens when the context starts?',
      code: `@Component
class RateCache {
    @PostConstruct
    void load() {
        throw new IllegalStateException("rates service down");
    }
}`,
      options: [
        'Bean creation fails, so `refresh()` fails and the application does not start',
        'Spring logs the error and the bean is ready without data',
        'Spring retries `load()` on the first method call',
        'The bean is skipped and the other beans start normally',
      ],
      answer: 0,
      explain: 'An exception in an init callback becomes a `BeanCreationException`, and a failed singleton aborts the whole refresh. Do risky warm-up work defensively, or after startup.',
    },
  ],
  'spring-config-profiles': [
    {
      q: 'What does `ctx.getBean("check")` return?',
      code: `@Configuration
class AppConfig {
    @Bean PaymentClient client() { return new PaymentClient(); }
    @Bean String check() { return String.valueOf(client() == client()); }
}`,
      options: [
        '"true"',
        '"false"',
        'It throws: `@Bean` methods cannot call each other',
        'It depends on bean creation order',
      ],
      answer: 0,
      explain: 'The `@Configuration` class is a CGLIB subclass. Its override of `client()` returns the existing singleton instead of running the method body again.',
    },
    {
      q: 'Now with `proxyBeanMethods = false`. What does `ctx.getBean("check")` return?',
      code: `@Configuration(proxyBeanMethods = false)
class AppConfig {
    @Bean PaymentClient client() { return new PaymentClient(); }
    @Bean String check() { return String.valueOf(client() == client()); }
}`,
      options: [
        '"false"',
        '"true"',
        'Startup fails: lite mode forbids calling `@Bean` methods',
        'It returns `null`',
      ],
      answer: 0,
      explain: 'Without the proxy, `client()` is an ordinary Java call that builds a new, unmanaged object each time. In lite mode, take `PaymentClient client` as a `@Bean` method parameter instead.',
    },
    {
      q: '`orders.retry.max-attempts` is not defined anywhere. What is injected?',
      code: `@Service
class RetryPolicy {
    @Value("\${orders.retry.max-attempts:3}")
    int maxAttempts;
}`,
      options: ['3', '0', 'Startup fails: property not found', '`null`'],
      answer: 0,
      explain: 'The part after `:` is the default used when the key is missing. It is converted to the field type, here `int`.',
    },
    {
      q: 'Spring Boot 3 app; `payments.api-key` is defined nowhere. What happens?',
      code: `@Service
class PaymentClient {
    @Value("\${payments.api-key}")
    String apiKey;
}`,
      options: [
        'Startup fails with "Could not resolve placeholder \'payments.api-key\'"',
        '`apiKey` is `null`',
        '`apiKey` is the literal `"${payments.api-key}"`',
        '`apiKey` is an empty string',
      ],
      answer: 0,
      explain: 'Boot registers a `PropertySourcesPlaceholderConfigurer`, which fails on unresolved placeholders. Add a default (`:`) if the property is optional.',
    },
    {
      q: 'Plain Spring (no Boot): `new AnnotationConfigApplicationContext(Probe.class)`, with no `PropertySourcesPlaceholderConfigurer` registered and no `app.region` property. What is printed?',
      code: `@Component
class Probe {
    @Value("\${app.region}") String region;
    @PostConstruct void show() { System.out.println(region); }
}`,
      options: [
        '${app.region}',
        'null',
        'Nothing: startup fails with "Could not resolve placeholder"',
        'An empty line',
      ],
      answer: 0,
      explain: 'Without a placeholder configurer, the context falls back to a lenient resolver that leaves unknown placeholders as they are. Boot, or a `static` `PropertySourcesPlaceholderConfigurer` bean, makes it strict.',
    },
    {
      q: 'No profile is activated. Which `Mailer` is injected?',
      code: `@Component @Profile("prod")
class SmtpMailer implements Mailer { }

@Component @Profile("!prod")
class LogMailer implements Mailer { }`,
      options: [
        '`LogMailer`',
        '`SmtpMailer`',
        'Startup fails with `NoUniqueBeanDefinitionException`',
        'Startup fails with `NoSuchBeanDefinitionException`',
      ],
      answer: 0,
      explain: 'With no active profile, `prod` is not active, so `!prod` matches and only `LogMailer` is registered. The `SmtpMailer` definition is skipped entirely.',
    },
    {
      q: 'The `prod` profile is active. Is `SeedData` registered?',
      code: `@Component
@Profile("default")
class SeedData { }`,
      options: [
        'No: `default` is active only when no other profile is active',
        'Yes: the `default` profile is always active',
        'Yes: `@Profile("default")` is the same as no `@Profile`',
        'Startup fails: `default` is a reserved name',
      ],
      answer: 0,
      explain: 'The default profile stands in only while no profile is active. Activating `prod` turns it off, so beans marked `@Profile("default")` are not registered.',
    },
    {
      q: 'Spring Boot, active profile `prod`. `application.properties` has `server.port=8080`, `application-prod.properties` has `server.port=9090`, and the environment variable `SERVER_PORT=7070` is set. Which port is used?',
      options: ['7070', '9090', '8080', 'Startup fails: conflicting values'],
      answer: 0,
      explain: 'OS environment variables rank above every `application*.properties` file. Without the variable, the profile-specific file would win with 9090.',
    },
    {
      q: 'Spring Boot. `application.properties` has `orders.retry.max-attempts=3`, and the app starts with the line below. What value is bound?',
      code: `java -jar shop.jar --orders.retry.max-attempts=5`,
      options: ['5', '3', 'Startup fails: duplicate property', '8'],
      answer: 0,
      explain: 'Command-line arguments are the highest-priority source in a running Boot app (only test-specific property sources rank higher).',
    },
    {
      q: 'When should you choose `@ConfigurationProperties` over `@Value`?',
      options: [
        'To bind a group of related settings into one typed, validated object with relaxed binding',
        'Only when the property contains a SpEL expression',
        'Only for properties that change at runtime without a restart',
        'For single values; `@Value` is for groups',
      ],
      answer: 0,
      explain: '`@ConfigurationProperties` binds a whole prefix, converts types such as `Duration`, supports `@Validated`, and gives IDE metadata. SpEL works only with `@Value`, and neither re-binds at runtime by default.',
    },
    {
      q: 'Spring Boot 3 with `@ConfigurationPropertiesScan`, and `orders.retry.backoff=30s`. What is `backoff()`?',
      code: `@ConfigurationProperties("orders.retry")
record RetryProperties(int maxAttempts, Duration backoff) { }`,
      options: [
        '`Duration.ofSeconds(30)`',
        '`Duration.ofMillis(30)`',
        'Binding fails: `Duration` needs a number of milliseconds',
        '`null`: records need `@ConstructorBinding`',
      ],
      answer: 0,
      explain: 'Boot converts strings like `30s`, `200ms` or `5m` to `Duration` (a bare number means milliseconds). In Boot 3 a record with one constructor binds without `@ConstructorBinding`; Boot 2.x needed it.',
    },
    {
      q: 'Plain Spring. The JVM runs with `-Dapp.name=fromSys`. What does this print?',
      code: `var ctx = new AnnotationConfigApplicationContext();
ctx.getEnvironment().getPropertySources()
   .addLast(new MapPropertySource("mine", Map.of("app.name", "fromMap")));
ctx.refresh();
System.out.println(ctx.getEnvironment().getProperty("app.name"));`,
      options: ['fromSys', 'fromMap', 'null', 'It throws: duplicate property'],
      answer: 0,
      explain: 'Property sources are searched in order, and the first match wins. `addLast` puts the map after system properties and environment variables. `addFirst` would make it win.',
    },
    {
      q: 'Why should a `@Bean` method returning a `PropertySourcesPlaceholderConfigurer` be `static`?',
      options: [
        'A non-static one forces the configuration class to be created early, before its own `@Value` and `@Autowired` are processed',
        'Static methods are the only ones Spring can proxy',
        'Otherwise a new configurer is created for every bean',
        'It is required by the Java compiler for generic return types',
      ],
      answer: 0,
      explain: 'BeanFactoryPostProcessors run before normal beans exist. A static method can be called without an instance of the configuration class, so that class is still created and processed normally later.',
    },
    {
      q: 'Which is the Spring equivalent of starting a Rails app with `RAILS_ENV=production`?',
      options: [
        'Setting `SPRING_PROFILES_ACTIVE=prod` (or `--spring.profiles.active=prod`)',
        'Annotating the main class with `@Profile("prod")`',
        'Renaming `application.properties` to `production.properties`',
        'Setting `-Denv=prod`',
      ],
      answer: 0,
      explain: 'Profiles are activated through the `spring.profiles.active` property, which the environment variable maps to. `@Profile` marks which beans belong to a profile; it does not activate one.',
    },
    {
      q: 'The only active profile is `us`. Is `TaxCalculator` registered?',
      code: `@Component
@Profile({"eu", "us"})
class TaxCalculator { }`,
      options: [
        'Yes: several values in `@Profile` mean any of them',
        'No: all listed profiles must be active',
        'Startup fails: only one profile is allowed in `@Profile`',
        'Only if `eu` is also on the classpath',
      ],
      answer: 0,
      explain: 'A list in `@Profile` is a logical OR. To require both, write the expression `@Profile("eu & us")`.',
    },
  ],
}
