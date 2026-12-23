import type { Question } from '../../types.ts'

// Quiz questions for spring-security, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'spring-security-filter-chain': [
    {
      q: 'Spring Security 6.4. What happens when the application starts?',
      code: `@Bean @Order(1)
SecurityFilterChain web(HttpSecurity http) throws Exception {
    http.authorizeHttpRequests(a -> a.anyRequest().authenticated());
    return http.build();
}

@Bean @Order(2)
SecurityFilterChain api(HttpSecurity http) throws Exception {
    http.securityMatcher("/api/**")
        .authorizeHttpRequests(a -> a.anyRequest().permitAll());
    return http.build();
}`,
      options: [
        'Startup fails: a chain matching any request is followed by another chain that could never be used',
        'It starts, and /api/** requests use the `api` chain because its matcher is more specific',
        'It starts, and both chains run for /api/** requests, one after the other',
        'It starts, and the chains are merged into one',
      ],
      answer: 0,
      explain: '`FilterChainProxy` uses only the first matching chain, so `api` would be unreachable. Spring Security 6 detects this and throws `IllegalArgumentException` at startup; put the `securityMatcher` chain first.',
    },
    {
      q: 'Why does Spring Security plug into the servlet container through `DelegatingFilterProxy` instead of registering `FilterChainProxy` directly?',
      options: [
        'The container creates its own filter instances; the proxy lets it call a Spring-managed bean that is looked up lazily from the ApplicationContext',
        'Because `FilterChainProxy` does not implement `jakarta.servlet.Filter`',
        'To run the security filters on a separate thread from the request',
        'To make security filters run after `DispatcherServlet`',
      ],
      answer: 0,
      explain: 'Filters registered with the container are instantiated by the container, outside dependency injection. `DelegatingFilterProxy` is a thin container filter that fetches the `springSecurityFilterChain` bean and forwards to it, so the real work gets Spring features.',
    },
    {
      q: 'The only chain is below. A request arrives for `GET /health`. What happens?',
      code: `@Bean
SecurityFilterChain api(HttpSecurity http) throws Exception {
    http.securityMatcher("/api/**")
        .authorizeHttpRequests(a -> a.anyRequest().authenticated())
        .httpBasic(Customizer.withDefaults());
    return http.build();
}`,
      options: [
        'No chain matches, so no security filters run and the request reaches the controller unauthenticated',
        '`401`, because `anyRequest().authenticated()` covers every URL',
        '`403`, because the URL is outside every chain',
        '`404`, because Spring Security blocks unmatched URLs',
      ],
      answer: 0,
      explain: '`securityMatcher` decides whether the chain handles the request at all. With no matching chain, `FilterChainProxy` simply continues the servlet chain. `anyRequest()` only means any request *within this chain*.',
    },
    {
      q: 'Form login is configured. An anonymous browser user requests a protected page. Which component turns the denial into a redirect to `/login`?',
      options: [
        '`ExceptionTranslationFilter`, which catches the `AccessDeniedException` from `AuthorizationFilter` and calls the authentication entry point',
        '`UsernamePasswordAuthenticationFilter`, which redirects every unauthenticated request',
        '`DispatcherServlet`, through a `@ControllerAdvice`',
        '`DelegatingFilterProxy`, before the chain starts',
      ],
      answer: 0,
      explain: '`AuthorizationFilter` only decides and throws. `ExceptionTranslationFilter` sits before it, sees the user is anonymous, and starts authentication via the `AuthenticationEntryPoint` (a redirect for form login, `401` for Basic).',
    },
    {
      q: 'A logged-in user with only `ROLE_USER` requests `/admin/stats`. What do they get?',
      code: `http.authorizeHttpRequests(a -> a
        .requestMatchers("/admin/**").hasRole("ADMIN")
        .anyRequest().authenticated())
    .formLogin(Customizer.withDefaults());`,
      options: [
        '`403 Forbidden` from the `AccessDeniedHandler`',
        'A redirect to `/login`',
        '`401 Unauthorized`',
        '`404 Not Found`',
      ],
      answer: 0,
      explain: 'The user is authenticated, so `ExceptionTranslationFilter` does not restart login; it calls the `AccessDeniedHandler`, which returns `403` by default.',
    },
    {
      q: 'This runs on a request thread where the user `ana` is authenticated (default holder strategy). What does the new thread print?',
      code: `Thread t = new Thread(() ->
    System.out.println(SecurityContextHolder.getContext().getAuthentication()));
t.start();
t.join();`,
      options: [
        '`null`',
        'The same `Authentication` for `ana`',
        'An `AnonymousAuthenticationToken`',
        'It throws `IllegalStateException`',
      ],
      answer: 0,
      explain: 'The default strategy is a plain `ThreadLocal`, so a new thread gets an empty context. Wrap executors with `DelegatingSecurityContextExecutor` (or similar) to propagate it.',
    },
    {
      q: 'In a Spring Boot app, this filter is also added to the security chain with `addFilterBefore`. What is the problem?',
      code: `@Component
class ApiKeyFilter extends OncePerRequestFilter {
    @Override
    protected void doFilterInternal(HttpServletRequest req,
            HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        // check X-Api-Key, set SecurityContext
        chain.doFilter(req, res);
    }
}`,
      options: [
        'Boot also registers every `Filter` bean with the servlet container, so it runs outside the security chain too',
        'A `OncePerRequestFilter` cannot be added to a `SecurityFilterChain`',
        '`@Component` filters are ignored by Spring Boot',
        'It never runs, because the security chain only accepts filters created by `HttpSecurity`',
      ],
      answer: 0,
      explain: 'Boot auto-registers `Filter` beans with the container. Either do not make the filter a bean, or add a `FilterRegistrationBean` with `setEnabled(false)` so it only runs inside the security chain.',
    },
    {
      q: 'A custom security filter is written like this. What does the client get for a request with no `X-Api-Key` header?',
      code: `protected void doFilterInternal(HttpServletRequest req,
        HttpServletResponse res, FilterChain chain) {
    String key = req.getHeader("X-Api-Key");
    if (key != null && isValid(key)) {
        authenticate(key);
        chain.doFilter(req, res);
    }
}`,
      options: [
        'An empty `200` response: the chain stops and the controller never runs',
        '`401`, because no authentication was set',
        '`403` from `AuthorizationFilter`',
        'The controller runs as an anonymous user',
      ],
      answer: 0,
      explain: 'If a filter does not call `chain.doFilter`, nothing after it runs, including `AuthorizationFilter` and the controller. The untouched response defaults to `200` with no body.',
    },
    {
      q: 'Why does `FilterChainProxy` clear `SecurityContextHolder` at the end of every request?',
      options: [
        'Servlet containers reuse threads from a pool; a leftover context would leak one user\'s identity into the next request on that thread',
        'To free the `HttpSession`',
        'Because the `SecurityContext` must be rebuilt from the database on every request',
        'To force the user to log in again on the next request',
      ],
      answer: 0,
      explain: 'The holder is a `ThreadLocal` and Tomcat threads are pooled. Clearing it is what keeps request B from running as request A\'s user. The login itself survives in the session, not the thread.',
    },
    {
      q: 'An existing class is upgraded from Spring Security 5.7 to 6.2. What happens?',
      code: `@Configuration
public class SecurityConfig extends WebSecurityConfigurerAdapter {
    @Override
    protected void configure(HttpSecurity http) throws Exception {
        http.authorizeRequests().antMatchers("/admin/**").hasRole("ADMIN");
    }
}`,
      options: [
        'Compile error: `WebSecurityConfigurerAdapter` and `antMatchers` were removed in 6.0',
        'It compiles with deprecation warnings and works unchanged',
        'It compiles, but Spring ignores the class at runtime',
        'It works, but only for the `javax.servlet` API',
      ],
      answer: 0,
      explain: 'Both were deprecated in 5.7/5.8 and removed in 6.0. The replacement is a `@Bean SecurityFilterChain` using `authorizeHttpRequests(a -> a.requestMatchers(...)...)`.',
    },
    {
      q: 'An anonymous request reaches a `permitAll()` endpoint that runs this. What is printed?',
      code: `Authentication a = SecurityContextHolder.getContext().getAuthentication();
System.out.println(a.getName());`,
      options: [
        '`anonymousUser`',
        'It throws `NullPointerException` because no one is logged in',
        'An empty string',
        '`guest`',
      ],
      answer: 0,
      explain: '`AnonymousAuthenticationFilter` puts an `AnonymousAuthenticationToken` with principal `anonymousUser` into the context when nobody authenticated, so the context is never empty inside the chain.',
    },
    {
      q: 'Default CSRF settings, form login. An anonymous client sends `POST /orders` (a protected URL) with no CSRF token. What does it get?',
      options: [
        '`403`, because `CsrfFilter` runs before `AuthorizationFilter` and rejects the request first',
        'A redirect to `/login`, because the user is anonymous',
        '`401`, because authentication is checked before CSRF',
        '`200`, because CSRF only applies to logged-in users',
      ],
      answer: 0,
      explain: 'Filter order matters: `CsrfFilter` is early in the chain and calls its access-denied handler directly. `AuthorizationFilter`, which would trigger the login redirect, is the last filter and never runs.',
    },
    {
      q: 'Inside a custom filter, why do the docs recommend creating a new context instead of `SecurityContextHolder.getContext().setAuthentication(auth)`?',
      code: `SecurityContext ctx = SecurityContextHolder.createEmptyContext();
ctx.setAuthentication(auth);
SecurityContextHolder.setContext(ctx);`,
      options: [
        'The same context instance can be shared by several threads; mutating it in place can cause race conditions',
        '`getContext()` returns an immutable object, so `setAuthentication` throws',
        '`setContext` also saves the login to the database',
        'There is no difference; it is only a style preference',
      ],
      answer: 0,
      explain: 'A `SecurityContext` may be referenced from more than one thread (for example a propagated context). Replacing it with a fresh one avoids changing what another thread sees.',
    },
    {
      q: 'You need `@Async` service methods to see the caller\'s `Authentication`. Which approach works?',
      options: [
        'Wrap the executor with `DelegatingSecurityContextAsyncTaskExecutor` (or a similar `DelegatingSecurityContext*` wrapper)',
        'Nothing: `@Async` copies the `SecurityContextHolder` automatically',
        'Mark the method `@Transactional` as well',
        'Call `SecurityContextHolder.clearContext()` before calling the method',
      ],
      answer: 0,
      explain: 'The wrappers capture the caller\'s context when a task is submitted and set it on the worker thread for the duration of the task, then restore the previous one.',
    },
    {
      q: 'Which statement about `securityMatcher` and `requestMatchers` is correct?',
      options: [
        '`securityMatcher` selects which chain handles a request; `requestMatchers` inside `authorizeHttpRequests` picks a rule within that chain',
        'They are aliases; Spring 6 renamed one to the other',
        '`requestMatchers` selects the chain; `securityMatcher` sets the role',
        '`securityMatcher` applies only to method security',
      ],
      answer: 0,
      explain: 'A request is first routed to one chain by its `securityMatcher` (none means "any request"). Then that chain\'s `AuthorizationFilter` evaluates the `requestMatchers` rules top to bottom.',
    },
  ],
  'spring-security-authn-authz': [
    {
      q: 'A logged-in user with only `ROLE_USER` requests `GET /admin/users`. What happens?',
      code: `http.authorizeHttpRequests(a -> a
    .requestMatchers("/admin/**").authenticated()
    .requestMatchers("/admin/users").hasRole("ADMIN")
    .anyRequest().denyAll());`,
      options: [
        'Allowed: the first matching rule is `authenticated()`',
        '`403`: the more specific `/admin/users` rule wins',
        '`403`: `denyAll()` applies to every request',
        'Startup fails because two rules overlap',
      ],
      answer: 0,
      explain: 'Rules are evaluated in order and the first match decides; specificity does not matter. Put the narrow `hasRole` rule above the broad one.',
    },
    {
      q: 'The user is built like this and the rule below protects `/reports`. What does the user get?',
      code: `User.withUsername("ana").password("{noop}pw").roles("ADMIN").build();

http.authorizeHttpRequests(a -> a
    .requestMatchers("/reports/**").hasAuthority("ADMIN")
    .anyRequest().authenticated());`,
      options: [
        '`403`: `roles("ADMIN")` grants the authority `ROLE_ADMIN`, not `ADMIN`',
        'Access, because `hasAuthority` and `hasRole` are the same check',
        '`401`: the password encoding is invalid',
        'Startup fails: `hasAuthority` cannot be used with roles',
      ],
      answer: 0,
      explain: 'Roles are authorities with a `ROLE_` prefix. `hasRole("ADMIN")` or `hasAuthority("ROLE_ADMIN")` would match; `hasAuthority("ADMIN")` does not.',
    },
    {
      q: 'What happens with this rule in Spring Security 6?',
      code: `http.authorizeHttpRequests(a -> a
    .requestMatchers("/admin/**").hasRole("ROLE_ADMIN")
    .anyRequest().authenticated());`,
      options: [
        '`IllegalArgumentException` while building the chain: the role must not start with `ROLE_`',
        'It checks for the authority `ROLE_ROLE_ADMIN`, so nobody gets in',
        'It works the same as `hasRole("ADMIN")`',
        'It checks for the authority `ROLE_ADMIN` and logs a warning',
      ],
      answer: 0,
      explain: '`hasRole` adds the prefix itself and rejects a value that already has it, suggesting `hasAuthority` instead.',
    },
    {
      q: 'What does this print?',
      code: `PasswordEncoder enc = new BCryptPasswordEncoder();
String h1 = enc.encode("secret");
String h2 = enc.encode("secret");
System.out.println(h1.equals(h2) + " " + enc.matches("secret", h1));`,
      options: ['`false true`', '`true true`', '`false false`', '`true false`'],
      answer: 0,
      explain: 'BCrypt generates a random salt for every `encode` and stores it inside the hash, so hashes differ. `matches` reads the salt from the stored hash and recomputes.',
    },
    {
      q: 'Users were stored with plain BCrypt hashes (`$2a$10$...`, no prefix). The app now uses this encoder. What happens at login?',
      code: `@Bean
PasswordEncoder passwordEncoder() {
    return PasswordEncoderFactories.createDelegatingPasswordEncoder();
}`,
      options: [
        '`IllegalArgumentException`: the delegating encoder needs an `{id}` prefix such as `{bcrypt}` to pick an algorithm',
        'It works: the delegating encoder detects BCrypt from the `$2a$` marker',
        'Login fails with `BadCredentialsException` but no error is logged',
        'It re-hashes the stored value and logs the user in',
      ],
      answer: 0,
      explain: 'Without a default for unprefixed hashes it cannot choose a delegate and throws. Migrate the column to `{bcrypt}$2a$...`, or call `setDefaultPasswordEncoderForMatches(new BCryptPasswordEncoder())`.',
    },
    {
      q: '`@EnableMethodSecurity` is on. A user with only `ROLE_USER` calls `cleanup()` through the injected bean. What happens?',
      code: `@Service
public class InvoiceService {
    @PreAuthorize("hasRole('ADMIN')")
    public void deleteAll() { repo.deleteAll(); }

    public void cleanup() {
        deleteAll();
    }
}`,
      options: [
        '`deleteAll()` runs: the internal call bypasses the security proxy',
        '`AccessDeniedException` from `deleteAll()`',
        '`AccessDeniedException` from `cleanup()`, because the class has a secured method',
        'Startup fails: a class cannot mix secured and unsecured methods',
      ],
      answer: 0,
      explain: 'Method security is AOP advice on a proxy. `cleanup()` calls `this.deleteAll()` on the real object, so the check never runs. Move the secured method to another bean or check in `cleanup()`.',
    },
    {
      q: 'What happens when the application starts?',
      code: `http.authorizeHttpRequests(a -> a
    .anyRequest().authenticated()
    .requestMatchers("/public/**").permitAll());`,
      options: [
        '`IllegalStateException`: rules cannot be added after `anyRequest()`',
        'It starts; `/public/**` is open because `permitAll` is more specific',
        'It starts; `/public/**` requires login because `anyRequest` comes first',
        'It starts, and the last rule replaces the first',
      ],
      answer: 0,
      explain: '`anyRequest()` must be the last rule; Spring Security refuses to configure matchers after it, since they could never match.',
    },
    {
      q: 'With `DaoAuthenticationProvider` defaults, someone logs in with a username that does not exist. Which exception reaches the failure handler?',
      options: [
        '`BadCredentialsException`, the same as for a wrong password',
        '`UsernameNotFoundException`',
        '`ProviderNotFoundException`',
        '`NullPointerException` from the password encoder',
      ],
      answer: 0,
      explain: '`hideUserNotFoundExceptions` is `true` by default, so the provider reports an unknown user as bad credentials. Distinct errors would let attackers enumerate accounts.',
    },
    {
      q: 'A Boot 3 app adds `spring-boot-starter-security` and defines no user store, `AuthenticationManager` or provider. What happens?',
      options: [
        'Boot creates one in-memory user named `user` with a random password printed in the log, and every endpoint requires login',
        'All endpoints stay open until a user store is configured',
        'Startup fails until a `UserDetailsService` bean is declared',
        'Boot creates a user `admin` with password `admin`',
      ],
      answer: 0,
      explain: '`UserDetailsServiceAutoConfiguration` backs off as soon as you declare your own `UserDetailsService`, provider or manager. Until then it provides the generated-password user.',
    },
    {
      q: 'A `ProviderManager` holds a `JwtAuthenticationProvider` and a `DaoAuthenticationProvider`. How does it decide which one handles a `UsernamePasswordAuthenticationToken`?',
      options: [
        'It calls `supports(token.getClass())` on each provider in order and only tries those that return true',
        'It always tries every provider and requires all of them to succeed',
        'It picks the provider annotated with `@Primary`',
        'It uses the provider registered last',
      ],
      answer: 0,
      explain: 'Each provider declares the token types it understands. The first supporting provider that returns a result wins; the JWT provider is skipped for a username/password token.',
    },
    {
      q: '`@EnableMethodSecurity` is used with no attributes. A user with only `ROLE_USER` calls this through the proxy. What happens?',
      code: `@Service
class RefundService {
    @Secured("ROLE_ADMIN")
    public void refund(long paymentId) { /* ... */ }
}`,
      options: [
        'The method runs: `@Secured` is only enforced with `@EnableMethodSecurity(securedEnabled = true)`',
        '`AccessDeniedException`, because `@Secured` is always on',
        'Startup fails because `@Secured` is removed in Spring Security 6',
        'The method runs, but a warning is logged on every call',
      ],
      answer: 0,
      explain: 'Only the pre/post annotations are on by default. `@Secured` and JSR-250 annotations (`@RolesAllowed`) need `securedEnabled = true` and `jsr250Enabled = true`.',
    },
    {
      q: 'The controller method has `@PreAuthorize("hasRole(\'ADMIN\')")` and this advice exists. A `USER` calls the endpoint. What status do they get?',
      code: `@RestControllerAdvice
class GlobalErrors {
    @ExceptionHandler(Exception.class)
    ResponseEntity<String> any(Exception e) {
        return ResponseEntity.status(500).body("error");
    }
}`,
      options: [
        '`500`: the advice catches the `AccessDeniedException` before it can reach `ExceptionTranslationFilter`',
        '`403`: Spring Security exceptions always bypass `@ExceptionHandler`',
        '`401`, because method security failures mean the user is unknown',
        '`200` with an empty body',
      ],
      answer: 0,
      explain: 'The exception is thrown inside `DispatcherServlet`, so MVC exception handlers see it first. Rethrow `AccessDeniedException` (or map it to `403`) in a catch-all handler.',
    },
    {
      q: 'What does this print after a successful login?',
      code: `Authentication result = authenticationManager.authenticate(
    UsernamePasswordAuthenticationToken.unauthenticated("ana", "pw"));
System.out.println(result.isAuthenticated() + " " + result.getCredentials());`,
      options: ['`true null`', '`true pw`', '`false pw`', '`true {bcrypt}$2a$10$...`'],
      answer: 0,
      explain: '`ProviderManager` erases credentials from the result by default (`eraseCredentialsAfterAuthentication`), so the raw password does not linger in the session.',
    },
    {
      q: 'Default ordering (`@EnableMethodSecurity`, `@EnableTransactionManagement` with no `order`). A user who does not own invoice 7 calls this through the proxy. What happens?',
      code: `@Transactional
@PostAuthorize("returnObject.ownerEmail == authentication.name")
public Invoice markViewed(long id) {
    Invoice inv = repo.findById(id).orElseThrow();
    inv.setViewed(true);
    return inv;
}`,
      options: [
        'The body runs and the transaction commits, then `AccessDeniedException` is thrown, so the change is saved',
        'The check runs before the body, so nothing is loaded',
        'The body runs, the check fails, and the transaction rolls back',
        '`@PostAuthorize` cannot be combined with `@Transactional`',
      ],
      answer: 0,
      explain: '`@PostAuthorize` checks the return value, so the body runs first. The security interceptor (order 500) wraps the transaction interceptor (lowest precedence), so the commit has already happened when the check fails. Prefer `@PreAuthorize` for anything with side effects.',
    },
    {
      q: 'A request has valid credentials, but the user lacks the role a URL needs. Which status code is correct, and why?',
      options: [
        '`403`: identity is known, the action is not allowed',
        '`401`: any security failure means unauthorized',
        '`404`: hide the resource from users without the role',
        '`400`: the request is invalid for this user',
      ],
      answer: 0,
      explain: '`401` means "authenticate first" (no or bad credentials). `403` means authentication succeeded but authorization failed. Spring Security maps them through the entry point and the access-denied handler.',
    },
  ],
  'spring-security-sessions-csrf': [
    {
      q: 'Default CSRF settings. A logged-in user\'s browser sends this request with a valid `JSESSIONID` cookie and no token. What happens?',
      code: `POST /transfer HTTP/1.1
Cookie: JSESSIONID=8F2C...
Content-Type: application/x-www-form-urlencoded

to=acct-42&amount=500`,
      options: [
        '`403`: `CsrfFilter` finds no token for an unsafe method',
        '`200`: the session cookie proves who the user is',
        'A redirect to `/login`',
        '`400`: the body is missing a required field',
      ],
      answer: 0,
      explain: 'The cookie authenticates, but CSRF exists precisely because browsers send cookies automatically. Without the `_csrf` parameter or `X-CSRF-TOKEN` header, the request is denied.',
    },
    {
      q: 'CSRF protection is on (defaults). Why is this endpoint still vulnerable to a forged cross-site request?',
      code: `@GetMapping("/payments/{id}/cancel")
String cancel(@PathVariable long id) {
    payments.cancel(id);
    return "redirect:/payments";
}`,
      options: [
        '`CsrfFilter` does not check `GET`, so an `img` tag or link on another site can trigger it',
        'Path variables are excluded from CSRF checks',
        'It is not vulnerable: CSRF protection covers all methods',
        'Redirect responses skip `CsrfFilter`',
      ],
      answer: 0,
      explain: '`GET`, `HEAD`, `TRACE` and `OPTIONS` are treated as safe and never need a token. State changes must use `POST`/`PUT`/`DELETE`.',
    },
    {
      q: 'When is `.csrf(csrf -> csrf.disable())` a reasonable choice?',
      options: [
        'For a stateless API whose clients authenticate with an `Authorization: Bearer` header and no cookies',
        'For any JSON API, because browsers cannot send JSON cross-site',
        'For a server-rendered app using form login, to simplify the forms',
        'Whenever CORS is configured, since CORS blocks cross-site requests',
      ],
      answer: 0,
      explain: 'CSRF abuses credentials the browser attaches by itself (cookies, Basic auth cached by the browser). A header token that your JavaScript must add explicitly cannot be forged that way.',
    },
    {
      q: 'Spring Security 6 defaults otherwise. The SPA reads the `XSRF-TOKEN` cookie and sends its raw value in `X-XSRF-TOKEN`. What happens on `POST`?',
      code: `http.csrf(csrf -> csrf
    .csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse()));`,
      options: [
        '`403`: the default `XorCsrfTokenRequestAttributeHandler` expects a masked token, not the raw cookie value',
        '`200`: the header matches the cookie',
        '`403`: the cookie repository only accepts the `_csrf` form parameter',
        '`200`, but only if the request also has `X-CSRF-TOKEN`',
      ],
      answer: 0,
      explain: 'Since 6.0 the default handler XOR-masks tokens for BREACH protection. For an SPA echoing the cookie, set `.csrfTokenRequestHandler(new CsrfTokenRequestAttributeHandler())` or use a handler that accepts both forms.',
    },
    {
      q: 'What does Spring Security do to the session by default when a user logs in with form login?',
      options: [
        'Calls `changeSessionId()`: same session data, new id, so a planted pre-login id is useless',
        'Nothing; the same session id is kept for the life of the browser',
        'Invalidates the session and discards all attributes',
        'Copies the session into a signed cookie',
      ],
      answer: 0,
      explain: 'This is session-fixation protection (`sessionFixation().changeSessionId()`). `migrateSession()` and `newSession()` are alternatives; `none()` turns it off.',
    },
    {
      q: 'Spring Security 6, default session policy, nothing else touches the session. After a successful request with HTTP Basic, does `request.getSession(false)` return a session?',
      code: `http.authorizeHttpRequests(a -> a.anyRequest().authenticated())
    .httpBasic(Customizer.withDefaults());`,
      options: [
        'No: Basic authentication stores the context only for the current request, so every request re-authenticates',
        'Yes: every successful authentication is saved to a new session',
        'Yes, but only if the user has a role',
        'No, and the next request with the same header gets `401`',
      ],
      answer: 0,
      explain: 'In 6.x saving is explicit and `BasicAuthenticationFilter` uses a request-attribute repository by default. In Spring 5 the context was saved to the session at the end of every request.',
    },
    {
      q: 'Spring Security 6. After this endpoint returns `ok`, the client\'s next request with the same session is anonymous. Why?',
      code: `@PostMapping("/api/login")
String login(@RequestParam String u, @RequestParam String p) {
    Authentication auth = authManager.authenticate(
        UsernamePasswordAuthenticationToken.unauthenticated(u, p));
    SecurityContext ctx = SecurityContextHolder.createEmptyContext();
    ctx.setAuthentication(auth);
    SecurityContextHolder.setContext(ctx);
    return "ok";
}`,
      options: [
        'The context is never saved: you must also call `securityContextRepository.saveContext(ctx, req, res)`',
        '`createEmptyContext()` creates a context that cannot hold an authenticated user',
        'The `AuthenticationManager` returned an unauthenticated token',
        'The session id changed, so the client\'s cookie is invalid',
      ],
      answer: 0,
      explain: '`SecurityContextHolder` is cleared at the end of the request. In 6.x nothing copies it to the session unless you save it through a `SecurityContextRepository` such as `HttpSessionSecurityContextRepository`.',
    },
    {
      q: 'There is no `CorsConfigurationSource` bean and no `.cors()` call; CORS is configured only with `@CrossOrigin` on the controller. The SPA\'s preflight hits this chain. What happens?',
      code: `http.authorizeHttpRequests(a -> a.anyRequest().authenticated())
    .httpBasic(Customizer.withDefaults());

// browser sends:
// OPTIONS /api/orders
// Origin: https://app.example.com
// Access-Control-Request-Method: POST`,
      options: [
        '`401`: the preflight carries no credentials and is rejected before Spring MVC can apply `@CrossOrigin`',
        'Spring MVC answers the preflight, because `OPTIONS` skips the security chain',
        '`200` with CORS headers from `@CrossOrigin`',
        '`403` from `CsrfFilter`',
      ],
      answer: 0,
      explain: 'Security filters run before `DispatcherServlet`. Add `.cors(Customizer.withDefaults())` so `CorsFilter` handles preflights near the start of the chain (it can reuse the MVC CORS config).',
    },
    {
      q: 'Why does CORS not protect a cookie-session app against CSRF?',
      options: [
        'A plain HTML form `POST` is sent without a preflight; CORS only stops the attacker\'s script from reading the response',
        'CORS headers are only checked by servers, not browsers',
        'CORS only applies to `GET` requests',
        'CORS is disabled by default in Spring Security 6',
      ],
      answer: 0,
      explain: 'Simple cross-site requests (form posts) are sent and executed by the server regardless of CORS. The CSRF token is what stops the server acting on them.',
    },
    {
      q: 'What happens when a cross-origin request is checked against this configuration?',
      code: `CorsConfiguration c = new CorsConfiguration();
c.setAllowedOrigins(List.of("*"));
c.setAllowCredentials(true);`,
      options: [
        '`IllegalArgumentException`: with credentials allowed, origins cannot be `*`; list them or use `allowedOriginPatterns`',
        'All origins are allowed, with cookies',
        'Credentials are silently ignored for every origin',
        'Only same-origin requests are allowed',
      ],
      answer: 0,
      explain: 'Browsers reject `Access-Control-Allow-Origin: *` on credentialed responses, so Spring refuses the combination. `allowedOriginPatterns` echoes the matching origin back instead.',
    },
    {
      q: 'What is the difference between `SessionCreationPolicy.NEVER` and `STATELESS`?',
      options: [
        '`NEVER` uses a session if one already exists but never creates one; `STATELESS` never creates or uses one for the security context',
        'They are identical',
        '`NEVER` disables cookies; `STATELESS` disables CSRF',
        '`STATELESS` invalidates existing sessions on every request',
      ],
      answer: 0,
      explain: 'With `NEVER`, a session created elsewhere in the app can still carry the login. `STATELESS` ignores sessions entirely, so every request must carry its own credentials.',
    },
    {
      q: '`sessionManagement(s -> s.maximumSessions(1))` with an `HttpSessionEventPublisher` bean. A user logged in on a laptop now logs in on a phone. What happens by default?',
      options: [
        'The phone login succeeds and the laptop session is expired',
        'The phone login is rejected',
        'Both sessions stay active until one times out',
        'Both sessions are invalidated',
      ],
      answer: 0,
      explain: 'The default expires the oldest session. `.maxSessionsPreventsLogin(true)` flips it to reject the new login instead.',
    },
    {
      q: 'Form login with CSRF enabled (defaults). A user clicks a plain link to `GET /logout`. Are they logged out?',
      options: [
        'No: with CSRF on, `LogoutFilter` only handles `POST /logout` (the default setup shows a confirmation page for `GET`)',
        'Yes: `/logout` accepts any method',
        'Yes, but the session is kept',
        'No: the request gets `405 Method Not Allowed` from Spring MVC',
      ],
      answer: 0,
      explain: 'A logout via `GET` could be forged by any site, so Spring Security requires a `POST` with a CSRF token when CSRF protection is enabled.',
    },
    {
      q: 'Spring Security 6 defaults. You reload a page with a form twice and the hidden `_csrf` value differs each time. Why do both values still work?',
      options: [
        'Each render XOR-masks the same session secret with fresh random bytes; the server unmasks before comparing',
        'A new token is stored on each render and old ones are kept in a list',
        'The token is ignored for logged-in users',
        'The second render replaced the session, so only the newer value works',
      ],
      answer: 0,
      explain: '`XorCsrfTokenRequestAttributeHandler` changes the encoding, not the secret, to defeat BREACH-style compression attacks. The stored token stays the same until login or logout.',
    },
    {
      q: 'Spring Security 6 with `CookieCsrfTokenRepository.withHttpOnlyFalse()`. The SPA calls `GET /api/me`, which never touches the token, and finds no `XSRF-TOKEN` cookie. Why?',
      options: [
        'Token loading is deferred: the cookie is only written once something reads the `CsrfToken`',
        'Cookies are only set on `POST` responses',
        'The cookie repository writes the token into the session instead',
        '`withHttpOnlyFalse()` hides the cookie from the browser',
      ],
      answer: 0,
      explain: 'Since 6.0 the token is generated lazily to avoid touching the session or cookies on every request. SPAs typically add a small filter or endpoint that calls `csrfToken.getToken()` to force it.',
    },
  ],
}
