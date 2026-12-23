## The idea

When a controller method throws, Spring MVC does not let the exception escape straight to Tomcat. `DispatcherServlet` catches it and asks a chain of **`HandlerExceptionResolver`s** to turn it into a response. You plug into that chain with three tools:

- **`@ExceptionHandler`** methods: "for this exception type, run this method and use its return value as the response."
- **`@ControllerAdvice`** / **`@RestControllerAdvice`**: a bean whose `@ExceptionHandler` methods apply to all controllers (or a chosen subset).
- **`ProblemDetail`** (Spring 6): a standard error body from RFC 9457 (which replaced RFC 7807), served as `application/problem+json`.

The goal is one consistent error format for the whole API, written once, instead of try/catch in every controller.

## How it works inside

`DispatcherServlet` wraps everything from `preHandle` through your method in a `try`. If something throws, `processDispatchResult` hands the exception to the resolvers in order; the first one that returns non-null wins:

```text
exception thrown inside DispatcherServlet
  1. ExceptionHandlerExceptionResolver
       a. @ExceptionHandler methods in the controller that threw   (local first)
       b. @ControllerAdvice beans, in @Order order:
            the FIRST advice with ANY matching handler wins;
            inside that advice, the closest exception type wins
  2. ResponseStatusExceptionResolver
       @ResponseStatus on the exception class, or ResponseStatusException
  3. DefaultHandlerExceptionResolver
       Spring MVC's own exceptions -> 400 / 404 / 405 / 406 / 415 ...
  none resolved -> exception leaves DispatcherServlet
       -> container error dispatch -> Boot's /error (BasicErrorController)
```

Two consequences of step 1b surprise people. First, advice ordering beats specificity *across* advice beans: if a higher-priority advice handles `RuntimeException` and a lower one handles `IllegalStateException`, the first one wins for an `IllegalStateException`. Second, a catch-all `@ExceptionHandler(RuntimeException.class)` also catches Spring's own runtime exceptions like `HttpMessageNotReadableException` and `MethodArgumentTypeMismatchException`, turning client 400s into your 500s. (`MethodArgumentNotValidException` and `MissingServletRequestParameterException` are checked exceptions, so they slip past a `RuntimeException` handler.)

**Return values** of an `@ExceptionHandler` are handled like controller return values: `ResponseEntity<...>`, a body with `@ResponseStatus` on the method, or a `ProblemDetail`, whose `status` becomes the response status.

**`ErrorResponse` and `ResponseEntityExceptionHandler`.** In Spring 6, Spring MVC's exceptions implement `ErrorResponse`, so each carries a status and a `ProblemDetail` body. `ResponseStatusException` extends `ErrorResponseException`. If your advice extends `ResponseEntityExceptionHandler`, all those built-in exceptions are rendered as `ProblemDetail` JSON, and you customise one by overriding its `handle...` method. Declaring your own `@ExceptionHandler` for a type it already handles fails at startup with "Ambiguous @ExceptionHandler method".

**What Boot adds.** Unresolved exceptions, and `response.sendError(...)` calls from `DefaultHandlerExceptionResolver`, go to `/error`, which renders `{timestamp, status, error, path}`. `server.error.include-message` defaults to `never`, so your exception message is not in that body. Set `spring.mvc.problemdetails.enabled=true` and Boot registers its own `ResponseEntityExceptionHandler` advice, unless you already defined one.

**Spring 5 note:** there is no `ProblemDetail` or `ErrorResponse`; `ResponseEntityExceptionHandler` existed but produced empty bodies by default.

## Code you will write

