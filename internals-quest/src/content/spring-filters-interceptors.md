## The idea

You need code that runs around many requests: a request id for logs, timing, an API-key check, auditing. Spring MVC gives you two hooks at two different layers:

- **Servlet `Filter`** (`jakarta.servlet.Filter`): part of the servlet spec, run by Tomcat **before** the request reaches `DispatcherServlet` and after it returns. It sees every request, including static files and paths no controller handles, and it can wrap or replace the request and response objects.
- **`HandlerInterceptor`**: a Spring MVC hook that runs **inside** `DispatcherServlet`, after a handler has been chosen. It knows *which controller method* will run, so it can read that method's annotations.

The rule of thumb: if the logic is about raw HTTP (bytes, headers, every URL), use a filter. If it is about the controller being called, use an interceptor.

## How it works inside

```text
Tomcat thread
  Filter A ──► Filter B ──► (security: FilterChainProxy) ──► DispatcherServlet
                                                               ├─ find handler (HandlerMethod)
                                                               ├─ I1.preHandle, I2.preHandle
                                                               ├─ controller method
                                                               ├─ I2.postHandle, I1.postHandle
                                                               ├─ exception resolvers / view render
                                                               └─ I2.afterCompletion, I1.afterCompletion
  Filter A ◄── Filter B ◄──────────────────────────────────── (unwinds)
```

**Filters are a chain of nested calls.** Each filter's `doFilter(request, response, chain)` decides whether to call `chain.doFilter(...)`. Code before that call runs on the way in, code after it on the way out, and an exception thrown by anything downstream passes back up through it. Skip `chain.doFilter` and the request ends right there: nothing downstream runs, and unless you wrote a response the client gets an empty 200.

In Boot, any `Filter` bean is registered automatically for all URLs. Order them with `@Order` or `Ordered`, or register a `FilterRegistrationBean` to set URL patterns and order explicitly. Extend Spring's `OncePerRequestFilter` so a filter does not run twice when a request is forwarded or re-dispatched (for example to `/error`). Spring Security plugs in as a single filter, `FilterChainProxy` (bean name `springSecurityFilterChain`), which runs its own internal chain; that is covered in the Spring Security module.

**Interceptors are three callbacks, not a wrapper.** The `HandlerExecutionChain` holds the interceptors that matched the path:

- `preHandle` runs in registration order. Return `false` and the chain stops: later interceptors and the controller do not run, and you are responsible for writing the response.
- `postHandle` runs in reverse order after the controller returns normally. For `@ResponseBody` and `ResponseEntity` methods the body has already been written and the response is usually committed, so changing headers there does nothing. Use `ResponseBodyAdvice` or a filter for that.
- `afterCompletion` runs in reverse order for every interceptor whose `preHandle` returned `true`, even on failure. Its `Exception` argument is the unresolved exception; if an `@ExceptionHandler` handled the error, it is `null`.

Because interceptors run inside `DispatcherServlet`'s `try` block, an exception thrown in `preHandle` goes through `@ControllerAdvice`. An exception thrown in a filter does not.

**Spring 5 note:** `HandlerInterceptorAdapter` was deprecated in 5.3 and removed in 6; implement `HandlerInterceptor` directly (its methods have defaults).

## Code you will write

```java
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
class RequestIdFilter extends OncePerRequestFilter {
    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res,
                                    FilterChain chain) throws ServletException, IOException {
        String id = Optional.ofNullable(req.getHeader("X-Request-Id"))
                .orElse(UUID.randomUUID().toString());
        MDC.put("requestId", id);                    // log lines now carry the id
        res.setHeader("X-Request-Id", id);           // set before the body is written
        try {
            chain.doFilter(req, res);
        } finally {
            MDC.remove("requestId");                 // pool threads are reused
        }
    }
}

@Retention(RetentionPolicy.RUNTIME) @Target(ElementType.METHOD)
@interface AuditAction { String value(); }

class AuditInterceptor implements HandlerInterceptor {
    @Override
    public void afterCompletion(HttpServletRequest req, HttpServletResponse res,
                                Object handler, Exception ex) {
        if (handler instanceof HandlerMethod hm && hm.hasMethodAnnotation(AuditAction.class)) {
            String action = hm.getMethodAnnotation(AuditAction.class).value();
            log.info("audit {} status={}", action, res.getStatus());
        }
    }
}

@Configuration
class WebConfig implements WebMvcConfigurer {
    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new AuditInterceptor()).addPathPatterns("/api/**");
    }
}
```

The `instanceof HandlerMethod` check matters: for static resources the handler is a `ResourceHttpRequestHandler`, not a controller method.

## Coming from Rails

| Rails | Spring |
|---|---|
| Rack middleware (`config.middleware.use`) | servlet `Filter` |
| `middleware.insert_before` | `@Order` / `FilterRegistrationBean.setOrder` |
| `before_action :authenticate` | `HandlerInterceptor.preHandle` |
| `after_action` | `postHandle` (normal return only) / `afterCompletion` (always) |
| `around_action` | a filter (or AOP); interceptors have no single "around" call |
| Warden / Devise middleware | Spring Security's `FilterChainProxy` |

Where it breaks: `before_action` is declared *in* the controller, with `only:`/`except:` by action name. Interceptors are registered centrally by URL pattern; for per-action behaviour you mark methods with an annotation and check it via `HandlerMethod`. In Rails, `render` inside a `before_action` halts the chain; in Spring you write the response yourself *and* return `false`.

## Gotchas

- **Forgetting `chain.doFilter`.** The request silently ends with an empty response.
- **Reading the body in a filter.** The input stream can be read once, so the controller then fails with "Required request body is missing". `ContentCachingRequestWrapper` only caches what the downstream code reads, so its content is available *after* `chain.doFilter`.
- **Changing headers in `postHandle` for REST endpoints.** The response is already committed.
- **Expecting `@ControllerAdvice` to handle filter exceptions.** It cannot; handle them in the filter or let the container's error page do it.
- **A `@Component` filter you only wanted in security.** Boot also registers it in the servlet chain, so it runs outside security too (a plain `Filter` runs twice). Register a `FilterRegistrationBean` for it with `setEnabled(false)`.

## Interview questions

- **Filter vs interceptor?** A filter is a servlet-container component that wraps the whole request around `DispatcherServlet` and can replace request/response objects; an interceptor is a Spring MVC callback that runs around a chosen handler and knows which controller method it is.
- **What happens if `preHandle` returns `false`?** Later interceptors and the handler are skipped, and `afterCompletion` runs only for the interceptors that already returned `true`.
- **When is `postHandle` not useful?** For `@ResponseBody`/`ResponseEntity` methods, because the body is written and committed before it runs.
- **Why `OncePerRequestFilter`?** A request can be dispatched more than once (forwards, error dispatch, async); it guarantees the filter logic runs once per request.
- **Where does Spring Security sit?** As one servlet filter, `FilterChainProxy`, in front of `DispatcherServlet`, which delegates to its own chain of security filters.

## Try it

Register two interceptors that log `pre`, `post` and `after` with their names, plus a filter that logs before and after `chain.doFilter`. Call an endpoint that succeeds, one that throws an exception handled by `@ExceptionHandler`, and one that throws an unhandled one. Write down the log order for each and check what `afterCompletion` receives as `ex`.
