## The idea

Plain Spring (the *spring-core* module) gives you a container that builds whatever beans you declare. Spring Boot adds one big idea on top: **auto-configuration**. Boot ships about 150 ordinary `@Configuration` classes ("auto-configurations"), one per technology: `DataSourceAutoConfiguration`, `JacksonAutoConfiguration`, `WebMvcAutoConfiguration` and so on. Each one is guarded by **conditions**, so it only contributes beans when they make sense:

- Is the library on the classpath? (`@ConditionalOnClass`)
- Has the application already defined this bean? (`@ConditionalOnMissingBean`)
- Is a property set? (`@ConditionalOnProperty`)

The result is "opinionated defaults that back off". Add `spring-boot-starter-jdbc` and you get a pooled `DataSource` built from `spring.datasource.*`. Declare your own `DataSource` bean and Boot's version quietly disappears. Nothing is magic: it is normal bean definitions plus `if` statements evaluated at startup.

## How it works inside

`@SpringBootApplication` is three annotations in one:

| Annotation | What it does |
|---|---|
| `@SpringBootConfiguration` | Marks the class as `@Configuration` |
| `@ComponentScan` | Scans the main class's package and its sub-packages |
| `@EnableAutoConfiguration` | Imports `AutoConfigurationImportSelector` |

`AutoConfigurationImportSelector` is a **`DeferredImportSelector`**, and that word "deferred" is the key to back-off. Startup goes roughly like this:

```text
SpringApplication.run()
  1. build Environment (properties, profiles)
  2. create ApplicationContext
  3. ConfigurationClassPostProcessor parses YOUR config:
       component scan -> @Configuration, @Component, @Bean methods
       -> your bean definitions are registered first
  4. deferred import: read every
       META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports
       on the classpath -> list of candidate class names
  5. remove exclusions (exclude=, spring.autoconfigure.exclude)
  6. cheap pre-filter on class/bean/web conditions using
       META-INF/spring-autoconfigure-metadata.properties (no class loading)
  7. sort (@AutoConfiguration(before/after), @AutoConfigureOrder)
  8. parse each survivor; evaluate @Conditional* on class and @Bean methods
  9. refresh: instantiate singletons
```

Because step 8 runs after step 3, `@ConditionalOnMissingBean` in an auto-configuration sees every bean definition you declared. If one of the right type exists, the condition fails and Boot's `@Bean` method is skipped.

Conditions look at **bean definitions**, not created beans. `@ConditionalOnMissingBean` on a `@Bean` method defaults to the method's declared return type. That matters: if you declare `@Bean Object myMapper()`, Boot cannot tell it is an `ObjectMapper`, does not back off, and you end up with two candidates.

`@ConditionalOnClass` can safely name a class that is not on the classpath. Spring reads annotation metadata with ASM from the `.class` bytes instead of loading the class, so a missing class just makes the condition false rather than throwing `NoClassDefFoundError`.

`@AutoConfiguration` itself is `@Configuration(proxyBeanMethods = false)` plus `before`/`after` ordering attributes. Boot excludes these classes from component scanning, so they load only through the imports file.

Spring Boot 2.x / Spring 5: auto-configurations were listed in `META-INF/spring.factories` under the `EnableAutoConfiguration` key. Boot 2.7 added the `.imports` file and Boot 3 removed the old key, which is why some old custom starters stop loading after an upgrade.

## Code you will write

A library auto-configuration for an invoice client:

```java
@AutoConfiguration
@ConditionalOnClass(InvoiceClient.class)
@EnableConfigurationProperties(InvoiceClientProperties.class)
public class InvoiceClientAutoConfiguration {

    @Bean
    @ConditionalOnMissingBean                      // back off if the app defines one
    InvoiceClient invoiceClient(InvoiceClientProperties props) {
        return new InvoiceClient(props.baseUrl(), props.timeout());
    }

    @Bean
    @ConditionalOnProperty(prefix = "invoice.audit", name = "enabled",
                           havingValue = "true", matchIfMissing = false)
    InvoiceAuditListener invoiceAuditListener() {
        return new InvoiceAuditListener();
    }
}
```

