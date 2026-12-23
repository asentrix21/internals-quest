## The idea

Two questions shape every Spring app: *which beans exist* and *which values they get*. Java configuration (`@Configuration` + `@Bean`) answers the first in code. The `Environment` answers the second. It is one place to read properties from files, environment variables, system properties and command-line arguments. **Profiles** combine the two: a bean or a properties file applies only when a named profile such as `prod` is active.

## How it works inside

**`@Configuration` classes are proxied.** By default (`proxyBeanMethods = true`) Spring generates a CGLIB subclass of your configuration class. When one `@Bean` method calls another, the subclass intercepts the call and returns the existing singleton from the container instead of running the method again.

```text
@Bean orderService() { return new OrderService(paymentClient()); }
                                               │
                    CGLIB override of paymentClient():
                    bean exists? ── yes ─▶ return the cached singleton
                                 └─ no ──▶ call the real method, register the result
```

With `@Configuration(proxyBeanMethods = false)`, or `@Bean` methods on a plain `@Component` ("lite mode"), there is no subclass. Calling `paymentClient()` is an ordinary Java call and builds a new, unmanaged object each time. Lite mode starts faster (Boot's own auto-configurations use it), but you must then wire beans through method *parameters*, not method calls.

**The `Environment` is an ordered list of `PropertySource`s.** `getProperty("app.name")` walks the list and returns the first match. In a plain Spring context, JVM system properties come before OS environment variables, and sources you add yourself (for example with `@PropertySource`) come after both. Spring Boot adds more sources. Its order, highest priority first, is:

```text
1. command-line args          --orders.retry.max-attempts=5
2. JVM system properties      -Dorders.retry.max-attempts=5
3. OS environment variables   ORDERS_RETRY_MAXATTEMPTS=5   (relaxed binding)
4. application-{profile}.properties / .yml   (profile-specific wins over plain)
5. application.properties / .yml
6. @PropertySource on @Configuration classes, then defaults
```

**Placeholders.** `@Value("${orders.retry.max-attempts:3}")` is resolved when the bean is created. The part after `:` is the default. In Spring Boot, or whenever a `PropertySourcesPlaceholderConfigurer` is registered, a missing key with no default fails startup with "Could not resolve placeholder". A bare `AnnotationConfigApplicationContext` without that configurer is lenient and injects the literal string `${...}`.

**Profiles** are checked while bean definitions are being *registered*. A class or `@Bean` method whose `@Profile` does not match never becomes a bean definition at all. `@Profile` accepts expressions: `"prod"`, `"!prod"`, `"prod & eu"`, and `{"eu", "us"}`, which means either. If no profile is active, the `default` profile is active.

## Code you will write

```java
@Configuration
class PaymentConfig {

    @Bean
    PaymentClient paymentClient(@Value("${payments.base-url}") String baseUrl) {
        return new PaymentClient(baseUrl);
    }

    @Bean
    @Profile("!prod")                         // dev, test, default
    Mailer logMailer() { return new LogMailer(); }

    @Bean
    @Profile("prod")
    Mailer smtpMailer(MailProperties props) { return new SmtpMailer(props.host()); }
}

// Spring Boot: type-safe binding of a whole prefix
@ConfigurationProperties("orders.retry")
record RetryProperties(int maxAttempts, Duration backoff) {}
// orders.retry.max-attempts=5
// orders.retry.backoff=200ms     -> Duration.ofMillis(200)

@SpringBootApplication
@ConfigurationPropertiesScan                  // registers RetryProperties as a bean
class ShopApplication { }
```

Activate a profile with `SPRING_PROFILES_ACTIVE=prod`, `--spring.profiles.active=prod`, or `@ActiveProfiles("test")` in a test. In Boot 2.x a record or immutable class needed `@ConstructorBinding`. In Boot 3 a single constructor is enough.

## Coming from Rails

| Rails | Spring |
|---|---|
| `RAILS_ENV=production` | `SPRING_PROFILES_ACTIVE=prod` |
| `config/environments/production.rb` | `application-prod.properties` + `@Profile("prod")` beans |
| `config/application.rb` | `application.properties` + `@Configuration` classes |
| `ENV.fetch("RETRY", 3)` | `@Value("${orders.retry.max-attempts:3}")` |
| `config_for(:payments)` / `Rails.application.credentials` | `@ConfigurationProperties("payments")` |
| Initializers in `config/initializers` | `@Bean` methods |

Where the analogy breaks: Rails has exactly one environment at a time. Spring can have *several* active profiles at once (`prod,eu`), and a profile can switch whole beans on or off, not just values. Also, Rails reads `ENV` when your code runs, but Spring binds `@Value` once, at bean creation. Changing an environment variable later has no effect until restart.

## Gotchas

- **Calling `@Bean` methods in lite mode.** With `proxyBeanMethods = false`, `paymentClient()` inside another `@Bean` method creates a second, unmanaged instance. Take the bean as a method parameter instead.
- **`@Value` in a constructor of a plain `new` object.** Nothing resolves it. Only beans get placeholders.
- **A `BeanFactoryPostProcessor` declared as a non-static `@Bean`.** To call the method, Spring must create the configuration class early, before `@Autowired` and `@Value` on that class are processed. Declare such `@Bean` methods `static`.
- **Typos in property names** silently fall back to the `:default`. `@ConfigurationProperties` with `@Validated` catches more of these.
- **`@Profile("default")`** is active *only* when no other profile is. Activating `prod` removes those beans.
- **Secrets in `application.properties`** end up in git. Put them in environment variables or a secret store; they win by precedence anyway.

## Interview questions

- **What does `proxyBeanMethods` change?** With `true` (the default for `@Configuration`), inter-`@Bean` method calls are intercepted by a CGLIB subclass and return the container's singleton. With `false` they are plain Java calls that create new objects, but startup is cheaper.
- **`@Value` vs `@ConfigurationProperties`?** `@Value` injects one placeholder or SpEL expression. `@ConfigurationProperties` binds a whole prefix into a typed object, with relaxed binding, type conversion (`Duration`, `DataSize`), validation and IDE metadata.
- **In Boot, what overrides `application.properties`?** Profile-specific files, OS environment variables, JVM system properties and command-line arguments, in increasing order of priority.
- **What happens to a `@Profile("prod")` bean when `prod` is not active?** Its definition is never registered. Injecting it fails with `NoSuchBeanDefinitionException` unless the dependency is optional.
- **How do you have different beans in tests?** Use `@ActiveProfiles("test")` with profile-specific beans, or override single beans in the test (for example with `@MockitoBean` or `@TestConfiguration`).

## Try it

Create a `@Configuration` class with a `@Bean Clock clock()` method and a `@Bean Greeter greeter()` method that calls `clock()`. Print `ctx.getBean(Clock.class) == ctx.getBean(Greeter.class).clock()`. Then add `proxyBeanMethods = false` and run it again. Next, add two `Mailer` beans with `@Profile("prod")` and `@Profile("!prod")`, and activate `prod` with `ctx.getEnvironment().setActiveProfiles("prod")` before `refresh()`. Which `Mailer` do you get with and without the call?
