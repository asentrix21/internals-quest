import type { Level } from '../../types.ts'

export const levels: Level[] = [
  {
    id: 'spring-proxy-mechanics',
    track: 'spring',
    module: 'spring-aop',
    title: 'How Spring proxies work',
    blurb: 'JDK dynamic proxies vs CGLIB subclasses, when the wrapper is built, and advice and pointcut basics',
    lesson: [
      'Beans with matching advice are wrapped in a **proxy** by a `BeanPostProcessor` after init; every injection point gets the proxy.',
      '- **JDK proxy**: implements the interfaces only. **CGLIB**: runtime subclass `Foo$$SpringCGLIB$$0`, no `final`/`private` methods.',
      '- Spring Boot defaults to CGLIB (`spring.aop.proxy-target-class=true`). Plain Spring uses JDK proxies when interfaces exist.',
      '- The proxy runs an interceptor chain (`TransactionInterceptor`, your `@Around`), then calls the separate **target** object.',
      '- Spring AOP join points are method calls on beans only. Pointcut picks methods, advice is the code, advisor pairs them.',
    ],
    quizSize: 5,
  },
  {
    id: 'spring-self-invocation',
    track: 'spring',
    module: 'spring-aop',
    title: 'Why this.method() skips @Transactional',
    blurb: 'Self-invocation, private and final methods, and the fixes that route the call back through the proxy',
    lesson: [
      'Advice lives in the proxy. A call from inside the bean goes through `this`, the raw target, so no advice runs.',
      '- Affects every proxy feature: `@Transactional`, `@Async`, `@Cacheable`, `@Retryable`, `@PreAuthorize`, custom aspects.',
      '- `REQUIRES_NEW` on a self-called method is ignored too: it joins the caller\'s transaction.',
      '- `private`/`static`/`final` methods are never proxied. Spring 6 class proxies allow protected/package `@Transactional`; Spring 5 needed `public`.',
      '- Fix: move the method to another bean (best), `TransactionTemplate`, or `@Lazy` self-injection. Last resort: `AopContext` or AspectJ.',
    ],
    quizSize: 5,
  },
]
