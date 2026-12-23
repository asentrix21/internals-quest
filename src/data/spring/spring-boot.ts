import type { Level } from '../../types.ts'

export const levels: Level[] = [
  {
    id: 'spring-auto-configuration',
    track: 'spring',
    module: 'spring-boot',
    title: 'Auto-configuration & conditions',
    blurb: 'How @SpringBootApplication finds auto-configurations, evaluates @Conditional*, and backs off',
    lesson: [
      '`@SpringBootApplication` = `@SpringBootConfiguration` + `@ComponentScan` (main class package) + `@EnableAutoConfiguration`.',
      '- Boot 3 reads auto-configurations from `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports` (Boot 2: `spring.factories`).',
      '- The import selector is **deferred**: your bean definitions are registered first, then auto-configurations are evaluated.',
      '- `@ConditionalOnClass`, `@ConditionalOnMissingBean`, `@ConditionalOnProperty` decide per class and per `@Bean` method. Your own bean of the type makes Boot back off.',
      '- Conditions see bean **definitions** and declared return types. Use them only in auto-configurations.',
      '- Debug with `--debug` (conditions report) or `/actuator/conditions`; disable with `exclude` or `spring.autoconfigure.exclude`.',
    ],
    quizSize: 5,
  },
  {
    id: 'spring-boot-config-props',
    track: 'spring',
    module: 'spring-boot',
    title: 'Starters & externalized config',
    blurb: 'What starters really are, which property source wins, and typed @ConfigurationProperties',
    lesson: [
      'A **starter** is a dependency descriptor (no code) that puts libraries on the classpath; the Boot BOM pins their versions.',
      '- Property precedence (low → high): `@PropertySource` < `application.properties` < env vars < `-D` system props < `SPRING_APPLICATION_JSON` < command-line args.',
      '- Profile files (`application-prod.properties`) beat the plain file; files outside the jar beat files inside; `.properties` beats `.yml` in the same place.',
      '- `@ConfigurationProperties` binds a group with relaxed names (`max-attempts`, `maxAttempts`, `APP_RETRY_MAXATTEMPTS`), types, `@DefaultValue` and `@Validated`.',
      '- Records bind through their constructor: register them with `@EnableConfigurationProperties` or `@ConfigurationPropertiesScan`, not `@Component`.',
    ],
    quizSize: 5,
  },
  {
    id: 'spring-actuator-health',
    track: 'spring',
    module: 'spring-boot',
    title: 'Actuator & health checks',
    blurb: 'Endpoints, exposure, health aggregation, liveness vs readiness, and keeping actuator safe',
    lesson: [
      '`spring-boot-starter-actuator` adds endpoints (`health`, `metrics`, `env`, `beans`, `loggers`...). Boot 3 exposes only `health` by default.',
      '- Expose more with `management.endpoints.web.exposure.include`; `exclude` wins over `include`; base path is `/actuator`.',
      '- Health aggregates every `HealthIndicator`: worst status wins (`DOWN` > `OUT_OF_SERVICE` > `UP` > `UNKNOWN`); `DOWN`/`OUT_OF_SERVICE` → 503.',
      '- Details are hidden by default (`show-details=never`). Indicator name = bean name minus `HealthIndicator`.',
      '- `liveness` (restart me?) and `readiness` (send me traffic?) groups: keep external checks like the DB out of liveness.',
    ],
    quizSize: 5,
  },
]
