## The idea

Two different questions, two different failures:

- **Authentication**: *who are you?* Failing it gives **`401 Unauthorized`** (or a redirect to the login page).
- **Authorization**: *are you allowed to do this?* Failing it gives **`403 Forbidden`**.

Spring Security keeps them in separate components. Authentication is done by an **`AuthenticationManager`**, which turns "a claim" (a username and password, a token) into a trusted **`Authentication`** with a list of **`GrantedAuthority`**s. Authorization reads those authorities, either per URL (`authorizeHttpRequests`, checked by `AuthorizationFilter`) or per method (`@PreAuthorize`, checked by an AOP proxy).

## How it works inside

A form login or HTTP Basic request goes through this path:

```text
UsernamePasswordAuthenticationFilter / BasicAuthenticationFilter
  │ builds UsernamePasswordAuthenticationToken.unauthenticated("ana", "pw")
  ▼
AuthenticationManager  (implementation: ProviderManager)
  │ for each AuthenticationProvider: if provider.supports(tokenType) → try it
  ▼
DaoAuthenticationProvider
  1. userDetailsService.loadUserByUsername("ana")   → UserDetails (hash, authorities, flags)
  2. check locked / disabled / expired
  3. passwordEncoder.matches("pw", storedHash)
  4. return UsernamePasswordAuthenticationToken.authenticated(user, null, authorities)
  ▼
filter stores it in SecurityContextHolder (and the session, for form login)
```

Details that matter:

1. **`ProviderManager`** holds a list of `AuthenticationProvider`s. Each declares which token type it `supports`. The first that returns a result wins. After a `BadCredentialsException` the manager tries the remaining providers and rethrows the last failure; an account-status error (locked, disabled) stops it at once. It can also delegate to a parent manager.
2. **`DaoAuthenticationProvider`** is the username/password provider. An unknown username is reported as `BadCredentialsException`, the same as a wrong password, so attackers cannot probe which accounts exist.
3. After success, `ProviderManager` **erases credentials**: the returned token's password is `null`.
4. **Passwords** are checked with a `PasswordEncoder`, never `equals`. `BCryptPasswordEncoder` stores a random salt inside the hash, so encoding the same password twice gives two different strings; `matches` still works. `PasswordEncoderFactories.createDelegatingPasswordEncoder()` writes `{bcrypt}$2a$10$...` and can verify old hashes with other prefixes, which makes algorithm migration possible. A stored hash with no `{id}` prefix makes it throw `IllegalArgumentException`.
5. **Spring Boot defaults.** With no `UserDetailsService`, `AuthenticationProvider` or `AuthenticationManager` bean, Boot creates one in-memory user named `user` and logs a generated password. Declare a `UserDetailsService` bean (and a `PasswordEncoder` bean) and Spring Security wires a `DaoAuthenticationProvider` for you.

Authorization, URL level: `AuthorizationFilter` passes the request to an `AuthorizationManager` built from your rules. **Rules are checked top to bottom and the first matching one decides.** `anyRequest()` must be last; adding a rule after it fails at startup.

Roles are just authorities with a prefix. `roles("ADMIN")` on a `User` creates the authority `ROLE_ADMIN`. `hasRole("ADMIN")` checks for `ROLE_ADMIN`; `hasAuthority("ADMIN")` checks for exactly `ADMIN`. `hasRole("ROLE_ADMIN")` throws `IllegalArgumentException` at startup.

Authorization, method level: `@EnableMethodSecurity` registers AOP advice for `@PreAuthorize`, `@PostAuthorize`, `@PreFilter` and `@PostFilter` (on by default) and, with `securedEnabled = true`, `@Secured`. The bean you inject is a **proxy**; it evaluates the SpEL expression before (or after) calling your method and throws `AccessDeniedException` on failure, which `ExceptionTranslationFilter` turns into `403`. Being a proxy, it has the same limit as `@Transactional`: a call from another method in the same class skips the check.

## Code you will write

