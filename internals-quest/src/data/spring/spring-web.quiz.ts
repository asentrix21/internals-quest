import type { Question } from '../../types.ts'

// Quiz questions for spring-web, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'spring-dispatcher-servlet': [
    {
      q: 'A client sends `GET /orders/new`. Which method runs?',
      code: `@RestController
@RequestMapping("/orders")
class OrderController {
    @GetMapping("/{id}")
    String show(@PathVariable String id) { return "show " + id; }

    @GetMapping("/new")
    String newForm() { return "form"; }
}`,
      options: [
        '`newForm()`, because a literal path segment is more specific than a URI variable',
        '`show("new")`, because it is declared first',
        'Startup fails with "Ambiguous mapping"',
        'Either one, chosen at random per request',
      ],
      answer: 0,
      explain: 'When several patterns match, Spring picks the most specific one, and `/orders/new` is more specific than `/orders/{id}`. "Ambiguous mapping" is only raised for identical mappings.',
    },
    {
      q: 'This is the only mapping for the path. What does `POST /orders/5` return?',
      code: `@RestController
class OrderController {
    @GetMapping("/orders/{id}")
    OrderDto show(@PathVariable long id) { return service.find(id); }
}`,
      options: ['405 Method Not Allowed', '404 Not Found', '200 with the order', '415 Unsupported Media Type'],
      answer: 0,
      explain: 'The path matches a mapping but the HTTP method does not, so Spring raises `HttpRequestMethodNotSupportedException`, which becomes a 405.',
    },
    {
      q: 'On Spring 6 with default settings, what does `GET /orders/` (trailing slash) return?',
      code: `@RestController
class OrderController {
    @GetMapping("/orders")
    List<OrderDto> list() { return service.all(); }
}`,
      options: [
        '404, because trailing-slash matching is off by default in Spring 6',
        '200 with the list, because `/orders/` matches `/orders`',
        'A 301 redirect to `/orders`',
      ],
      answer: 0,
      explain: 'Spring 5 matched a trailing slash by default; Spring 6 deprecated and disabled that option. A Spring 5 app that relied on it breaks after the upgrade.',
    },
    {
      q: 'What does Spring do with the returned `"hello"`?',
      code: `@Controller
class GreetingController {
    @GetMapping("/greet")
    String greet() {
        return "hello";
    }
}`,
      options: [
        'Treats it as a view name and asks a `ViewResolver` to render a template called "hello"',
        'Writes the text hello as the response body',
        'Writes the JSON string "hello" as the body',
        'Returns 204 No Content',
      ],
      answer: 0,
      explain: 'In a plain `@Controller`, a `String` return is a view name. Only with `@ResponseBody` (or `@RestController`) is it written to the body.',
    },
    {
      q: 'Only Jackson JSON is on the classpath. The client sends `Accept: application/xml`. What is the response?',
      code: `record OrderDto(long id, String status) {}

@RestController
class OrderController {
    @GetMapping("/orders/{id}")
    OrderDto show(@PathVariable long id) { return new OrderDto(id, "PAID"); }
}`,
      options: [
        '406 Not Acceptable',
        '200 with JSON, ignoring the Accept header',
        '415 Unsupported Media Type',
        '500, because Jackson cannot write XML',
      ],
      answer: 0,
      explain: 'No registered `HttpMessageConverter` can write an `OrderDto` as XML, so content negotiation fails with `HttpMediaTypeNotAcceptableException` (406). 415 is about the request body, not the response.',
    },
    {
      q: 'A client posts a body with `Content-Type: text/plain`. What happens?',
      code: `@PostMapping(value = "/orders", consumes = MediaType.APPLICATION_JSON_VALUE)
ResponseEntity<OrderDto> create(@RequestBody CreateOrder cmd) {
    return ResponseEntity.ok(service.create(cmd));
}`,
      options: [
        '415 Unsupported Media Type, and the method is not called',
        '400 Bad Request after trying to parse the text as JSON',
        'The method runs with all fields of `cmd` null',
        '406 Not Acceptable',
      ],
      answer: 0,
      explain: '`consumes` restricts the Content-Type the mapping accepts. A mismatch raises `HttpMediaTypeNotSupportedException`, which is a 415.',
    },
    {
      q: 'Two users call this endpoint at the same moment. What is the problem?',
      code: `@RestController
class ReportController {
    private String currentUser;

    @GetMapping("/report")
    String report(@RequestParam String user) {
        currentUser = user;
        return service.buildReportFor(currentUser);
    }
}`,
      options: [
        'The controller is a singleton shared by all request threads, so one request can read the other user\'s value',
        'None: Spring creates a new controller instance per request',
        'Spring rejects the bean at startup because controllers cannot have fields',
      ],
      answer: 0,
      explain: 'Controllers are singleton beans and Tomcat calls them from many threads concurrently. Unlike Rails, there is no fresh instance per request, so per-request data belongs in local variables.',
    },
    {
      q: 'In `DispatcherServlet.doDispatch`, when is a `@RequestBody` argument deserialized?',
      options: [
        'After the handler is chosen and every interceptor `preHandle` has returned `true`, just before the method is invoked',
        'Before the `HandlerMapping` runs, so the body can be used for routing',
        'In a servlet filter that Spring registers ahead of the dispatcher',
        'Lazily, the first time the method reads a field of the argument',
      ],
      answer: 0,
      explain: 'The order is: find handler, `preHandle` on each interceptor, then the `HandlerAdapter` resolves arguments (here via an `HttpMessageConverter`) and invokes the method.',
    },
    {
      q: 'What does `@RestController` add compared with `@Controller`?',
      options: [
        '`@ResponseBody` on every handler method, so return values are written to the body by message converters',
        'Automatic JSON validation of every request body',
        'A separate `DispatcherServlet` just for REST endpoints',
        'Request-scoped controller instances',
      ],
      answer: 0,
      explain: '`@RestController` is meta-annotated with `@Controller` and `@ResponseBody`. Nothing else changes: same dispatcher, same singleton scope, no validation unless you ask for it.',
    },
    {
      q: 'These are in two different controller classes. What happens when the app starts?',
      code: `@RestController
class OrderController {
    @GetMapping("/orders") List<OrderDto> list() { return List.of(); }
}

@RestController
class LegacyOrderController {
    @GetMapping("/orders") List<OrderDto> all() { return List.of(); }
}`,
      options: [
        'Startup fails with an "Ambiguous mapping" error',
        'The first bean registered wins and the other is ignored',
        'Requests alternate between the two methods',
        'The app starts, and the error appears only on the first request',
      ],
      answer: 0,
      explain: '`RequestMappingHandlerMapping` registers mappings at startup and throws `IllegalStateException` ("Ambiguous mapping") when two handler methods have the same mapping.',
    },
    {
      q: 'A `@RestController` method returns an `OrderDto`. Which component turns it into JSON?',
      options: [
        'An `HttpMessageConverter` (Jackson\'s), chosen by the return value handler for `@ResponseBody`',
        'A `ViewResolver` that renders a JSON template',
        'A servlet filter that serializes the request attributes',
        'The `HandlerMapping`, after it matched the request',
      ],
      answer: 0,
      explain: '`RequestResponseBodyMethodProcessor` handles `@ResponseBody` return values and delegates to the `HttpMessageConverter` that supports the type and the negotiated media type. No view is involved.',
    },
    {
      q: 'Jackson is on the classpath. What body does `GET /ping` return?',
      code: `@RestController
class PingController {
    @GetMapping("/ping")
    String ping() {
        return "ok";
    }
}`,
      options: [
        'The raw text ok, written by `StringHttpMessageConverter`',
        'The JSON string "ok" with the quotes, written by Jackson',
        'A JSON object like {"value":"ok"}',
        'An error: no view named ok',
      ],
      answer: 0,
      explain: '`StringHttpMessageConverter` is registered before the Jackson converter and supports `String`, so the text is written as-is rather than JSON-encoded.',
    },
    {
      q: 'In a typical Spring Boot web app, how many `DispatcherServlet` instances handle requests?',
      options: [
        'One, mapped to `/`, used concurrently by all request threads',
        'One per controller class',
        'One per request, created by Tomcat',
        'One per Tomcat worker thread',
      ],
      answer: 0,
      explain: 'Boot registers a single `DispatcherServlet` bean for `/`. Like every servlet, one instance serves all requests concurrently.',
    },
    {
      q: 'What response does this produce for a successful create with id 42?',
      code: `@PostMapping("/orders")
ResponseEntity<OrderDto> create(@RequestBody CreateOrder cmd) {
    OrderDto saved = service.create(cmd);        // saved.id() == 42
    return ResponseEntity
            .created(URI.create("/orders/" + saved.id()))
            .body(saved);
}`,
      options: [
        '201 Created with a `Location: /orders/42` header and the order as JSON',
        '200 OK with the order as JSON',
        '201 Created with an empty body',
        '302 redirect to `/orders/42`',
      ],
      answer: 0,
      explain: '`ResponseEntity.created(uri)` sets status 201 and the `Location` header; `.body(saved)` adds the JSON body.',
    },
    {
      q: 'After moving a project from Spring 5 to Spring 6, `import javax.servlet.http.HttpServletRequest;` no longer compiles. Why?',
      options: [
        'Spring 6 is built on Jakarta EE 9+, where the servlet API moved to the `jakarta.servlet` package',
        'Spring 6 removed `HttpServletRequest`; you must use `WebRequest` instead',
        'The servlet API is now only available in Spring WebFlux',
      ],
      answer: 0,
      explain: 'Jakarta EE renamed `javax.*` packages to `jakarta.*`. The types are the same; only the imports change (same for `jakarta.validation` and `jakarta.persistence`).',
    },
  ],
  'spring-binding-validation': [
    {
      q: 'What does `GET /orders?page=abc` return?',
      code: `@GetMapping("/orders")
List<OrderDto> search(@RequestParam int page) {
    return service.search(page);
}`,
      options: [
        '400, from a `MethodArgumentTypeMismatchException`',
        '200, with `page` set to 0',
        '500, from a `NumberFormatException` in your code',
        '404, because no mapping matches',
      ],
      answer: 0,
      explain: 'Conversion happens before the method is called. A value that cannot be converted to `int` raises `MethodArgumentTypeMismatchException`, which `DefaultHandlerExceptionResolver` maps to 400.',
    },
    {
      q: 'What does `GET /orders` (no `page` parameter) return?',
      code: `@GetMapping("/orders")
List<OrderDto> search(@RequestParam int page) {
    return service.search(page);
}`,
      options: [
        '400, because `@RequestParam` is required by default',
        '200, with `page` set to 0',
        '200, with `page` set to null',
        '500, from a `NullPointerException` while unboxing',
      ],
      answer: 0,
      explain: '`required` defaults to `true`, so a missing parameter raises `MissingServletRequestParameterException` (400). Use `defaultValue` or `Optional<Integer>` when it is optional.',
    },
    {
      q: 'A client posts `{"sku": ""}`. What happens?',
      code: `record CreateOrder(@NotBlank String sku) {}

@PostMapping("/orders")
String create(@RequestBody CreateOrder cmd) {
    return "created " + cmd.sku();
}`,
      options: [
        'The method runs and returns "created ": no `@Valid`, so no validation',
        '400, because `@NotBlank` fails',
        '500, from a `ConstraintViolationException`',
      ],
      answer: 0,
      explain: 'Constraint annotations do nothing on their own. Validation of a `@RequestBody` is triggered only by `@Valid` or `@Validated` on the parameter.',
    },
    {
      q: 'A client posts `{"sku": ""}`. What happens?',
      code: `record CreateOrder(@NotBlank String sku) {}

@PostMapping("/orders")
String create(@Valid @RequestBody CreateOrder cmd) {
    log.info("creating {}", cmd.sku());
    return "created";
}`,
      options: [
        '400 from `MethodArgumentNotValidException`; the method body never runs',
        'The log line runs, then a 400 is returned',
        '422 Unprocessable Entity',
        '500 from `ConstraintViolationException`',
      ],
      answer: 0,
      explain: 'The argument resolver validates after deserializing and throws before invocation. The default status is 400, not Rails-style 422.',
    },
    {
      q: 'A client posts `{"sku": ""}`. What happens?',
      code: `@PostMapping("/orders")
String create(@Valid @RequestBody CreateOrder cmd, BindingResult errors) {
    if (errors.hasErrors()) {
        return "invalid: " + errors.getErrorCount();
    }
    return "created";
}`,
      options: [
        'The method runs and returns "invalid: 1"',
        '400 before the method runs',
        'Startup fails: `BindingResult` only works with `@ModelAttribute`',
      ],
      answer: 0,
      explain: 'A `BindingResult` (or `Errors`) parameter right after the validated argument tells Spring to collect errors instead of throwing. It works for `@RequestBody` as well as `@ModelAttribute`.',
    },
    {
      q: 'With `@Valid` on the request body, the client posts `{"sku": "A"}` (no quantity). What happens?',
      code: `record CreateOrder(
        @NotBlank String sku,
        @NotNull int quantity) {}

@PostMapping("/orders")
String create(@Valid @RequestBody CreateOrder cmd) {
    return "qty=" + cmd.quantity();
}`,
      options: [
        'Returns "qty=0": a primitive can never be null, so `@NotNull` always passes',
        '400, because quantity is missing',
        '400, because Jackson refuses a missing primitive field by default',
      ],
      answer: 0,
      explain: 'Jackson leaves a missing primitive at its default, 0. Use `@NotNull Integer quantity` when absence must be detected.',
    },
    {
      q: 'Default Spring Boot setup. A client posts `{"sku":"A","quantity":2,"admin":true}`. What happens?',
      code: `record CreateOrder(String sku, Integer quantity) {}

@PostMapping("/orders")
String create(@RequestBody CreateOrder cmd) {
    return "ok " + cmd;
}`,
      options: [
        'The unknown `admin` field is ignored and the method runs',
        '400, because `admin` is not a property of `CreateOrder`',
        '500 from `UnrecognizedPropertyException`',
      ],
      answer: 0,
      explain: 'Spring\'s `Jackson2ObjectMapperBuilder`, used by Boot and by Spring MVC\'s defaults, disables `FAIL_ON_UNKNOWN_PROPERTIES`. The DTO\'s shape acts as the allow-list.',
    },
    {
      q: 'Spring 6.2, no `@Validated` on the class. What does `GET /orders?size=99` return?',
      code: `@RestController
class OrderController {
    @GetMapping("/orders")
    List<OrderDto> search(@RequestParam @Max(50) int size) {
        return service.search(size);
    }
}`,
      options: [
        '400, from `HandlerMethodValidationException`',
        '200: constraints on `@RequestParam` are ignored without `@Validated`',
        '500, from `ConstraintViolationException`',
      ],
      answer: 0,
      explain: 'Since 6.1, Spring MVC applies method validation itself when a handler parameter has a constraint annotation, and maps the failure to 400.',
    },
    {
      q: 'On Spring 6.0, a controller has `@Validated` on the class and `@Max(50)` on a `@RequestParam`. With no custom exception handler, what does `size=99` produce?',
      options: [
        'A `ConstraintViolationException` from the AOP proxy, which ends up as a 500',
        'A `MethodArgumentNotValidException` and a 400',
        'A `HandlerMethodValidationException` and a 400',
      ],
      answer: 0,
      explain: 'Before 6.1, `@Validated` triggers `MethodValidationPostProcessor`\'s proxy, which throws `ConstraintViolationException`. No default resolver maps it, so you had to add a handler to return 400.',
    },
    {
      q: 'A client posts `{"sku":"A","notes":[{"text":""}]}` with `@Valid @RequestBody CreateOrder`. What happens?',
      code: `record LineNote(@NotBlank String text) {}

record CreateOrder(
        @NotBlank String sku,
        List<LineNote> notes) {}`,
      options: [
        'The request passes: validation does not cascade into `notes` without `@Valid` on the field',
        '400, because the blank note text fails `@NotBlank`',
        '400, because lists cannot be validated',
      ],
      answer: 0,
      explain: 'Bean Validation only cascades into nested objects or collection elements marked `@Valid`. Write `@Valid List<LineNote> notes`.',
    },
    {
      q: 'The constraints and `@Valid` are all in place, but no Bean Validation provider (such as Hibernate Validator) is on the classpath. What happens on invalid input?',
      options: [
        'Validation is silently skipped and the method runs',
        'The application fails to start',
        'Every request with `@Valid` returns 500',
      ],
      answer: 0,
      explain: 'Spring falls back to a no-op validator when no provider can be bootstrapped. In Boot, add `spring-boot-starter-validation`, which is not part of the web starter.',
    },
    {
      q: 'The client posts `{"sku": "A",` (truncated JSON). What happens?',
      code: `@PostMapping("/orders")
String create(@Valid @RequestBody CreateOrder cmd) {
    return "ok";
}`,
      options: [
        '400 from `HttpMessageNotReadableException`',
        '400 from `MethodArgumentNotValidException`',
        'The method runs with null fields',
        '415 Unsupported Media Type',
      ],
      answer: 0,
      explain: 'Jackson fails before validation runs, and the converter failure surfaces as `HttpMessageNotReadableException`, mapped to 400.',
    },
    {
      q: 'An HTML form posts `application/x-www-form-urlencoded` fields `name` and `email`. Which parameter binds them onto a `SignupForm` object?',
      options: [
        '`@ModelAttribute SignupForm form`',
        '`@RequestBody SignupForm form`',
        '`@RequestParam SignupForm form`',
        '`@PathVariable SignupForm form`',
      ],
      answer: 0,
      explain: '`@ModelAttribute` uses a `WebDataBinder` to bind request parameters (query or form fields) onto an object. `@RequestBody` needs a converter for the body, and none turns form data into an arbitrary class.',
    },
    {
      q: 'On Spring 6.2, a project is compiled without the `-parameters` flag. What happens to `@RequestParam int page` (no explicit name)?',
      options: [
        'Requests fail with "Name for argument of type [int] not specified"; add `-parameters` or write `@RequestParam("page")`',
        'Spring reads the name from the debug info in the bytecode, as it always has',
        'The parameter is bound by position from the query string',
      ],
      answer: 0,
      explain: 'Spring 6.1 removed the local-variable-table fallback, so names come only from `-parameters`. Boot\'s Maven and Gradle plugins add the flag; custom builds may not.',
    },
    {
      q: 'A client posts form data with an empty `name`. Spring 6, no `BindingResult`. What is thrown?',
      code: `class SignupForm {
    @NotBlank private String name;
    // getters and setters
}

@PostMapping("/signup")
String signup(@Valid @ModelAttribute SignupForm form) {
    return "ok";
}`,
      options: [
        '`MethodArgumentNotValidException`, mapped to 400',
        '`ConstraintViolationException`, mapped to 500',
        '`HttpMessageNotReadableException`, mapped to 400',
      ],
      answer: 0,
      explain: 'Since Spring 6.0, `@ModelAttribute` validation failures throw `MethodArgumentNotValidException`, which extends the `BindException` that Spring 5 threw.',
    },
  ],
  'spring-exception-handling': [
    {
      q: 'The controller throws `OrderNotFoundException`. Which handler runs?',
      code: `@RestController
class OrderController {
    @GetMapping("/orders/{id}")
    OrderDto show(@PathVariable long id) { throw new OrderNotFoundException(id); }

    @ExceptionHandler(OrderNotFoundException.class)
    ResponseEntity<String> local(OrderNotFoundException e) { return ResponseEntity.status(404).body("local"); }
}

@RestControllerAdvice
class GlobalErrors {
    @ExceptionHandler(OrderNotFoundException.class)
    ResponseEntity<String> global(OrderNotFoundException e) { return ResponseEntity.status(404).body("global"); }
}`,
      options: [
        '`local`: handlers in the throwing controller are tried before advice',
        '`global`: advice always takes precedence',
        'Startup fails with an ambiguous handler error',
      ],
      answer: 0,
      explain: '`ExceptionHandlerExceptionResolver` checks the controller\'s own `@ExceptionHandler` methods first, then `@ControllerAdvice` beans.',
    },
    {
      q: 'A controller throws `IllegalStateException`. Which handler runs?',
      code: `@RestControllerAdvice @Order(1)
class GeneralAdvice {
    @ExceptionHandler(RuntimeException.class)
    ResponseEntity<String> any(RuntimeException e) { return ResponseEntity.status(500).body("general"); }
}

@RestControllerAdvice @Order(2)
class SpecificAdvice {
    @ExceptionHandler(IllegalStateException.class)
    ResponseEntity<String> ise(IllegalStateException e) { return ResponseEntity.status(400).body("specific"); }
}`,
      options: [
        '`GeneralAdvice.any`: the first advice in order with any matching handler wins',
        '`SpecificAdvice.ise`: the closest exception type always wins',
        'Both run, and the last response wins',
      ],
      answer: 0,
      explain: 'Advice beans are tried in `@Order` order and the first one that can handle the exception at all is used. Closest-type matching only applies within a single advice or controller.',
    },
    {
      q: 'A controller throws `IllegalStateException`. Which method runs?',
      code: `@RestControllerAdvice
class ApiErrors {
    @ExceptionHandler(RuntimeException.class)
    ResponseEntity<String> any(RuntimeException e) { return ResponseEntity.status(500).body("any"); }

    @ExceptionHandler(IllegalStateException.class)
    ResponseEntity<String> ise(IllegalStateException e) { return ResponseEntity.status(409).body("ise"); }
}`,
      options: [
        '`ise`: within one class the closest exception type in the hierarchy wins',
        '`any`: it is declared first',
        'Startup fails: two handlers match the same exception',
      ],
      answer: 0,
      explain: 'Inside one controller or advice, Spring sorts matching handlers by distance in the exception hierarchy (`ExceptionDepthComparator`), so the more specific one is chosen.',
    },
    {
      q: 'With only this advice, a client sends malformed JSON to a `@RequestBody` endpoint. What status comes back?',
      code: `@RestControllerAdvice
class CatchAll {
    @ExceptionHandler(RuntimeException.class)
    ResponseEntity<String> any(RuntimeException e) {
        return ResponseEntity.status(500).body("Something went wrong");
    }
}`,
      options: [
        '500: `HttpMessageNotReadableException` is a `RuntimeException`, so the catch-all handles it',
        '400: Spring\'s own exceptions always bypass your advice',
        '415, because the body is not JSON',
      ],
      answer: 0,
      explain: '`@ExceptionHandler` resolution runs before `DefaultHandlerExceptionResolver`, so a catch-all for `RuntimeException` swallows framework exceptions that would otherwise be 400s.',
    },
    {
      q: 'With the same catch-all `RuntimeException` advice, a `@Valid @RequestBody` fails validation. What status comes back?',
      code: `@RestControllerAdvice
class CatchAll {
    @ExceptionHandler(RuntimeException.class)
    ResponseEntity<String> any(RuntimeException e) {
        return ResponseEntity.status(500).body("Something went wrong");
    }
}`,
      options: [
        '400: `MethodArgumentNotValidException` is a checked exception, so the handler does not match',
        '500: the catch-all handles it',
        '422 from the validation resolver',
      ],
      answer: 0,
      explain: '`MethodArgumentNotValidException` extends `BindException`, which extends `Exception`, not `RuntimeException`. It falls through to `DefaultHandlerExceptionResolver` and becomes a 400.',
    },
    {
      q: 'What status and Content-Type does the client get?',
      code: `@RestControllerAdvice
class ApiErrors {
    @ExceptionHandler(UnsupportedOperationException.class)
    ProblemDetail notImplemented(UnsupportedOperationException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_IMPLEMENTED, "Not supported yet");
    }
}`,
      options: [
        '501 with `application/problem+json`',
        '200 with `application/json`, because no `ResponseEntity` set a status',
        '500 with `application/problem+json`',
      ],
      answer: 0,
      explain: 'When an `@ExceptionHandler` returns a `ProblemDetail`, Spring uses its `status` for the response and writes it as `application/problem+json`.',
    },
    {
      q: 'What happens when the application starts?',
      code: `@RestControllerAdvice
class ApiErrors extends ResponseEntityExceptionHandler {
    @ExceptionHandler(MethodArgumentNotValidException.class)
    ProblemDetail invalid(MethodArgumentNotValidException ex) {
        return ex.getBody();
    }
}`,
      options: [
        'It fails with "Ambiguous @ExceptionHandler method mapped for MethodArgumentNotValidException"',
        'It starts, and your method overrides the inherited handling',
        'It starts, and the inherited handler wins silently',
      ],
      answer: 0,
      explain: '`ResponseEntityExceptionHandler` already has an `@ExceptionHandler` covering that type. Customise it by overriding `handleMethodArgumentNotValid` instead.',
    },
    {
      q: 'A servlet filter throws `IllegalStateException` before the request reaches any controller. What happens?',
      code: `@RestControllerAdvice
class ApiErrors {
    @ExceptionHandler(Exception.class)
    ProblemDetail any(Exception e) {
        return ProblemDetail.forStatus(HttpStatus.INTERNAL_SERVER_ERROR);
    }
}`,
      options: [
        'The advice is not invoked; the exception goes to the container and Boot\'s `/error` handling',
        'The advice handles it and returns a `ProblemDetail`',
        'The filter exception is ignored and the request continues',
      ],
      answer: 0,
      explain: 'Filters run outside `DispatcherServlet`, and only the dispatcher consults `HandlerExceptionResolver`s. Handle errors in the filter or rely on the error page.',
    },
    {
      q: 'Spring Boot, default properties, no advice. A controller throws `new IllegalStateException("db password rejected")`. Is that message in the JSON error body?',
      options: [
        'No: Boot\'s `/error` body has timestamp, status, error and path; `server.error.include-message` defaults to `never`',
        'Yes, in a `message` field',
        'Yes, together with the stack trace',
      ],
      answer: 0,
      explain: 'Since Boot 2.3 the message and binding errors are excluded from the default error response to avoid leaking internals.',
    },
    {
      q: 'There is no exception handler anywhere. What status does the client get?',
      code: `@GetMapping("/orders/{id}")
OrderDto show(@PathVariable long id) {
    if (service.isLocked(id)) {
        throw new ResponseStatusException(HttpStatus.CONFLICT, "Order is locked");
    }
    return service.find(id);
}`,
      options: ['409 Conflict', '500 Internal Server Error', '400 Bad Request', '200 with an error body'],
      answer: 0,
      explain: '`ResponseStatusException` carries its status, and `ResponseStatusExceptionResolver` sends it with `response.sendError(409, ...)` when no `@ExceptionHandler` claims it.',
    },
    {
      q: 'An exception class is annotated `@ResponseStatus(HttpStatus.NOT_FOUND)` and no `@ExceptionHandler` matches it. Which resolver produces the 404?',
      options: [
        '`ResponseStatusExceptionResolver`',
        '`ExceptionHandlerExceptionResolver`',
        '`DefaultHandlerExceptionResolver`',
        'Boot\'s `BasicErrorController`, by reading the annotation',
      ],
      answer: 0,
      explain: 'The resolvers run in order: `@ExceptionHandler` methods, then `@ResponseStatus` / `ResponseStatusException`, then Spring MVC\'s built-in exceptions.',
    },
    {
      q: 'What does `spring.mvc.problemdetails.enabled=true` do in Spring Boot 3?',
      options: [
        'Registers a `ResponseEntityExceptionHandler`-based advice so Spring MVC exceptions render as `ProblemDetail`, unless you defined your own',
        'Converts every response body into `application/problem+json`',
        'Makes `@ExceptionHandler` methods return `ProblemDetail` automatically',
      ],
      answer: 0,
      explain: 'It is off by default. When on, Boot adds its own `ResponseEntityExceptionHandler` advice, and backs off if you already have one.',
    },
    {
      q: 'A MockMvc test of an endpoint that throws `ResponseStatusException(NOT_FOUND)` sees status 404 but an empty body. Against the running app, curl shows a JSON error body. Why?',
      options: [
        'MockMvc has no servlet container, so there is no error dispatch to Boot\'s `/error` controller, which writes that JSON',
        'MockMvc disables Jackson',
        'The test profile sets `server.error.include-message=never`',
      ],
      answer: 0,
      explain: '`sendError` only records the status in the mock response. In a real container Tomcat forwards to `/error`, where `BasicErrorController` builds the body.',
    },
    {
      q: 'What JSON does this handler produce for `GET /orders/7`?',
      code: `@ExceptionHandler(OrderNotFoundException.class)
ProblemDetail notFound(OrderNotFoundException ex) {
    ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, "Order 7 not found");
    pd.setProperty("orderId", 7);
    return pd;
}`,
      options: [
        '{"type":"about:blank","title":"Not Found","status":404,"detail":"Order 7 not found","instance":"/orders/7","orderId":7}',
        '{"status":404,"detail":"Order 7 not found","properties":{"orderId":7}}',
        '{"error":"Not Found","message":"Order 7 not found","orderId":7}',
      ],
      answer: 0,
      explain: 'Custom properties are written as top-level members, `type` defaults to `about:blank`, `title` defaults to the status reason, and Spring fills `instance` with the request path.',
    },
    {
      q: 'What does `@ControllerAdvice(assignableTypes = OrderController.class)` change?',
      options: [
        'Its handlers apply only to exceptions thrown from `OrderController` (and its subclasses)',
        'Its handlers run before `OrderController`\'s own `@ExceptionHandler` methods',
        'It turns `OrderController` into a `@RestController`',
      ],
      answer: 0,
      explain: '`assignableTypes`, `basePackages` and `annotations` narrow which controllers an advice applies to. Local handlers still come first.',
    },
  ],
  'spring-filters-interceptors': [
    {
      q: 'Interceptors A and B are registered in that order and each logs its callbacks. The request succeeds. What is logged?',
      code: `registry.addInterceptor(new LoggingInterceptor("A"));
registry.addInterceptor(new LoggingInterceptor("B"));
// each logs "<name>.pre", "<name>.post", "<name>.after"`,
      options: [
        'A.pre, B.pre, B.post, A.post, B.after, A.after',
        'A.pre, B.pre, A.post, B.post, A.after, B.after',
        'A.pre, A.post, A.after, B.pre, B.post, B.after',
        'B.pre, A.pre, A.post, B.post, A.after, B.after',
      ],
      answer: 0,
      explain: '`preHandle` runs in registration order; `postHandle` and `afterCompletion` run in reverse, like unwinding a stack.',
    },
    {
      q: 'Interceptor B\'s `preHandle` returns `false` and writes nothing. What runs and what does the client get?',
      code: `registry.addInterceptor(new LoggingInterceptor("A"));            // returns true
registry.addInterceptor(new GateInterceptor("B"));               // returns false`,
      options: [
        'A.pre, B.pre, A.after; the controller never runs and the client gets an empty 200',
        'A.pre, B.pre, B.after, A.after; then a 403',
        'A.pre, B.pre; the controller still runs',
        'A.pre, B.pre, A.post, A.after; a 401',
      ],
      answer: 0,
      explain: 'Returning `false` stops the chain: no handler, no `postHandle`, and `afterCompletion` only for interceptors whose `preHandle` returned `true`. Writing a status is your job.',
    },
    {
      q: 'The controller throws, and an `@ExceptionHandler` in an advice turns it into a 500 response. What does this interceptor receive as `ex`?',
      code: `public void afterCompletion(HttpServletRequest req, HttpServletResponse res,
                            Object handler, Exception ex) {
    log.info("ex = {}", ex);
}`,
      options: [
        '`null`, because the exception was resolved',
        'The original exception',
        'A `ServletException` wrapping the original',
      ],
      answer: 0,
      explain: 'When a `HandlerExceptionResolver` handles the exception, the dispatcher calls `afterCompletion` with `null`. Check `res.getStatus()` instead if you need to know it failed.',
    },
    {
      q: 'The controller throws `IllegalStateException` and nothing handles it. What does `afterCompletion` receive as `ex`?',
      code: `public void afterCompletion(HttpServletRequest req, HttpServletResponse res,
                            Object handler, Exception ex) {
    log.info("ex = {}", ex == null ? "none" : ex.getClass().getSimpleName());
}`,
      options: ['IllegalStateException', 'none', 'ServletException'],
      answer: 0,
      explain: 'An unresolved exception is passed to `afterCompletion` before the dispatcher rethrows it to the container.',
    },
    {
      q: 'What does the client get for any request?',
      code: `@Component
class ApiKeyFilter implements Filter {
    public void doFilter(ServletRequest req, ServletResponse res, FilterChain chain) {
        HttpServletRequest http = (HttpServletRequest) req;
        if (http.getHeader("X-Api-Key") != null) {
            log.info("key present");
        }
    }
}`,
      options: [
        'An empty 200 response; no controller ever runs, because `chain.doFilter` is never called',
        'The normal controller response; filters only observe',
        'A 401 when the header is missing',
        'A 500, because the filter returned without a response',
      ],
      answer: 0,
      explain: 'A filter must call `chain.doFilter(req, res)` to pass the request on. If it does not, processing stops there and the default response is an empty 200.',
    },
    {
      q: 'This filter runs before a `@RequestBody` endpoint. What does the client get when posting valid JSON?',
      code: `class BodyLoggingFilter extends OncePerRequestFilter {
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res,
                                    FilterChain chain) throws ServletException, IOException {
        byte[] body = req.getInputStream().readAllBytes();
        log.info("body: {}", new String(body));
        chain.doFilter(req, res);
    }
}`,
      options: [
        '400 "Required request body is missing": the stream was already consumed',
        'The normal response: Spring re-reads the stream',
        '415 Unsupported Media Type',
      ],
      answer: 0,
      explain: 'The servlet input stream can be read once. Wrap the request (for example in `ContentCachingRequestWrapper`) and read the cached bytes after the chain instead.',
    },
    {
      q: 'What does the first log line print for a request with a JSON body?',
      code: `var wrapped = new ContentCachingRequestWrapper(req);
log.info("before: {} bytes", wrapped.getContentAsByteArray().length);
chain.doFilter(wrapped, res);
log.info("after: {}", new String(wrapped.getContentAsByteArray()));`,
      options: [
        '"before: 0 bytes": the wrapper only caches what downstream code has read',
        'The full body length, read eagerly by the wrapper',
        'It throws, because the body has not been read yet',
      ],
      answer: 0,
      explain: '`ContentCachingRequestWrapper` records bytes as they are consumed. The body is available after `chain.doFilter`, once the controller\'s converter has read it.',
    },
    {
      q: 'Running in Tomcat, a `@RestController` method returns a DTO. Does the client see the `X-Elapsed` header?',
      code: `public void postHandle(HttpServletRequest req, HttpServletResponse res,
                       Object handler, ModelAndView mv) {
    res.setHeader("X-Elapsed", elapsedMillis(req) + "ms");
}`,
      options: [
        'No: the body was written and the response committed before `postHandle`, so the header is not sent',
        'Yes: `postHandle` runs before the body is serialized',
        'Yes, but only for responses with status 200',
      ],
      answer: 0,
      explain: 'For `@ResponseBody` and `ResponseEntity` methods the message converter writes the body inside the handler adapter. Set the header in a filter before `chain.doFilter`, in `preHandle`, or with `ResponseBodyAdvice`.',
    },
    {
      q: 'You want to log an audit line only for controller methods annotated `@AuditAction`. Which hook fits best?',
      options: [
        'A `HandlerInterceptor`, which receives the `HandlerMethod` and can check its annotations',
        'A servlet `Filter`, which receives the controller method as a parameter',
        'A `@ControllerAdvice` `@ExceptionHandler`',
      ],
      answer: 0,
      explain: 'Only the interceptor runs after handler selection, so `handler instanceof HandlerMethod hm` gives access to the method and its annotations. A filter only sees the raw request.',
    },
    {
      q: 'You need to gzip responses for every URL, including static files and paths with no controller. Which hook fits?',
      options: [
        'A servlet `Filter` that wraps the response',
        'A `HandlerInterceptor` `postHandle`',
        'An `@ExceptionHandler`',
      ],
      answer: 0,
      explain: 'Filters wrap the entire request and can replace the response object with a wrapper. Interceptors only run for mapped handlers and cannot swap the response.',
    },
    {
      q: 'An interceptor\'s `preHandle` throws `QuotaExceededException` (a `RuntimeException`), and a `@RestControllerAdvice` has an `@ExceptionHandler` for it. What happens?',
      options: [
        'The advice handles it, because `preHandle` runs inside `DispatcherServlet`\'s exception handling',
        'The advice is skipped, as with filter exceptions',
        'The exception is logged and the controller still runs',
      ],
      answer: 0,
      explain: '`applyPreHandle` is inside the same `try` in `doDispatch` as the handler call, so its exceptions go to the `HandlerExceptionResolver`s.',
    },
    {
      q: 'In Spring Boot, you annotate a `Filter` implementation with `@Component` and nothing else. Which requests does it run for?',
      options: [
        'All requests: Boot registers `Filter` beans for every URL automatically',
        'None, until you add it with `WebMvcConfigurer.addInterceptors`',
        'Only requests that match a controller mapping',
      ],
      answer: 0,
      explain: 'Boot registers every `Filter` bean with the embedded container for all paths. Use a `FilterRegistrationBean` to restrict URL patterns, set order, or disable it.',
    },
    {
      q: 'Why extend `OncePerRequestFilter` instead of implementing `Filter` directly?',
      options: [
        'It guarantees the logic runs once per request, even when the request is forwarded or re-dispatched (for example to `/error`)',
        'It is the only kind of filter Boot will register',
        'It makes the filter run after `DispatcherServlet`',
      ],
      answer: 0,
      explain: 'A request can pass through the filter chain more than once (forward, error dispatch, async). `OncePerRequestFilter` marks the request so the logic is not repeated.',
    },
    {
      q: 'Where does Spring Security\'s request processing sit in a Boot web app?',
      options: [
        'In one servlet filter, `FilterChainProxy`, ahead of `DispatcherServlet`, which runs its own chain of security filters',
        'In a `HandlerInterceptor` registered before all others',
        'In a `@ControllerAdvice` that checks every request',
      ],
      answer: 0,
      explain: 'Security must also protect requests that never reach a controller, so it runs at the filter level. The Spring Security module covers the chain itself.',
    },
    {
      q: 'This filter is registered for `/api/*` only. Log lines from requests to other paths sometimes carry a request id. Why?',
      code: `class RequestIdFilter extends OncePerRequestFilter {
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res,
                                    FilterChain chain) throws ServletException, IOException {
        MDC.put("requestId", UUID.randomUUID().toString());
        chain.doFilter(req, res);
        MDC.remove("requestId");
    }
}`,
      options: [
        'If the chain throws, `MDC.remove` is skipped, and the pooled thread keeps the stale id; use try/finally',
        '`MDC` is shared by all threads, so ids always mix',
        '`OncePerRequestFilter` runs on a different thread from the controller',
      ],
      answer: 0,
      explain: 'MDC is thread-local and Tomcat reuses threads. When an `/api` request fails, its id stays on the thread, and the next request on that thread that does not pass through the filter logs it. Put the cleanup in `finally`.',
    },
  ],
}
