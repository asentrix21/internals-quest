## The idea

Two Boot features decide most of what your app does at startup:

- **Starters** decide *what is on the classpath*. A starter such as `spring-boot-starter-web` is a dependency descriptor (a POM with almost no code) that pulls in a tested set of libraries: Spring MVC, embedded Tomcat, Jackson, logging. Putting those classes on the classpath is what flips the `@ConditionalOnClass` checks from the previous level.
- **Externalized configuration** decides *how those beans are set up*. Boot collects properties from a dozen sources into one `Environment`, ranks them, and binds them to typed objects with `@ConfigurationProperties`.

The *spring-core* module covered `@Value` and plain profiles. This level covers where values come from, which one wins, and how to bind a whole group of them safely.

## How it works inside

**Starters and versions.** Your build imports the `spring-boot-dependencies` BOM (directly or through `spring-boot-starter-parent`), which pins versions for hundreds of libraries. Starters then declare dependencies without versions. Official starters are named `spring-boot-starter-*`; third-party ones use `acme-spring-boot-starter`. A custom starter is usually two modules: an `-autoconfigure` jar with the `@AutoConfiguration` classes and a starter POM that depends on it plus the libraries.

**Property sources.** At startup `SpringApplication` builds a `ConfigurableEnvironment` holding an ordered list of `PropertySource`s. A lookup walks the list and the first source that has the key wins. The common ones, from **lowest to highest** priority:

```text
 1. SpringApplication.setDefaultProperties(...)
 2. @PropertySource on @Configuration classes
 3. Config data files (application.properties / .yml)
 4. random.* values
 5. OS environment variables            SERVER_PORT=8081
 6. Java system properties              -Dserver.port=8082
 7. SPRING_APPLICATION_JSON
 8. Command-line arguments              --server.port=8083
 9. Test-only: @SpringBootTest(properties), @DynamicPropertySource, @TestPropertySource
```

Within config data, later entries override earlier ones:

```text
application.properties            inside the jar
application-{profile}.properties  inside the jar
application.properties            next to the jar (./ or ./config/)
application-{profile}.properties  next to the jar
```

If `application.properties` and `application.yml` sit in the same location, `.properties` wins.

**Relaxed binding.** `@ConfigurationProperties` matches names loosely. `app.retry.max-attempts` (kebab case, the canonical form) also binds from `app.retry.maxAttempts`, `app.retry.max_attempts`, or the environment variable `APP_RETRY_MAXATTEMPTS`. For environment variables, the rule is: replace dots with underscores, remove dashes, and use upper case.

**Binding.** `ConfigurationPropertiesBindingPostProcessor` uses the `Binder` to convert strings into the target types: numbers, enums, lists, maps, nested objects, `Duration` (`30s`, `500ms`; a bare number means milliseconds) and `DataSize` (`10MB`). Records and classes with a single constructor bind through that constructor in Boot 3. Boot 2.x needed `@ConstructorBinding` for that.

## Code you will write

```java
@ConfigurationProperties(prefix = "payments.gateway")
@Validated
public record GatewayProperties(
        @NotNull URI baseUrl,
        @DefaultValue("3") @Min(1) int maxAttempts,
        @DefaultValue("2s") Duration timeout,
        Map<String, String> headers) {
}

@SpringBootApplication
@ConfigurationPropertiesScan            // or @EnableConfigurationProperties(GatewayProperties.class)
public class PaymentsApplication { }

@Service
class GatewayClient {
    private final GatewayProperties props;
    GatewayClient(GatewayProperties props) { this.props = props; }
}
```

```text
# application.properties
payments.gateway.base-url=https://gateway.example.com
payments.gateway.timeout=750ms
payments.gateway.headers.x-client=billing
```

In production you override a single value without rebuilding: `PAYMENTS_GATEWAY_TIMEOUT=5s` as an environment variable or `--payments.gateway.timeout=5s` on the command line. With `spring-boot-starter-validation` on the classpath, a missing `base-url` stops startup with a clear binding error instead of a `NullPointerException` at the first payment.

Add `spring-boot-configuration-processor` as an annotation processor and your IDE autocompletes `payments.gateway.*` from generated metadata.

## Coming from Rails

| Rails | Spring Boot |
|---|---|
| Gemfile + a meta-gem like `rails` | Starter dependency + Boot BOM for versions |
| `config/environments/production.rb` | `application-prod.properties` |
| `config_for(:payments)` reading `payments.yml` | `@ConfigurationProperties("payments")` record |
| `ENV.fetch("GATEWAY_TIMEOUT")` | Any property, overridable by env var via relaxed binding |
| `Rails.application.credentials` | No built-in equivalent; use env vars, a vault, or a config server |

Where the analogy breaks: Rails environments are Ruby code that runs top to bottom. Boot's configuration is data in ranked layers, and every key can be overridden by a higher layer without editing a file. And `config_for` gives you a hash, while `@ConfigurationProperties` gives you a typed, validated object that fails at startup.

## Gotchas

- **`@PropertySource` is near the bottom.** A value in `application.properties` beats the same key in a `@PropertySource` file. It is also added too late for `logging.*` and `spring.main.*`.
- **`@Value` is not relaxed for file keys.** With `pay.max-attempts=4` in the file, `@Value("${pay.maxAttempts}")` finds nothing. Always write `@Value` keys in kebab case.
- **Record + `@Component`.** Constructor-bound properties must be registered with `@EnableConfigurationProperties` or `@ConfigurationPropertiesScan`, not as a `@Component` or `@Bean`.
- **Durations without units** are milliseconds: `timeout=30` is 30 ms, not 30 s. Write `30s`.
- **A profile file does not beat the command line.** `application-prod.properties` overrides `application.properties`, but environment variables, system properties and arguments still win over both.

## Interview questions

- **What is a Spring Boot starter?** A dependency descriptor that brings a curated, version-aligned set of libraries. It contains little or no code; the auto-configuration in `spring-boot-autoconfigure` reacts to the classes the starter puts on the classpath.
- **Which wins: `application.properties`, an environment variable, or a command-line argument?** The command-line argument, then the environment variable, then the file. Higher sources in the list shadow lower ones key by key.
- **`@Value` or `@ConfigurationProperties`?** `@ConfigurationProperties` for groups of settings: typed, validated, fully relaxed binding and IDE metadata. `@Value` for a single value or when you need SpEL.
- **How do you make the app fail fast on bad configuration?** Annotate the properties class with `@Validated` and Jakarta constraints, with a validator on the classpath. Binding fails during startup.
- **How do you set `app.retry.max-attempts` from an environment variable?** `APP_RETRY_MAXATTEMPTS`: dots become underscores, dashes are removed, upper case.

## Try it

Create a record `@ConfigurationProperties("app.retry") record RetryProperties(@DefaultValue("3") int maxAttempts, Duration backoff)`, enable it, and print it from a `CommandLineRunner`. Run four times: with nothing set, with `app.retry.backoff=500` in `application.properties`, adding `APP_RETRY_MAXATTEMPTS=5` in the shell, and adding `--app.retry.max-attempts=7`. Predict each output before you run it, and notice the bare `500` becomes `PT0.5S`.
