import type { Level } from '../../types.ts'

export const levels: Level[] = [
  {
    id: 'spring-ioc',
    track: 'spring',
    module: 'spring-core',
    title: 'IoC & dependency injection',
    blurb: 'Let the container build and wire your objects, and see how it picks a bean for each dependency',
    lesson: [
      'A **bean** is an object the `ApplicationContext` created and wired. Something you `new` yourself is not a bean, even with `@Service` on it.',
      '- Startup: scan and `@Bean` methods produce `BeanDefinition`s, then `refresh()` eagerly creates every non-lazy singleton.',
      '- Dependencies are resolved **by type**. With several candidates: `@Qualifier`, then `@Primary`, then the parameter name, otherwise `NoUniqueBeanDefinitionException`.',
      '- Prefer **constructor injection**: `final` fields, no `@Autowired` needed for a single constructor, plain `new` in tests.',
      '- Constructor cycles fail with `BeanCurrentlyInCreationException`. Boot 2.6+ also rejects field-injection cycles by default.',
    ],
    quizSize: 5,
  },
  {
    id: 'spring-bean-lifecycle',
    track: 'spring',
    module: 'spring-core',
    title: 'Bean lifecycle & scopes',
    blurb: 'Learn the order of constructor, injection, callbacks and proxies, and how many instances each scope makes',
    lesson: [
      'Order: constructor, inject fields/setters, `Aware` callbacks, `@PostConstruct`, `afterPropertiesSet`, init-method, then BPP after-init (where proxies appear).',
      '- On `close()`: `@PreDestroy`, then `DisposableBean.destroy()`, then destroy-method (`close()`/`shutdown()` is inferred for `@Bean`).',
      '- **Singleton** = one instance per bean definition per container, shared by all threads. Keep it stateless.',
      '- **Prototype** = new instance per request, never destroyed by Spring. Injected into a singleton, it is created only once.',
      '- Fresh instances from a singleton: `ObjectProvider#getObject`, `@Lookup`, or a scoped proxy (`@RequestScope` has one built in).',
    ],
    quizSize: 5,
  },
  {
    id: 'spring-config-profiles',
    track: 'spring',
    module: 'spring-core',
    title: 'Configuration, properties & profiles',
    blurb: 'Write @Configuration classes, read properties from the Environment, and switch beans with profiles',
    lesson: [
      '`@Configuration` classes are CGLIB-proxied: one `@Bean` method calling another gets the **container singleton**. With `proxyBeanMethods = false` it is a plain call.',
      '- The `Environment` is an ordered list of `PropertySource`s, first match wins. Boot: command line > system props > env vars > `application-{profile}` > `application`.',
      '- `@Value("${key:default}")` resolves once, at bean creation. In Boot a missing key with no default fails startup.',
      '- `@ConfigurationProperties("prefix")` binds a typed object (records in Boot 3), with relaxed binding and conversion such as `30s` to `Duration`.',
      '- `@Profile("prod")`, `"!prod"`, `{"eu", "us"}` (either): unmatched beans are never registered. With no active profile, `default` is active.',
    ],
    quizSize: 5,
  },
]
