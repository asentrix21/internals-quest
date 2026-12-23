## The idea

Once a user has logged in, three browser-level concerns decide whether your app is safe:

- **Sessions**: how the login survives to the next request. In a servlet app this is a server-side `HttpSession` identified by a `JSESSIONID` cookie.
- **CSRF**: because the browser sends that cookie automatically, another site can make the browser send a `POST` to your app *as the user*. Spring Security blocks this by requiring a secret token on state-changing requests.
- **CORS**: the browser blocks JavaScript on `https://app.example.com` from reading responses from `https://api.example.com` unless the API opts in with CORS headers.

CSRF protection is on by default; CORS is opt-in.

## How it works inside

**Saving the login.** `SecurityContextHolderFilter` loads the `SecurityContext` at the start of each request through a `SecurityContextRepository`. The default repository looks first in a request attribute, then in the `HttpSession`. In Spring Security 6 saving is **explicit**: form login saves the context into the session after it authenticates; HTTP Basic does not, so each Basic request re-authenticates and no session is created for it. (In Spring 5, `SecurityContextPersistenceFilter` saved the context into the session automatically at the end of every request.)

**Session fixation.** When the user logs in, the session strategy calls `HttpServletRequest.changeSessionId()`: the session keeps its attributes but gets a new id, so an id an attacker planted before login becomes useless. This is the default (`sessionFixation().changeSessionId()`).

**Creation policy.** `sessionCreationPolicy(...)` takes `IF_REQUIRED` (default: create when needed), `ALWAYS`, `NEVER` (use an existing one, never create) or `STATELESS` (never create or use one for the login).

**CSRF, step by step:**

```text
GET /transfer-form
  CsrfFilter: token is deferred; created only if something reads it
  view renders hidden input _csrf=<masked token>  → token stored in HttpSession
POST /transfer  (cookie JSESSIONID + _csrf param or X-CSRF-TOKEN header)
  CsrfFilter: method is POST → load expected token from session
              compare with request token → match: continue
              missing/mismatch → AccessDeniedException → 403
evil.example auto-submits a form to /transfer
  browser sends JSESSIONID, but evil.example can't read the token → 403
```

- Only "unsafe" methods are checked; `GET`, `HEAD`, `TRACE` and `OPTIONS` are not. So a `GET` that changes state is never protected.
- Spring Security 6 sends a **masked** token (`XorCsrfTokenRequestAttributeHandler`): a fresh random encoding of the same secret each time, to resist BREACH-style compression attacks.
- The token is replaced after login, and with CSRF enabled `/logout` only works as a `POST`.
- Modern browsers default cookies to `SameSite=Lax`, which blocks many cross-site `POST`s. Treat that as defence in depth, not a replacement for the token.

**CORS.** For a cross-origin call that is not "simple" (JSON body, `Authorization` header, `PUT`), the browser first sends a **preflight** `OPTIONS` request with `Origin` and `Access-Control-Request-Method` but **no credentials**. If that reached `AuthorizationFilter` it would get `401` and the real call would never be sent. `.cors(...)` adds a `CorsFilter` near the start of the chain, before CSRF and authentication: it answers valid preflights directly, rejects unknown origins with `403`, and adds `Access-Control-Allow-Origin` to real responses. It reads a `CorsConfigurationSource` bean, or Spring MVC's CORS config if there is none.

## Code you will write

A browser app on the same site, using a cookie-based CSRF token that JavaScript can read:

```java
@Bean
SecurityFilterChain web(HttpSecurity http) throws Exception {
    http
        .authorizeHttpRequests(auth -> auth.anyRequest().authenticated())
        .formLogin(Customizer.withDefaults())
        .sessionManagement(s -> s
            .sessionFixation(f -> f.changeSessionId())        // the default, shown for clarity
            .maximumSessions(1))                               // also declare an HttpSessionEventPublisher bean
        .csrf(csrf -> csrf
            .csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse())  // cookie XSRF-TOKEN
            .csrfTokenRequestHandler(new CsrfTokenRequestAttributeHandler()));   // accept raw value in X-XSRF-TOKEN
    return http.build();
}
```

A stateless token API called from another origin:

