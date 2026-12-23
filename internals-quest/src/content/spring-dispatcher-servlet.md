## The idea

Every HTTP request into a Spring MVC app goes through **one servlet**: the `DispatcherServlet`. It is a *front controller*. The servlet container (Tomcat, embedded by Spring Boot) owns the socket and the thread; it parses the HTTP request into an `HttpServletRequest`, runs the servlet filters, and hands the request to `DispatcherServlet`. From there Spring decides which controller method runs, turns request data into method arguments, calls your method, and turns the return value into a response.

Boot registers the `DispatcherServlet` for you, mapped to `/`. You never write a servlet; you write `@Controller` / `@RestController` beans and the dispatcher finds them through the application context.

Two facts shape everything else:

- **One controller instance serves every request.** Controllers are singleton beans. Tomcat runs each request on a pool thread (Boot's default maximum is 200), so many threads call the same controller object at once. Instance fields with request data are a race.
- **The dispatcher is a pipeline of pluggable strategies.** Mapping, argument resolving, message conversion, exception resolving and view resolution are all interfaces with beans behind them. Learn the names and the lifecycle becomes readable.

## How it works inside

At startup, `RequestMappingHandlerMapping` scans every controller bean for `@RequestMapping` (and `@GetMapping`, `@PostMapping`...) methods and builds a registry of *mapping → `HandlerMethod`*. Two methods with an identical mapping fail startup with "Ambiguous mapping".

Per request, `DispatcherServlet.doDispatch` does this:

```text
Tomcat thread
  └─ Filter chain (servlet level, outside Spring MVC)
      └─ DispatcherServlet.doDispatch
          1. getHandler: ask each HandlerMapping -> HandlerExecutionChain
                         (HandlerMethod + matching interceptors)
             none found -> 404
          2. getHandlerAdapter -> RequestMappingHandlerAdapter
          3. interceptors preHandle (in order; false = stop)
          4. adapter.handle:
               a. HandlerMethodArgumentResolvers build each argument
                  (@PathVariable, @RequestParam, @RequestBody -> HttpMessageConverter)
               b. invoke your method (reflection)
               c. HandlerMethodReturnValueHandlers process the result
                  (@ResponseBody / ResponseEntity -> HttpMessageConverter writes body)
          5. interceptors postHandle (reverse order)
          6. processDispatchResult:
               exception? -> HandlerExceptionResolvers
               ModelAndView? -> ViewResolver renders template
          7. interceptors afterCompletion (reverse order, always)
```

**Mapping.** A request is matched on path, HTTP method, and optionally params, headers, `consumes` (Content-Type) and `produces` (Accept). When several patterns match, the most specific wins: `/orders/new` beats `/orders/{id}`. If the path matches but the method does not, you get **405**. If `consumes` does not match the request's Content-Type, **415**. If no converter can produce a type the client's `Accept` header allows, **406**.

**Message conversion.** For `@RequestBody` and `@ResponseBody`, Spring picks an `HttpMessageConverter` by Java type and media type. With Jackson on the classpath, `MappingJackson2HttpMessageConverter` reads and writes JSON. `StringHttpMessageConverter` handles `String`, which is why a `String` return from a `@RestController` is written as the raw text, not as a JSON string.

**`@Controller` vs `@RestController`.** `@RestController` is `@Controller` + `@ResponseBody`. In a plain `@Controller`, a returned `String` is a **view name** that a `ViewResolver` turns into a template (Thymeleaf, JSP). With `@ResponseBody`, the return value is the body and no view is rendered.

**Spring 5 note:** servlet types were `javax.servlet.*`; Spring 6 uses `jakarta.servlet.*`. Spring 5 also matched `/orders/` to `/orders` by default; Spring 6 turned trailing-slash matching off, so `/orders/` is a 404.

## Code you will write

```java
@RestController
@RequestMapping("/orders")
class OrderController {

    private final OrderService orders;          // stateless dependency: safe to share

    OrderController(OrderService orders) {      // constructor injection
        this.orders = orders;
    }

    @GetMapping("/{id}")
    OrderDto show(@PathVariable long id) {      // Jackson writes OrderDto as JSON
        return orders.find(id);
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<OrderDto> create(@RequestBody CreateOrder cmd) {
        OrderDto saved = orders.create(cmd);
        return ResponseEntity
                .created(URI.create("/orders/" + saved.id()))   // 201 + Location
                .body(saved);
    }
}
```

`ResponseEntity` gives you control of status and headers; returning the DTO directly means 200.

## Coming from Rails

| Rails | Spring MVC |
|---|---|
| Rack app + router (`config/routes.rb`) | `DispatcherServlet` + `HandlerMapping` |
| Puma worker threads | Tomcat thread pool (one thread per request) |
| `resources :orders` | `@RequestMapping("/orders")` + one annotated method per action |
| `params[:id]` | `@PathVariable`, `@RequestParam`, `@RequestBody` arguments |
| `render json: order` | return a DTO from a `@RestController` |
| `render :show` | return `"orders/show"` from a `@Controller` |
| `head :created, location: ...` | `ResponseEntity.created(uri)` |

Where it breaks: Rails builds a **new controller instance per request**, so `@order = ...` is safe. Spring reuses one instance across threads, so request state must live in local variables or method arguments. Routes are also not in one file; they are spread across annotations and only assembled at startup (the actuator `mappings` endpoint lists them).

## Gotchas

- **State in controller fields.** A `private Order current;` field is shared across concurrent requests. Keep it local.
- **`String` return in a `@Controller`.** It is a view name. Forget `@ResponseBody` and you get a template lookup failure instead of text.
- **Trailing slashes after a Spring 5 upgrade.** `/orders/` no longer matches `/orders` in Spring 6.
- **406 surprises.** The client sends `Accept: application/xml` and no XML converter is present: Spring refuses rather than sending JSON.
- **Blocking work holds a Tomcat thread.** A slow downstream call per request can exhaust the 200 threads and queue everyone else.

## Interview questions

- **What is the DispatcherServlet?** The front-controller servlet of Spring MVC. It receives every request, finds a handler through `HandlerMapping`s, invokes it through a `HandlerAdapter`, and turns the result or exception into a response.
- **What does `@RestController` add over `@Controller`?** It is meta-annotated with `@ResponseBody`, so return values are written to the body by an `HttpMessageConverter` instead of being resolved as view names.
- **Are controllers thread-safe?** They are singletons called concurrently by many request threads, so they are safe only if they hold no mutable per-request state.
- **405 vs 415 vs 406?** 405: path matched, HTTP method did not. 415: the request's Content-Type cannot be read. 406: nothing can produce a media type the client's `Accept` allows.
- **How does JSON get into a `@RequestBody` object?** `RequestResponseBodyMethodProcessor` picks an `HttpMessageConverter` that supports the Content-Type and target type, usually Jackson's, and deserializes the body.

## Try it

In a Boot app with `spring-boot-starter-web`, write a controller with `@GetMapping("/orders/{id}")` returning a small record, and `@GetMapping("/orders/new")`. Call `/orders/new`, `/orders/7`, `/orders/7/`, `POST /orders/7`, and `GET /orders/7` with `Accept: application/xml`. Predict each status code first, then set `logging.level.org.springframework.web=DEBUG` and read which handler each request was mapped to.
