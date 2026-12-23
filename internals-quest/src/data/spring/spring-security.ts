import type { Level } from '../../types.ts'

export const levels: Level[] = [
  {
    id: 'spring-security-filter-chain',
    track: 'spring',
    module: 'spring-security',
    title: 'The security filter chain',
    blurb: 'Follow a request through DelegatingFilterProxy, FilterChainProxy and the SecurityContextHolder',
    lesson: [
      'Spring Security is a chain of servlet filters that runs **before** `DispatcherServlet` and your controllers.',
      '- `DelegatingFilterProxy` (a container filter) looks up the `springSecurityFilterChain` bean, a `FilterChainProxy`.',
      '- `FilterChainProxy` runs the **first** `SecurityFilterChain` whose `securityMatcher` matches; the catch-all goes last.',
      '- `ExceptionTranslationFilter` turns `AccessDeniedException` into a login prompt (anonymous) or `403` (logged in).',
      '- The user lives in `SecurityContextHolder`, a per-thread `ThreadLocal` cleared after each request.',
      '- Spring Security 6: declare `@Bean SecurityFilterChain` with the lambda DSL; `WebSecurityConfigurerAdapter` was removed.',
    ],
    quizSize: 5,
  },
  {
    id: 'spring-security-authn-authz',
    track: 'spring',
    module: 'spring-security',
    title: 'Authentication vs authorization',
    blurb: 'AuthenticationManager, UserDetailsService, password encoders, URL rules and @PreAuthorize',
    lesson: [
      'Authentication = who you are (failure: `401`/login). Authorization = what you may do (failure: `403`).',
      '- `ProviderManager` asks each `AuthenticationProvider` that `supports` the token; `DaoAuthenticationProvider` uses your `UserDetailsService` + `PasswordEncoder`.',
      '- Use BCrypt via `createDelegatingPasswordEncoder()` (`{bcrypt}...`); never compare passwords with `equals`.',
      '- `authorizeHttpRequests` rules: top to bottom, first match wins, `anyRequest()` last. `hasRole("X")` checks `ROLE_X`.',
      '- `@EnableMethodSecurity` + `@PreAuthorize` work through a proxy, so self-invocation skips the check.',
    ],
    quizSize: 5,
  },
  {
    id: 'spring-security-sessions-csrf',
    track: 'spring',
    module: 'spring-security',
    title: 'Sessions, CSRF & CORS',
    blurb: 'How logins persist, why POSTs need a CSRF token, and how CORS preflights get through security',
    lesson: [
      'A servlet login lives in a server-side `HttpSession` (`JSESSIONID` cookie); login changes the session id (fixation defence).',
      '- Spring Security 6 saves the context **explicitly**: form login saves it to the session; HTTP Basic does not.',
      '- `CsrfFilter` requires a token on `POST`/`PUT`/`PATCH`/`DELETE` and returns `403` without it; `GET` is never checked.',
      '- Disable CSRF only for stateless APIs authenticated by a header token, not for cookie sessions.',
      '- `.cors(...)` puts `CorsFilter` before authentication so credential-less preflight `OPTIONS` requests are answered.',
    ],
    quizSize: 5,
  },
]
