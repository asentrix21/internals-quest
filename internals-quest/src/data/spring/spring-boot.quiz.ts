import type { Question } from '../../types.ts'

// Quiz questions for spring-boot, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'spring-auto-configuration': [
    {
      q: 'The app defines this bean and also has `spring-boot-starter-jdbc` with a database driver on the classpath. How many `DataSource` beans exist after startup?',
      code: `@SpringBootApplication
public class BillingApp {
    @Bean
    DataSource dataSource() {
        return new SimpleDriverDataSource(new org.postgresql.Driver(), "jdbc:postgresql://db/billing");
    }
}`,
      options: [
        'One: yours. Boot\'s pooled `DataSource` configuration is `@ConditionalOnMissingBean(DataSource.class)` and backs off',
        'Two: yours and Boot\'s HikariCP pool, and injection fails with `NoUniqueBeanDefinitionException`',
        'One: Boot\'s HikariCP pool, because auto-configuration overrides user beans',
        'Startup fails because bean definition overriding is disabled in Boot',
      ],
      answer: 0,
      explain: 'Auto-configurations are processed after user configuration, so the condition sees your `DataSource` definition and skips Boot\'s. No overriding happens: Boot simply never registers its bean.',
    },
    {
      q: 'Where does Spring Boot 3 look for the list of auto-configuration classes to consider?',
      options: [
        '`META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports` files on the classpath',
        'The `EnableAutoConfiguration` key in `META-INF/spring.factories`',
        'Every `@Configuration` class found by component scanning from the main class',
        '`application.properties` under `spring.autoconfigure.include`',
      ],
      answer: 0,
      explain: 'Boot 2.7 introduced the `.imports` file and Boot 3 dropped auto-configuration registration through `spring.factories`, which is why old custom starters can silently stop loading after an upgrade.',
    },
    {
      q: 'Why does Boot\'s `@ConditionalOnMissingBean` reliably see beans you declared in your own `@Configuration` classes?',
      options: [
        '`AutoConfigurationImportSelector` is a `DeferredImportSelector`, so auto-configurations are parsed after all user configuration has been registered',
        'Boot creates all user beans eagerly before reading auto-configurations',
        'Auto-configurations have `@Order(Ordered.LOWEST_PRECEDENCE)` and component scanning honours it',
        'The condition is re-evaluated after the context refreshes',
      ],
      answer: 0,
      explain: 'Deferred import selectors run after the regular configuration classes are parsed. Conditions look at bean definitions, not instances, so nothing needs to be created first.',
    },
    {
      q: 'This is in your application code (not an auto-configuration). Boot\'s Jackson auto-configuration is active. Is `auditMapperHolder` registered?',
      code: `@Configuration
class AuditConfig {
    @Bean
    @ConditionalOnBean(ObjectMapper.class)
    AuditMapperHolder auditMapperHolder(ObjectMapper mapper) {
        return new AuditMapperHolder(mapper);
    }
}`,
      options: [
        'No: when user config is evaluated, Boot\'s `ObjectMapper` definition is not registered yet, so the condition is false',
        'Yes: Boot\'s `ObjectMapper` exists by the time the bean is created',
        'Yes, but only if `AuditConfig` has `@AutoConfigureAfter(JacksonAutoConfiguration.class)`',
        'Startup fails because `@ConditionalOnBean` is only allowed on auto-configuration classes',
      ],
      answer: 0,
      explain: 'Conditions are evaluated as definitions are registered, and user configuration goes first. That is why the Boot docs say to use `@ConditionalOnBean`/`OnMissingBean` only in auto-configurations. `@AutoConfigureAfter` has no effect on a normal `@Configuration` class.',
    },
    {
      q: 'Boot\'s auto-configuration declares `@Bean @Primary @ConditionalOnMissingBean ObjectMapper jacksonObjectMapper(...)`. What happens with this user bean?',
      code: `@Bean
Object customMapper() {
    return new ObjectMapper().findAndRegisterModules();
}
// elsewhere
@Service
class InvoiceExporter {
    InvoiceExporter(ObjectMapper mapper) { /* ... */ }
}`,
      options: [
        'Boot does not back off, so two `ObjectMapper` beans exist and the exporter gets Boot\'s `@Primary` one',
        'Boot backs off and the exporter gets `customMapper`',
        'Startup fails with `NoUniqueBeanDefinitionException`',
        'The exporter gets `customMapper` because user beans beat `@Primary`',
      ],
      answer: 0,
      explain: '`@ConditionalOnMissingBean` matches on the declared bean type, and `Object` tells it nothing. Both beans exist; `@Primary` resolves the ambiguity in Boot\'s favour. Declare the return type as `ObjectMapper`.',
    },
    {
      q: 'Which property values make this bean get created? (Comparison with `false` is case-insensitive.)',
      code: `@Bean
@ConditionalOnProperty(prefix = "invoice.audit", name = "enabled")
InvoiceAuditListener invoiceAuditListener() {
    return new InvoiceAuditListener();
}`,
      options: [
        'Any value except `false`, such as `true`, `yes` or `on`; not when the property is missing',
        'Only `true`',
        'Any value including `false`; only a missing property disables it',
        'Missing or `true`',
      ],
      answer: 0,
      explain: 'Without `havingValue`, the condition matches when the property exists and is not `false`. A missing property does not match unless `matchIfMissing = true`.',
    },
    {
      q: 'An auto-configuration class is annotated `@ConditionalOnClass(KafkaTemplate.class)` and the Kafka jar is absent. Why is there no `NoClassDefFoundError`?',
      options: [
        'Spring reads the annotation metadata with ASM from the class file bytes, so the referenced class is never loaded',
        'Boot catches `NoClassDefFoundError` during component scanning and skips the class',
        'The Java compiler removes annotation references to missing classes',
        'Boot ships stub versions of every optional library',
      ],
      answer: 0,
      explain: 'Configuration classes are inspected through `MetadataReader` (ASM), so the class name in the annotation is just a string until the condition decides. Boot also pre-filters with `spring-autoconfigure-metadata.properties`.',
    },
    {
      q: 'How do you check why `DataSourceAutoConfiguration` did not create a pool in your app?',
      options: [
        'Start with `--debug` and read the conditions evaluation report (negative matches list the failed condition)',
        'Set `logging.level.root=TRACE` and search for "DataSource"',
        'Call `/actuator/beans` and look for the missing bean',
        'Run `mvn dependency:tree`; the report is generated at build time',
      ],
      answer: 0,
      explain: 'The conditions report shows positive matches, negative matches with reasons, exclusions and unconditional classes. `/actuator/conditions` exposes the same data when Actuator is present; `/actuator/beans` only lists what exists.',
    },
    {
      q: 'What does `exclude` do here?',
      code: `@SpringBootApplication(exclude = DataSourceAutoConfiguration.class)
public class ReportingApp {
    public static void main(String[] args) {
        SpringApplication.run(ReportingApp.class, args);
    }
}`,
      options: [
        'Removes `DataSourceAutoConfiguration` from the candidate list before its conditions are evaluated',
        'Excludes the class from component scanning only',
        'Removes the JDBC jars from the runtime classpath',
        'Marks every `DataSource` bean, including yours, as not eligible for injection',
      ],
      answer: 0,
      explain: 'Exclusions are applied by the import selector. The same effect is available as `spring.autoconfigure.exclude=org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration`.',
    },
    {
      q: 'The main class is in `com.example.billing.app`, and `InvoiceService` (a `@Service`) is in `com.example.billing.invoice`. What happens when a controller injects `InvoiceService`?',
      code: `package com.example.billing.app;

@SpringBootApplication
public class BillingApplication {
    public static void main(String[] args) {
        SpringApplication.run(BillingApplication.class, args);
    }
}`,
      options: [
        'Startup fails: no bean of type `InvoiceService`, because component scan starts at `com.example.billing.app`',
        'It works: Boot scans the whole classpath for `@Service` classes',
        'It works: Boot scans the parent package by default',
        'It works only if `InvoiceService` is listed in `AutoConfiguration.imports`',
      ],
      answer: 0,
      explain: '`@SpringBootApplication` scans the main class\'s package and its sub-packages. Move the main class to `com.example.billing` or set `scanBasePackages`.',
    },
    {
      q: 'What is `@AutoConfiguration` in Boot 3?',
      options: [
        '`@Configuration(proxyBeanMethods = false)` plus `before`/`after` ordering attributes, meant for classes listed in the imports file',
        'An alias for `@SpringBootApplication` used by libraries',
        'A stereotype that makes component scanning pick up the class with low priority',
        'An annotation that enables auto-configuration for a sub-package',
      ],
      answer: 0,
      explain: 'It is a meta-annotated `@Configuration` with ordering support. Boot excludes these classes from component scanning; they are loaded only through the imports file.',
    },
    {
      q: 'A library auto-configuration has `@ConditionalOnMissingBean` on its `InvoiceClient` bean. The application declares the bean below. What is injected into services asking for `InvoiceClient`?',
      code: `@Bean
RetryingInvoiceClient invoiceClient() {   // RetryingInvoiceClient extends InvoiceClient
    return new RetryingInvoiceClient("https://invoices.internal");
}`,
      options: [
        'The application\'s `RetryingInvoiceClient`; the library bean backs off because a bean assignable to `InvoiceClient` exists',
        'The library\'s client, because the declared type is not exactly `InvoiceClient`',
        'Both are created and injection fails as ambiguous',
        'Startup fails with a bean definition override error, because both are named `invoiceClient`',
      ],
      answer: 0,
      explain: 'The type match is by assignability, so a subtype counts. The library bean is never registered, so there is no name clash either.',
    },
    {
      q: 'Which statement about `@ConditionalOnMissingBean` on a `@Bean` method is right?',
      options: [
        'With no attributes it checks for any bean of the method\'s return type',
        'With no attributes it checks for a bean with the same name as the method',
        'It checks beans in all application contexts on the JVM',
        'It waits until all singletons are created before deciding',
      ],
      answer: 0,
      explain: 'Without `value`/`type`/`name`, the condition infers the type from the method\'s return type. That is why auto-configurations declare the most specific return type they can.',
    },
    {
      q: 'You publish a library jar with `InvoiceClientAutoConfiguration` in `com.example.invoice.autoconfigure`, but forget the `.imports` file. A Boot 3 app in `com.example.shop` adds the jar. What happens?',
      options: [
        'The auto-configuration is never applied: it is not listed, and component scan does not reach that package',
        'Boot finds it anyway by scanning every jar for `@AutoConfiguration`',
        'It is applied, but after all other auto-configurations',
        'Startup fails with a missing auto-configuration error',
      ],
      answer: 0,
      explain: 'Boot only considers classes listed in imports files. Nothing scans `com.example.invoice`, so the class is invisible and the app silently lacks the bean.',
    },
    {
      q: 'Your auto-configuration builds a bean from Boot\'s `ObjectMapper`. How do you make sure it is evaluated after Jackson\'s auto-configuration?',
      code: `@AutoConfiguration(/* ? */)
@ConditionalOnBean(ObjectMapper.class)
public class InvoiceJsonAutoConfiguration {
    @Bean
    InvoiceJsonCodec invoiceJsonCodec(ObjectMapper mapper) { return new InvoiceJsonCodec(mapper); }
}`,
      options: [
        '`@AutoConfiguration(after = JacksonAutoConfiguration.class)`',
        '`@Order(Ordered.LOWEST_PRECEDENCE)` on the class',
        '`@DependsOn("jacksonObjectMapper")` on the class',
        'Nothing: auto-configurations are always sorted alphabetically',
      ],
      answer: 0,
      explain: 'Auto-configuration order is controlled by `after`/`before` (or `@AutoConfigureAfter`/`@AutoConfigureOrder`). `@DependsOn` affects creation order, not when the condition is evaluated, so `@ConditionalOnBean` could still see nothing.',
    },
  ],
  'spring-boot-config-props': [
    {
      q: 'What does `spring-boot-starter-web` actually contain?',
      options: [
        'Almost no code: a POM that pulls in Spring MVC, embedded Tomcat, Jackson and the core Boot starter',
        'The auto-configuration classes for Spring MVC',
        'A shaded copy of Tomcat and Spring MVC',
        'A Maven plugin that generates controllers',
      ],
      answer: 0,
      explain: 'Starters are dependency descriptors. The auto-configuration code lives in `spring-boot-autoconfigure`, and it activates because the starter put the right classes on the classpath.',
    },
    {
      q: '`application.properties` has `server.port=8080`. The app is started as below. Which port does it listen on?',
      code: `export SERVER_PORT=8081
java -Dserver.port=8082 -jar billing.jar --server.port=8083`,
      options: ['8083', '8082', '8081', '8080'],
      answer: 0,
      explain: 'Command-line arguments beat system properties, which beat OS environment variables, which beat config files.',
    },
    {
      q: 'Both files below are on the classpath, plus `@PropertySource("classpath:extra.properties")` on the main class. What is `app.name`?',
      code: `# application.properties
app.name=from-properties

# application.yml
app.name: from-yaml

# extra.properties
app.name=from-propertysource`,
      options: ['from-properties', 'from-yaml', 'from-propertysource', 'Startup fails because the key is defined twice'],
      answer: 0,
      explain: '`@PropertySource` files rank below config data, and when `.properties` and `.yml` sit in the same location the `.properties` file wins.',
    },
    {
      q: 'The app runs with `--spring.profiles.active=prod` and `PAY_MODE=env` in the environment. What is `pay.mode`?',
      code: `# application.properties
pay.mode=base

# application-prod.properties
pay.mode=prod`,
      options: ['env', 'prod', 'base', 'prod,env'],
      answer: 0,
      explain: 'The profile file beats the plain file, but every config file ranks below OS environment variables, so `PAY_MODE` wins.',
    },
    {
      q: 'Which environment variable is the documented way to set this property?',
      code: `@ConfigurationProperties("app.retry")
public record RetryProperties(int maxAttempts) { }`,
      options: ['APP_RETRY_MAXATTEMPTS', 'app.retry.maxAttempts', 'APP-RETRY-MAX-ATTEMPTS', 'AppRetryMaxAttempts'],
      answer: 0,
      explain: 'For environment variables, replace dots with underscores, remove dashes, and upper-case the canonical name `app.retry.max-attempts`. Dots and dashes are not valid in most shells\' variable names.',
    },
    {
      q: 'The file contains `pay.max-attempts=4` and nothing else sets the key. What does this constructor receive?',
      code: `@Component
class RetryPolicy {
    RetryPolicy(@Value("\${pay.maxAttempts:MISSING}") String attempts) {
        System.out.println(attempts);
    }
}`,
      options: ['MISSING', '4', 'Startup fails: placeholder cannot be resolved', 'null'],
      answer: 0,
      explain: '`@Value` does a plain key lookup against file property sources, with no relaxed binding, so `pay.maxAttempts` does not find `pay.max-attempts` and the default is used. Write `@Value` keys in kebab case.',
    },
    {
      q: 'With nothing else set, what does this print?',
      code: `@ConfigurationProperties("app.retry")
public record RetryProperties(@DefaultValue("3") int maxAttempts,
                              @DefaultValue("1s") Duration backoff,
                              Duration timeout) { }
// application.properties
// app.retry.timeout=500
// a runner prints the bound record:
System.out.println(props);`,
      options: [
        'RetryProperties[maxAttempts=3, backoff=PT1S, timeout=PT0.5S]',
        'RetryProperties[maxAttempts=3, backoff=PT1S, timeout=PT8M20S]',
        'RetryProperties[maxAttempts=0, backoff=null, timeout=PT0.5S]',
        'Startup fails: 500 is not a valid Duration',
      ],
      answer: 0,
      explain: 'A bare number binds as milliseconds unless `@DurationUnit` says otherwise, and `@DefaultValue` supplies values for missing constructor parameters. `PT8M20S` would be 500 seconds.',
    },
    {
      q: 'What happens at startup?',
      code: `@Component
@ConfigurationProperties("gateway")
public record GatewayProperties(int timeoutMs) { }`,
      options: [
        'Startup fails: the record is constructor-bound, but `@Component` makes it a regular bean and Spring tries to inject an `int`',
        'It binds `gateway.timeout-ms` normally',
        'It binds, but every field stays at its default value',
        'Compile error: records cannot have annotations',
      ],
      answer: 0,
      explain: 'Constructor binding only works for classes registered through `@EnableConfigurationProperties` or `@ConfigurationPropertiesScan`. As a `@Component`, the constructor is treated as an injection point and there is no `int` bean.',
    },
    {
      q: 'Why prefer `@ConfigurationProperties` over a dozen `@Value` fields for a payment gateway client?',
      options: [
        'One typed, validated object bound with relaxed names, with IDE metadata from the configuration processor',
        '`@Value` cannot read environment variables',
        '`@ConfigurationProperties` is evaluated at compile time, so typos fail the build',
        '`@Value` only works in `@Configuration` classes',
      ],
      answer: 0,
      explain: '`@Value` reads any property source, but each value is separate, unvalidated and not relaxed for file keys. `@ConfigurationProperties` groups, converts and validates them at startup; it is still a runtime check, not a compile-time one.',
    },
    {
      q: 'The properties class below is enabled and `spring-boot-starter-validation` is on the classpath. `payments.gateway.base-url` is not set anywhere. What happens?',
      code: `@Validated
@ConfigurationProperties("payments.gateway")
public record GatewayProperties(@NotNull URI baseUrl,
                                @DefaultValue("3") @Min(1) int maxAttempts) { }`,
      options: [
        'Startup fails with a binding validation error for the `baseUrl` field',
        'The app starts and `baseUrl` is `null` until first use',
        'The app starts and logs a warning',
        'Boot falls back to `http://localhost`',
      ],
      answer: 0,
      explain: 'With `@Validated` and a Bean Validation provider, constraints are checked when the properties object is bound, so bad configuration stops startup instead of failing at the first request.',
    },
    {
      q: 'The same `billing.jar` has `application.properties` inside it with `report.cron=0 0 2 * * *`. In the working directory there is `./config/application.properties` with `report.cron=0 0 4 * * *`. Which value is used?',
      options: [
        '0 0 4 * * * (files next to the jar override files packaged inside it)',
        '0 0 2 * * * (the packaged file always wins)',
        'Startup fails because two `application.properties` files were found',
        'The first one found on the classpath, which is undefined',
      ],
      answer: 0,
      explain: 'Boot loads both and ranks external locations (`./`, `./config/`) above `classpath:` locations, so operators can override packaged defaults without rebuilding.',
    },
    {
      q: 'You set `logging.level.root=DEBUG` in a file loaded with `@PropertySource`, and early startup logs stay at INFO. Why?',
      options: [
        '`@PropertySource` files are added during context refresh, which is too late for `logging.*` and `spring.main.*`',
        'Logging levels can only be set on the command line',
        '`@PropertySource` only supports YAML',
        'The `logging.*` keys must be in `bootstrap.properties`',
      ],
      answer: 0,
      explain: 'Logging is configured from the `Environment` before refresh starts. Put such keys in `application.properties` or pass them as arguments.',
    },
    {
      q: 'Which statement about Boot\'s dependency management is right?',
      options: [
        'The `spring-boot-dependencies` BOM pins versions, so starters and many common libraries are declared without a version',
        'Each starter hard-codes its own copy of Spring, so mixing starters can load two versions',
        'Maven resolves the newest version of every library at build time',
        'Starters must all share the same artifact version as your app',
      ],
      answer: 0,
      explain: '`spring-boot-starter-parent` or an imported `spring-boot-dependencies` BOM supplies tested, aligned versions. You can override one by setting its version property.',
    },
    {
      q: 'You are writing a reusable starter for a company-wide invoice client. What is the conventional structure and name?',
      options: [
        'An `invoice-spring-boot-autoconfigure` module with the auto-configuration, plus an `invoice-spring-boot-starter` POM that depends on it',
        'A single `spring-boot-starter-invoice` jar with `@Component` classes for apps to scan',
        'A `@SpringBootApplication` library that apps extend',
        'A properties file that apps copy into their `config/` folder',
      ],
      answer: 0,
      explain: 'The `spring-boot-starter-*` prefix is reserved for official starters; third parties put their name first. The autoconfigure module holds the code and the `.imports` file; the starter just brings the dependencies.',
    },
    {
      q: 'What does this print when the app runs with `--app.retry.max-attempts=7` and `APP_RETRY_MAXATTEMPTS=5` in the environment?',
      code: `@ConfigurationProperties("app.retry")
public record RetryProperties(@DefaultValue("3") int maxAttempts) { }
// application.properties:  app.retry.max-attempts=4
System.out.println(props.maxAttempts());`,
      options: ['7', '5', '4', '3'],
      answer: 0,
      explain: 'All three sources have the key. The command-line argument ranks highest, then the environment variable, then the file; `@DefaultValue` applies only when no source has it.',
    },
  ],
  'spring-actuator-health': [
    {
      q: 'A new Boot 3 app adds only `spring-boot-starter-actuator` and `spring-boot-starter-web`, with no management properties. What does `GET /actuator/metrics` return?',
      options: [
        '404: only `health` is exposed over HTTP by default',
        '200 with the list of metric names',
        '401: actuator endpoints require a login by default',
        '503 until the metrics registry warms up',
      ],
      answer: 0,
      explain: 'The `metrics` endpoint is available but not exposed. Add it to `management.endpoints.web.exposure.include`.',
    },
    {
      q: 'Which endpoints are exposed over HTTP with this configuration?',
      code: `management.endpoints.web.exposure.include=*
management.endpoints.web.exposure.exclude=env,heapdump`,
      options: [
        'Every available endpoint except `env` and `heapdump`',
        'Only `env` and `heapdump`',
        'All endpoints including `env` and `heapdump`, because `*` overrides the exclusion',
        'Only `health`, because `*` is not a valid value',
      ],
      answer: 0,
      explain: '`exclude` takes precedence over `include`. Note that `shutdown` is still unavailable unless you turn it on, so `*` does not expose it.',
    },
    {
      q: 'Three indicators report the statuses below. What does `/actuator/health` return?',
      code: `diskSpace       -> UP
ledger          -> OUT_OF_SERVICE
paymentGateway  -> DOWN
// default aggregator and status mapping`,
      options: [
        'HTTP 503 with `"status":"DOWN"`',
        'HTTP 503 with `"status":"OUT_OF_SERVICE"`',
        'HTTP 200 with `"status":"UP"` because most indicators are UP',
        'HTTP 500 with the list of failing indicators',
      ],
      answer: 0,
      explain: 'The default aggregator picks the most severe status in the order `DOWN`, `OUT_OF_SERVICE`, `UP`, `UNKNOWN`. `DOWN` maps to 503.',
    },
    {
      q: 'Under which name does this indicator appear in the health response?',
      code: `@Component
public class PaymentGatewayHealthIndicator implements HealthIndicator {
    @Override
    public Health health() {
        return Health.up().build();
    }
}`,
      options: ['paymentGateway', 'paymentGatewayHealthIndicator', 'payment-gateway', 'custom'],
      answer: 0,
      explain: 'The contributor name is the bean name (`paymentGatewayHealthIndicator`) with the `HealthIndicator` suffix removed.',
    },
    {
      q: 'With default settings, what is the body of `GET /actuator/health` when the DB indicator is UP?',
      options: [
        '`{"status":"UP"}`',
        '`{"status":"UP","components":{"db":{"status":"UP","details":{...}}}}`',
        'An empty body with HTTP 200',
        '`UP` as plain text',
      ],
      answer: 0,
      explain: '`management.endpoint.health.show-details` defaults to `never`, so only the aggregate status is returned. Use `when-authorized` or `always` to see components and details.',
    },
    {
      q: 'Probes are enabled. Why is this a bad idea in Kubernetes?',
      code: `management.endpoint.health.group.liveness.include=livenessState,db
# livenessProbe -> /actuator/health/liveness`,
      options: [
        'If the database goes down, every pod fails liveness and is restarted, which does not fix the database',
        'The `db` indicator cannot be part of a group',
        'Liveness groups ignore `include`',
        'It doubles the number of database connections',
      ],
      answer: 0,
      explain: 'Liveness should only reflect whether the process itself is broken. External dependencies belong in readiness, which takes the pod out of the load balancer without restarting it.',
    },
    {
      q: 'An app runs a 40-second cache warm-up in a `CommandLineRunner`, on Kubernetes with probes enabled. What does `/actuator/health/readiness` report during the warm-up?',
      options: [
        '`OUT_OF_SERVICE` (503): readiness becomes `ACCEPTING_TRAFFIC` only after the runners finish',
        '`UP` as soon as the context has refreshed',
        '`DOWN` until the first request arrives',
        'The endpoint is not reachable until all runners finish',
      ],
      answer: 0,
      explain: 'Boot publishes `ReadinessState.ACCEPTING_TRAFFIC` when the application is ready, which is after the runners. Until then the readiness state is `REFUSING_TRAFFIC`, reported as `OUT_OF_SERVICE`.',
    },
    {
      q: 'The app has Spring Security on the classpath and no `SecurityFilterChain` bean of its own. Health and metrics are both exposed. What happens for an anonymous caller?',
      options: [
        '`/actuator/health` is permitted; `/actuator/metrics` requires authentication',
        'Both are permitted because actuator bypasses Spring Security',
        'Both require authentication',
        'Both return 404 when Spring Security is present',
      ],
      answer: 0,
      explain: 'Boot\'s default management security permits the `health` endpoint and requires authentication for everything else. Once you define your own `SecurityFilterChain`, that default backs off and the rules are yours.',
    },
    {
      q: 'What is wrong with this indicator?',
      code: `@Component
class LedgerHealthIndicator implements HealthIndicator {
    private final LedgerClient client;
    LedgerHealthIndicator(LedgerClient client) { this.client = client; }

    public Health health() {
        client.fullReconciliation();      // takes about 20 seconds
        return Health.up().build();
    }
}`,
      options: [
        'Indicators run on every health request, so each probe takes 20 seconds and times out',
        'Nothing: Boot caches indicator results for an hour by default',
        '`health()` must be `@Async`',
        'Indicators may not have constructor dependencies',
      ],
      answer: 0,
      explain: 'Health checks should be cheap and have short timeouts. A slow call makes every probe slow and can get a healthy pod restarted or removed from traffic.',
    },
    {
      q: 'You need `/actuator/env` for debugging. In Boot 3 with `management.endpoints.web.exposure.include=env` and no other settings, what do you see for `spring.datasource.password`?',
      options: [
        'A masked value (`******`), because `management.endpoint.env.show-values` defaults to `never`',
        'The password in plain text',
        'The key is omitted completely',
        'A 403 for that key only',
      ],
      answer: 0,
      explain: 'Boot 3 masks every value in `env` and `configprops` by default. Boot 2.x masked only keys that looked sensitive, such as `password`.',
    },
    {
      q: 'Why set `management.server.port=9090`?',
      options: [
        'Actuator endpoints are served on a separate port that you can keep off the public load balancer',
        'It is required for actuator to start',
        'It makes the application itself listen on 9090',
        'It turns off actuator on port 8080 only in production profiles',
      ],
      answer: 0,
      explain: 'A separate management port lets you expose operational endpoints to the cluster or a monitoring network while the public port only serves the application.',
    },
    {
      q: 'An indicator returns this. With default settings, what HTTP status does `/actuator/health` return if every other indicator is UP?',
      code: `return Health.status("DEGRADED").withDetail("lagSeconds", 45).build();`,
      options: [
        '200, because a custom status that is not configured ranks below the built-ins and maps to 200',
        '503, because any non-UP status is a failure',
        '500, because the status is unknown',
        '207 Multi-Status',
      ],
      answer: 0,
      explain: 'Unknown custom codes are not in the default order, so `UP` from the others wins the aggregation and the response is 200. Add the code to `management.endpoint.health.status.order` and `http-mapping` to give it meaning.',
    },
    {
      q: 'How are the `liveness` and `readiness` health groups turned on?',
      options: [
        'Automatically when Boot detects Kubernetes, or with `management.endpoint.health.probes.enabled=true`',
        'Always, in every Boot 3 application',
        'Only by declaring two `HealthIndicator` beans named `liveness` and `readiness`',
        'By adding the `spring-boot-starter-kubernetes` starter',
      ],
      answer: 0,
      explain: 'Boot detects Kubernetes from its environment variables. Elsewhere, set the property to get `/actuator/health/liveness` and `/actuator/health/readiness`.',
    },
    {
      q: 'Why is the `mappings` endpoint useful during an incident with an unexpected 404?',
      options: [
        'It lists every request mapping the app registered, with handler methods, so you can see whether the route exists',
        'It shows the access log of the last 100 requests',
        'It lets you add a route at run time',
        'It shows the nginx configuration',
      ],
      answer: 0,
      explain: '`/actuator/mappings` is the Spring equivalent of `rails routes`: a list of registered dispatcher mappings, filters and servlets. It must be exposed first.',
    },
    {
      q: 'You want to switch one package to DEBUG logging in production without restarting. Which call does that (with `loggers` exposed)?',
      code: `POST /actuator/loggers/com.example.billing
Content-Type: application/json

{ ? }`,
      options: [
        '`{"configuredLevel": "DEBUG"}`',
        '`{"level": "DEBUG", "restart": true}`',
        '`{"logging.level.com.example.billing": "DEBUG"}`',
        'Not possible; log levels are fixed at startup',
      ],
      answer: 0,
      explain: 'The `loggers` endpoint accepts a write operation with `configuredLevel`. Send `null` to reset the logger to its inherited level.',
    },
  ],
}