Register it in `src/main/resources/META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports`, one fully qualified class name per line:

```text
com.example.invoice.autoconfigure.InvoiceClientAutoConfiguration
```

An application overrides the default by declaring its own bean, or turns an auto-configuration off entirely:

```java
@SpringBootApplication(exclude = DataSourceAutoConfiguration.class)
public class BillingApplication {
    @Bean
    InvoiceClient invoiceClient() {                // InvoiceClientAutoConfiguration backs off
        return new InvoiceClient("https://invoices.internal", Duration.ofSeconds(2));
    }
}
```

To see why something did or did not load, start with `--debug` (or `debug=true`). Boot prints the **CONDITIONS EVALUATION REPORT** with positive matches, negative matches with the reason, and exclusions. With Actuator, the same data is at `/actuator/conditions`.

## Coming from Rails

| Rails | Spring Boot |
|---|---|
| A gem's `Railtie` / `Engine` with `initializer` blocks | An auto-configuration class listed in the `.imports` file |
| `if defined?(Sidekiq)` in an initializer | `@ConditionalOnClass` |
| `config.x.feature_enabled` checks | `@ConditionalOnProperty` |
| Overriding a gem default in `config/initializers` | Declaring your own bean of that type |
| `bin/rails middleware`, reading the initializer list | `--debug` conditions report |

Where the analogy breaks: a Railtie usually *mutates* shared config and the last writer wins. Boot does not merge or override; it decides per bean whether to **create** it at all, based on what already exists. There is no load-order roulette between your code and the library, because your definitions are always registered first.

## Gotchas

- **`@ConditionalOnMissingBean` in your own `@Configuration`.** Your config is processed before auto-configurations, so the auto-configured bean does not exist yet and the condition is always true. The same goes for `@ConditionalOnBean` naming a Boot bean, which is always false. Use these conditions only in auto-configuration classes.
- **Vague return types.** `@Bean Object mapper()` defeats back-off: Boot registers its own bean too, and injecting the type either fails with `NoUniqueBeanDefinitionException` or, if Boot's bean is `@Primary`, silently gives you Boot's. Declare the real type.
- **Main class in the wrong package.** Component scan starts at the main class's package. Put it in the root package (`com.example.billing`), not in a sub-package next to some of your code.
- **`@ConditionalOnProperty` without `havingValue`** matches any value except `false`, and does not match when the property is missing unless you set `matchIfMissing = true`.
- **Old `spring.factories` registrations** are ignored for auto-configuration on Boot 3.

## Interview questions

- **How does Spring Boot decide which beans to auto-configure?** `@EnableAutoConfiguration` imports a deferred selector that reads the `AutoConfiguration.imports` files, filters by exclusions and `@Conditional*` annotations, and registers the survivors' bean definitions after the application's own configuration.
- **Why does defining your own `DataSource` disable Boot's?** Boot's pooled configuration is `@ConditionalOnMissingBean(DataSource.class)`, and because auto-configurations are processed after user configuration, your definition is already registered when the condition runs.
- **Why is `@ConditionalOnMissingBean` risky in application code?** Its result depends on what has been registered so far. In user configuration the auto-configured beans are not registered yet, so the condition gives misleading answers.
- **How do you find out why an auto-configuration did not apply?** Run with `--debug` and read the conditions evaluation report, or call `/actuator/conditions`.
- **How do you disable one auto-configuration?** `@SpringBootApplication(exclude = X.class)` or `spring.autoconfigure.exclude=fully.qualified.X`.

## Try it

In any Boot 3 project, start the app with `--debug` and find `JacksonAutoConfiguration` in the positive matches. Now add `@Bean ObjectMapper objectMapper() { return new ObjectMapper(); }` to your main class and restart. The report now lists `JacksonAutoConfiguration...#jacksonObjectMapper` under negative matches, saying it found a bean of type `ObjectMapper`. Finally change the return type to `Object`, inject `ObjectMapper` somewhere and print `getClass()` plus whether your settings apply: Boot's mapper is back, and because it is `@Primary`, it wins the injection.