```java
@Bean
@Order(1)
SecurityFilterChain api(HttpSecurity http) throws Exception {
    http
        .securityMatcher("/api/**")
        .authorizeHttpRequests(auth -> auth.anyRequest().authenticated())
        .httpBasic(Customizer.withDefaults())                  // or oauth2ResourceServer(...)
        .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .csrf(csrf -> csrf.disable())                          // no cookies → no CSRF risk
        .cors(Customizer.withDefaults());
    return http.build();
}

@Bean
CorsConfigurationSource corsConfigurationSource() {
    CorsConfiguration c = new CorsConfiguration();
    c.setAllowedOrigins(List.of("https://app.example.com"));
    c.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE"));
    c.setAllowedHeaders(List.of("Authorization", "Content-Type"));
    UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
    source.registerCorsConfiguration("/api/**", c);
    return source;
}
```

Server-rendered forms built with Thymeleaf `th:action` or the Spring `form:form` JSP tag include the hidden `_csrf` field for you.

## Coming from Rails

| Rails | Spring |
|---|---|
| `session[:user_id]`, cookie store | `HttpSession` on the server + `JSESSIONID` cookie (Spring Session for Redis/JDBC) |
| `reset_session` on login | `changeSessionId()` session-fixation protection, automatic |
| `protect_from_forgery with: :exception` | `CsrfFilter`, on by default, `403` on failure |
| `authenticity_token` / `csrf_meta_tags` | `_csrf` param / `X-CSRF-TOKEN` header / `CsrfToken` request attribute |
| `skip_forgery_protection` for an API | `.csrf(csrf -> csrf.disable())` or `ignoringRequestMatchers("/webhooks/**")` |
| `rack-cors` initializer | `CorsConfigurationSource` + `.cors(...)` |

Where it breaks: Rails' default cookie store keeps session data in the signed, encrypted cookie itself, so any server can read it. A servlet `HttpSession` lives in one server's memory unless you add Spring Session or sticky sessions. And Rails `reset_session` drops all data, while `changeSessionId` keeps it.

## Gotchas

- **Disabling CSRF on a cookie-session app** "because the API calls fail". Send the token instead.
- **SPA with `CookieCsrfTokenRepository` and the default handler.** Echoing the raw cookie value in `X-XSRF-TOKEN` gets `403`, because the default handler expects the masked value. Use the plain `CsrfTokenRequestAttributeHandler` (or a handler that accepts both), and note the cookie is only written once something reads the deferred token.
- **CORS is not CSRF protection.** A plain HTML form `POST` is sent without a preflight; CORS only stops the attacker's script from *reading* the response.
- **`allowCredentials(true)` with origin `*`** is rejected; list origins or use `allowedOriginPatterns`.
- **Configuring CORS only in Spring MVC** (`@CrossOrigin`) without `.cors()` in the chain: the preflight can be rejected by security before MVC sees it.

## Interview questions

- **What is CSRF and how does Spring prevent it?** A third-party site makes the browser send an authenticated request using its cookies. Spring requires a per-session secret token on unsafe methods that the attacker's page cannot read, and returns `403` without it.
- **When is it safe to disable CSRF?** When the endpoint is not authenticated by anything the browser sends automatically, such as a stateless API using an `Authorization: Bearer` header.
- **What is session fixation, and what does Spring do?** An attacker gets a victim to log in with a session id the attacker knows. On login Spring changes the session id, so the old one is worthless.
- **What does `SessionCreationPolicy.STATELESS` do?** Spring Security neither creates nor uses an `HttpSession` to store the security context; every request must authenticate itself.
- **Why must the CORS filter run before authentication?** Preflight `OPTIONS` requests carry no credentials, so an authentication check would reject them and the browser would never send the real request.

## Try it

Make a form-login app with one `@PostMapping("/transfer")` and a user `ana`/`pw`. Drive it with `curl` and a cookie jar so you can see each step:

```text
curl -c jar -b jar -s http://localhost:8080/login | grep _csrf      # copy the token value
curl -c jar -b jar -i -d "username=ana&password=pw&_csrf=TOKEN" http://localhost:8080/login
curl -c jar -b jar -i -X POST http://localhost:8080/transfer            # 403: session cookie, no token
```

Compare the `JSESSIONID` in `jar` before and after login (it changes). Then disable CSRF, restart and repeat: the last `POST` now succeeds with only the cookie, which is what a forged cross-site form relies on.