```java
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
class SecurityConfig {

    @Bean
    PasswordEncoder passwordEncoder() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }

    @Bean
    UserDetailsService userDetailsService(AppUserRepository users) {
        return username -> users.findByEmail(username)
            .map(u -> User.withUsername(u.getEmail())
                .password(u.getPasswordHash())          // "{bcrypt}$2a$10$..."
                .roles(u.getRole())                     // "ADMIN" → ROLE_ADMIN
                .disabled(!u.isActive())
                .build())
            .orElseThrow(() -> new UsernameNotFoundException(username));
    }

    @Bean
    SecurityFilterChain web(HttpSecurity http) throws Exception {
        http
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.GET, "/products/**").permitAll()
                .requestMatchers("/admin/**").hasRole("ADMIN")
                .requestMatchers("/reports/**").hasAuthority("REPORTS_READ")
                .anyRequest().authenticated())
            .formLogin(Customizer.withDefaults());
        return http.build();
    }
}

@Service
class InvoiceService {
    @PreAuthorize("hasRole('ADMIN') or #ownerEmail == authentication.name")
    public List<Invoice> invoicesFor(String ownerEmail) { /* ... */ return List.of(); }

    @PostAuthorize("returnObject.ownerEmail == authentication.name")
    public Invoice find(long id) { /* ... */ return null; }
}
```

`#ownerEmail` refers to the method parameter by name, which needs the `-parameters` compiler flag (Boot's build plugins set it).

## Coming from Rails

| Rails | Spring Security |
|---|---|
| `has_secure_password` / bcrypt gem | `PasswordEncoder` (`BCryptPasswordEncoder`) |
| Devise `database_authenticatable` | `DaoAuthenticationProvider` + your `UserDetailsService` |
| Warden strategies | `AuthenticationProvider`s inside `ProviderManager` |
| Pundit / CanCanCan policies | `authorizeHttpRequests` rules and `@PreAuthorize` |
| `authorize @invoice` in an action | `@PostAuthorize("returnObject...")` or a check in the service |
| `rescue_from Pundit::NotAuthorizedError` | `ExceptionTranslationFilter` → `AccessDeniedHandler` |

Where it breaks: Pundit's `authorize` is an explicit call you can see. `@PreAuthorize` is applied by a proxy, so it silently does nothing on `private` methods or internal calls. Devise uses your `User` model directly; Spring wants a `UserDetails` view of it, so map your entity instead of making the JPA entity implement the interface.

## Gotchas

- **`hasRole` vs `hasAuthority`.** Mixing up the `ROLE_` prefix is the top cause of "it should be allowed but I get 403".
- **Rule order.** `.requestMatchers("/admin/**").authenticated()` above `.requestMatchers("/admin/**").hasRole("ADMIN")` lets any logged-in user in. Specific rules first.
- **Self-invocation** skips `@PreAuthorize`, exactly as with `@Transactional`.
- **A catch-all `@ExceptionHandler(Exception.class)`** can catch `AccessDeniedException` thrown from a controller and return `500` instead of `403`. Rethrow it or handle it explicitly.
- **Comparing passwords with `equals`** or storing them unhashed. Always `encoder.matches`.
- **Spring 5 codebases** use `@EnableGlobalMethodSecurity(prePostEnabled = true)` and `authorizeRequests()`; both are deprecated in 6 in favour of `@EnableMethodSecurity` and `authorizeHttpRequests()`.

## Interview questions

- **Authentication vs authorization?** Authentication establishes identity (failure: `401`); authorization decides whether that identity may perform an action (failure: `403`).
- **How does `ProviderManager` work?** It iterates its `AuthenticationProvider`s, asks each whether it supports the token type, and returns the first successful result, falling back to a parent manager if none succeeds.
- **Why does BCrypt give a different hash each time?** It generates a random salt per encode and stores it in the hash; `matches` reads the salt back out to recompute.
- **What is `DelegatingPasswordEncoder` for?** It prefixes hashes with an algorithm id like `{bcrypt}` so you can verify old hashes and move to a new algorithm without a big-bang reset.
- **Why might `@PreAuthorize` not be enforced?** Method security is missing (`@EnableMethodSecurity`), or the call bypasses the proxy: self-invocation, a `private` method, or an object created with `new`.

## Try it

Add `@EnableMethodSecurity` and a service with `@PreAuthorize("hasRole('ADMIN')") delete()` plus a public `cleanup()` that calls `delete()` internally. Log in as a plain `USER`: call `delete()` through the controller (`403`), then `cleanup()` (succeeds). Fix it by moving `delete()` to another bean, and confirm `cleanup()` now gives `403`.
