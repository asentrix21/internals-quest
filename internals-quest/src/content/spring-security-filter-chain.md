## The idea

Spring Security is **a set of servlet filters** that run before your request reaches `DispatcherServlet` and your controllers. Every login check, `401`, `403`, CSRF check and "who is the current user?" lookup happens in one of those filters. Once you see the chain, almost every Spring Security puzzle becomes "which filter did this, and in what order?"

Three pieces carry the design:

- **`DelegatingFilterProxy`**: the one filter the servlet container knows about. It is a bridge from the container's world into the Spring context.
- **`FilterChainProxy`**: the Spring bean named `springSecurityFilterChain`. It owns one or more **`SecurityFilterChain`s** and picks the one that matches the request.
- **`SecurityContextHolder`**: where the result lives. Filters put an `Authentication` there; your code reads it.

In Spring Security 6 you configure all of this by declaring `@Bean SecurityFilterChain` methods with the lambda DSL. `WebSecurityConfigurerAdapter` was deprecated in 5.7 and **removed in 6.0**; so were `antMatchers`/`mvcMatchers` (use `requestMatchers`).

## How it works inside

```text
Servlet container (Tomcat)
  filter: CharacterEncodingFilter ...
  filter: DelegatingFilterProxy("springSecurityFilterChain")
            │ looks up the bean lazily, then delegates
            ▼
          FilterChainProxy
            ├─ firewall check (StrictHttpFirewall rejects odd URLs)
            ├─ chain 1: securityMatcher("/api/**")  ── first match wins
            └─ chain 2: any request
                  SecurityContextHolderFilter
                  HeaderWriterFilter
                  CorsFilter
                  CsrfFilter
                  LogoutFilter
                  UsernamePasswordAuthenticationFilter / BasicAuthenticationFilter
                  AnonymousAuthenticationFilter
                  ExceptionTranslationFilter
                  AuthorizationFilter
            │ finally: SecurityContextHolder cleared
            ▼
  DispatcherServlet → your @RestController
```

Step by step for one request:

1. Tomcat runs its filters. `DelegatingFilterProxy` is a plain `jakarta.servlet.Filter`, so Tomcat can call it, but it holds no logic. On first use it fetches the `springSecurityFilterChain` bean from the `ApplicationContext` and forwards to it. This is how a container-managed filter gets Spring features (DI, AOP, ordering). Spring Boot registers it for you.
2. `FilterChainProxy` walks its list of `SecurityFilterChain`s **in order** and uses the **first** whose matcher matches. Only that chain's filters run. A chain without `securityMatcher` matches every request, so it must come last; recent 6.x versions fail at startup if a catch-all chain shadows a later one.
3. `SecurityContextHolderFilter` loads any existing `SecurityContext` (for example from the `HttpSession`) through a `SecurityContextRepository`.
4. Authentication filters (form login, HTTP Basic, bearer token) look for credentials. If they find valid ones, they put an `Authentication` into the context.
5. `AnonymousAuthenticationFilter` puts an anonymous token there if nobody authenticated, so later code never sees `null`.
6. `AuthorizationFilter` (the last one) checks your `authorizeHttpRequests` rules. If access is denied it throws `AccessDeniedException`.
7. `ExceptionTranslationFilter`, which wraps everything after it, turns that exception into a response: anonymous user means "start authentication" (`401` or a redirect to `/login`); an authenticated user gets `403`.
8. After the request, `FilterChainProxy` clears `SecurityContextHolder`, because Tomcat reuses threads.

`SecurityContextHolder` is a static holder backed by a **`ThreadLocal`** by default. That is why `SecurityContextHolder.getContext().getAuthentication()` works anywhere on the request thread, and why it is empty on a thread you start yourself or an `@Async` executor unless you propagate it (for example `DelegatingSecurityContextExecutor`).

## Code you will write