```java
public class OrderNotFoundException extends RuntimeException {
    private final long orderId;
    public OrderNotFoundException(long orderId) {
        super("Order " + orderId + " not found");
        this.orderId = orderId;
    }
    public long orderId() { return orderId; }
}

@RestControllerAdvice
class ApiErrors extends ResponseEntityExceptionHandler {

    @ExceptionHandler(OrderNotFoundException.class)
    ProblemDetail notFound(OrderNotFoundException ex) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        pd.setTitle("Order not found");
        pd.setProperty("orderId", ex.orderId());     // extra members appear at the top level
        return pd;                                    // response status = 404
    }

    @Override   // customise a built-in one instead of declaring a second @ExceptionHandler
    protected ResponseEntity<Object> handleMethodArgumentNotValid(
            MethodArgumentNotValidException ex, HttpHeaders headers,
            HttpStatusCode status, WebRequest request) {
        ProblemDetail pd = ex.getBody();
        pd.setProperty("errors", ex.getBindingResult().getFieldErrors().stream()
                .map(e -> Map.of("field", e.getField(), "message", String.valueOf(e.getDefaultMessage())))
                .toList());
        return handleExceptionInternal(ex, pd, headers, status, request);
    }
}
```

A 404 from this produces:

```text
{"type":"about:blank","title":"Order not found","status":404,
 "detail":"Order 7 not found","instance":"/orders/7","orderId":7}
```

## Coming from Rails

| Rails | Spring MVC |
|---|---|
| `rescue_from RecordNotFound, with: :not_found` in a controller | `@ExceptionHandler` method in that controller |
| `rescue_from` in `ApplicationController` | `@RestControllerAdvice` bean |
| `ActiveRecord::RecordNotFound` becoming 404 automatically | `@ResponseStatus(NOT_FOUND)` on your exception, or `ResponseStatusException` |
| `config.exceptions_app` / `public/500.html` | Boot's `/error` endpoint and `BasicErrorController` |
| hand-rolled `{error: ...}` JSON | `ProblemDetail` (a standard format) |

Where it breaks: `rescue_from` handlers are matched by searching from the **last declared** handler, so later declarations win. Spring matches by the closest exception type within one class, but across advice beans by `@Order`. And Rails' inheritance (`ApplicationController`) is how sharing works; Spring uses a separate advice bean instead, with no inheritance between controllers needed.

## Gotchas

- **Exceptions thrown in a servlet filter** never reach `@ControllerAdvice`; the filter runs outside `DispatcherServlet`. This includes authentication and URL-authorization failures from Spring Security's filter chain, which have their own handlers.
- **A catch-all `RuntimeException` handler** swallows framework 400s and reports them as 500s.
- **Two advice beans without `@Order`** have a priority you do not control. Order them or merge them.
- **Empty body in MockMvc tests.** MockMvc has no servlet container, so there is no `/error` forward; you see the status but not Boot's JSON.
- **Leaking internals.** Returning `ex.getMessage()` for unexpected exceptions can expose SQL or stack details. Log it; return a generic detail.

## Interview questions

- **`@ExceptionHandler` vs `@ControllerAdvice`?** `@ExceptionHandler` marks a method that handles an exception type; in a controller it applies to that controller only, in a `@ControllerAdvice` bean it applies globally. Local handlers take precedence.
- **In what order are exception resolvers tried?** `ExceptionHandlerExceptionResolver`, then `ResponseStatusExceptionResolver`, then `DefaultHandlerExceptionResolver`; if none resolves it, the exception goes to the container and Boot's `/error`.
- **What is `ProblemDetail`?** Spring 6's model for an RFC 9457 error body (`type`, `title`, `status`, `detail`, `instance`, plus custom properties), written as `application/problem+json`.
- **Why extend `ResponseEntityExceptionHandler`?** It already maps every Spring MVC exception to a `ProblemDetail` response, so your advice only adds your domain exceptions and overrides the built-ins you want to change.
- **Can `@ControllerAdvice` catch an exception from a filter?** No. Filters run before `DispatcherServlet`, so the exception goes to the container's error handling.

## Try it

Add an advice with `@ExceptionHandler(RuntimeException.class)` returning 500. Send malformed JSON to a `@RequestBody` endpoint and note the status. Then change the advice to extend `ResponseEntityExceptionHandler`, narrow the handler to your own exception type, and send the same request. The 400 comes back, now as a `ProblemDetail`.