```java
@Configuration
@EnableWebSecurity
class SecurityConfig {

    @Bean
    @Order(1)
    SecurityFilterChain api(HttpSecurity http) throws Exception {
        http
            .securityMatcher("/api/**")                       // this chain only sees /api/**
            .authorizeHttpRequests(auth -> auth.anyRequest().authenticated())
            .httpBasic(Customizer.withDefaults())
            .csrf(csrf -> csrf.disable())                     // stateless API, no cookies
            .addFilterBefore(new ApiKeyFilter(), BasicAuthenticationFilter.class);
        return http.build();
    }

    @Bean
    @Order(2)
    SecurityFilterChain web(HttpSecurity http) throws Exception {
        http
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/", "/login").permitAll()
                .anyRequest().authenticated())
            .formLogin(Customizer.withDefaults());
        return http.build();
    }
}

class ApiKeyFilter extends OncePerRequestFilter {
    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        String key = req.getHeader("X-Api-Key");
        if ("demo-key".equals(key)) {
            SecurityContext ctx = SecurityContextHolder.createEmptyContext();
            ctx.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(
                "batch-client", null, AuthorityUtils.createAuthorityList("ROLE_API")));
            SecurityContextHolder.setContext(ctx);
        }
        chain.doFilter(req, res);                             // always continue the chain
    }
}
```

Reading the user later, anywhere on the request thread:

```java
Authentication auth = SecurityContextHolder.getContext().getAuthentication();
String who = auth.getName();
```

In a controller, prefer a method parameter: `String me(Authentication auth)` or `@AuthenticationPrincipal UserDetails user`.

## Coming from Rails

| Rails | Spring Security |
|---|---|
| Rack middleware stack (`config.middleware`) | Servlet filters; Spring Security is one filter that expands into its own chain |
| Warden (the Rack middleware under Devise) | `FilterChainProxy` plus the authentication filters |
| `env['warden'].user` / `current_user` | `SecurityContextHolder.getContext().getAuthentication()` |
| `Current.user` (`ActiveSupport::CurrentAttributes`) | The `ThreadLocal` in `SecurityContextHolder`, cleared per request |
| `before_action :authenticate_user!` | `authorizeHttpRequests` rules checked by `AuthorizationFilter` |

Where it breaks: a `before_action` runs **inside** the controller and knows the action. Spring Security filters run **before** `DispatcherServlet` and only see the URL, method and headers. For per-method rules you add method security (next level). Rails also has one middleware stack for all requests, while Spring can run completely different chains for `/api/**` and the rest.

## Gotchas

- **Order of chains.** Put specific `securityMatcher` chains first with `@Order`, the catch-all last.
- **`securityMatcher` vs `requestMatchers`.** `securityMatcher` decides whether this chain handles the request at all; `requestMatchers` inside `authorizeHttpRequests` decides the rule within the chain.
- **Custom filter as a `@Component` in Boot.** Boot also registers every `Filter` bean with the servlet container, so it runs twice (once outside the security chain). Don't make it a bean, or disable the container registration with a `FilterRegistrationBean`.
- **Forgetting `chain.doFilter`.** The request silently stops with an empty `200`.
- **Losing the context on other threads.** `@Async`, `CompletableFuture.supplyAsync` and your own executors see no user unless you wrap them.
- **Spring 5 codebases** use `extends WebSecurityConfigurerAdapter` and `javax.servlet`; the concepts are the same, the DSL is not.

## Interview questions

- **What does `DelegatingFilterProxy` do?** It is a servlet filter registered with the container that looks up a Spring bean (by default `springSecurityFilterChain`) and delegates to it. It lets a Spring-managed bean act as a container filter.
- **How does `FilterChainProxy` choose a chain?** It checks each `SecurityFilterChain` in order and runs only the first one whose request matcher matches.
- **Where is the current user stored, and what are the risks?** In `SecurityContextHolder`, a `ThreadLocal` by default. It must be cleared after each request (Spring does this) and is not visible on other threads unless propagated.
- **What happens when an anonymous user hits a protected URL?** `AuthorizationFilter` throws `AccessDeniedException`; `ExceptionTranslationFilter` sees the user is anonymous and calls the `AuthenticationEntryPoint`, giving `401` or a redirect to the login page.
- **What replaced `WebSecurityConfigurerAdapter`?** Declaring `SecurityFilterChain` beans that build from an injected `HttpSecurity`, using the lambda DSL.

## Try it

In a Boot 3 app with `spring-boot-starter-security`, set `logging.level.org.springframework.security=TRACE` and call one protected and one public URL. The log lists each filter as it is invoked (`Invoking SecurityContextHolderFilter (3/15)`...). Then add a second chain with `securityMatcher("/api/**")` and watch the filter list change for `/api` requests. Finally, put the catch-all chain first and see the startup failure.
