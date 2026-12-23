## The idea

Rails hands you `params`, a hash of strings, and you pull values out of it. Spring MVC does the opposite: you **declare typed method parameters** and Spring builds them before your method runs. A `long id`, an `int page`, a `CreateOrder` record parsed from JSON: by the time your code runs, conversion has already happened or the request has already failed with a 400.

Validation is a second, separate step. Jakarta **Bean Validation** (Hibernate Validator is the implementation) checks annotations like `@NotBlank` and `@Min` on your DTO, but only when you ask for it with `@Valid` (or `@Validated`).

There are two binding styles, and they work differently:

- **`@RequestBody`**: the whole body is deserialized by an `HttpMessageConverter` (Jackson for JSON). Your class is a Jackson target.
- **`@ModelAttribute`** (also the default for a non-simple type with no annotation): query parameters and form fields are bound onto an object by a `WebDataBinder`, field by field, using setters or a constructor.

Simple values come from `@PathVariable`, `@RequestParam` and `@RequestHeader`, converted by Spring's `ConversionService` (string to `int`, `UUID`, `LocalDate`, enums).

## How it works inside

`RequestMappingHandlerAdapter` holds a list of `HandlerMethodArgumentResolver`s. For each parameter it asks "who supports this?" and the first match builds the value:

```text
parameter                      resolver                               failure -> exception (status)
@PathVariable long id          PathVariableMethodArgumentResolver     "abc" -> MethodArgumentTypeMismatchException (400)
@RequestParam int page         RequestParamMethodArgumentResolver     missing -> MissingServletRequestParameterException (400)
                                                                      "abc"   -> MethodArgumentTypeMismatchException (400)
@Valid @RequestBody Dto d      RequestResponseBodyMethodProcessor     bad JSON -> HttpMessageNotReadableException (400)
                                 1. Jackson reads body                 constraint fails -> MethodArgumentNotValidException (400)
                                 2. validate if @Valid/@Validated
@Valid Form f (model attr)     ModelAttributeMethodProcessor          constraint fails -> MethodArgumentNotValidException (400)
```

The 400s come from `DefaultHandlerExceptionResolver`, which maps Spring's own exceptions to status codes. You can replace them with your own bodies (next level).

**`BindingResult` changes the flow.** Put a `BindingResult` (or `Errors`) parameter *immediately after* the validated parameter and Spring stops throwing: it stores the errors there and calls your method anyway. That is the classic server-rendered form pattern: re-render the form with error messages.

**Validation of simple parameters (Spring 6.1+).** If a controller method parameter itself carries a constraint, like `@RequestParam @Max(50) int size`, Spring MVC applies **method validation** built in, and failure raises `HandlerMethodValidationException` (400). Before 6.1 this needed `@Validated` on the controller class, which uses an AOP proxy and throws `ConstraintViolationException`, a 500 unless you handle it. The 6.1 docs say to remove a class-level `@Validated` to use the built-in support.

**Nested objects** are validated only if the field is marked `@Valid`: `@Valid List<LineItem> items`.

**Jackson defaults matter.** Spring configures Jackson with `FAIL_ON_UNKNOWN_PROPERTIES` off, so extra JSON fields are ignored. A missing JSON field leaves a primitive at its default (`0`, `false`), which `@NotNull` cannot catch. Use wrapper types (`Integer`) when "missing" must be detectable.

**Spring 5 note:** packages were `javax.validation`; `@ModelAttribute` failures threw `BindException` (Spring 6's `MethodArgumentNotValidException` extends it, so old handlers still match).

## Code you will write

```java
public record CreateOrder(
        @NotBlank String sku,
        @NotNull @Min(1) Integer quantity,      // Integer, so a missing field is null, not 0
        @Valid @NotEmpty List<LineNote> notes   // @Valid cascades into each element
) {}

public record LineNote(@NotBlank @Size(max = 200) String text) {}

@RestController
@RequestMapping("/orders")
class OrderController {

    @PostMapping
    ResponseEntity<OrderDto> create(@Valid @RequestBody CreateOrder cmd) {
        // only reached if JSON parsed AND every constraint passed
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(cmd));
    }

    @GetMapping
    List<OrderDto> search(@RequestParam(defaultValue = "0") int page,
                          @RequestParam(defaultValue = "20") @Max(100) int size,
                          @RequestParam Optional<String> status) {
        return service.search(page, size, status);
    }
}
```

In Boot, add `spring-boot-starter-validation`. It has not been part of `spring-boot-starter-web` since Boot 2.3.

## Coming from Rails

| Rails | Spring MVC |
|---|---|
| `params[:page].to_i` | `@RequestParam int page` (converted for you, 400 if not a number) |
| `params.require(:order).permit(:sku, :quantity)` | a request DTO with only the allowed fields |
| `validates :sku, presence: true` | `@NotBlank String sku` on the DTO |
| `if @order.save ... else render :new` | `@Valid` + `BindingResult`, or let it throw and handle centrally |
| `422 Unprocessable Entity` from `render status: :unprocessable_entity` | 400 by default (`MethodArgumentNotValidException`) |

Where it breaks: Rails validations live **on the model** and run on `save`. Bean Validation is usually on a **request DTO** and runs at the web boundary, before any service code. Entities can carry constraints too (Hibernate validates them when they are persisted or updated), but that is a different, later check. Strong params have no direct twin: the DTO's shape is the allow-list, which is why binding straight onto an entity is a mass-assignment risk.

## Gotchas

- **Forgetting `@Valid`.** The constraints are just annotations until something triggers validation. No `@Valid`, no check, no error.
- **No validation provider.** Without Hibernate Validator on the classpath, `@Valid` is silently skipped.
- **Primitives hide missing fields.** `int quantity` becomes `0` when the field is absent.
- **`BindingResult` in the wrong position.** It must directly follow the validated parameter, or Spring throws instead.
- **Parameter names need `-parameters`.** `@RequestParam int page` without an explicit name relies on compiled parameter names. Spring 6.1 dropped the bytecode fallback; Boot's build plugins set the flag, a hand-rolled build may not.

## Interview questions

- **`@RequestBody` vs `@ModelAttribute`?** `@RequestBody` deserializes the whole body with an `HttpMessageConverter`; `@ModelAttribute` binds request parameters and form fields onto an object with a `WebDataBinder`.
- **What happens when a `@Valid @RequestBody` fails?** `MethodArgumentNotValidException` is thrown before the method runs, and by default `DefaultHandlerExceptionResolver` turns it into a 400.
- **What does a `BindingResult` parameter do?** It captures binding and validation errors for the preceding parameter, so the method is called instead of an exception being thrown.
- **How do you validate a `@RequestParam`?** Put the constraint on the parameter. Spring 6.1+ applies method validation and throws `HandlerMethodValidationException`; older versions need `@Validated` on the class and handle `ConstraintViolationException`.
- **How are nested objects validated?** Mark the nested field or collection with `@Valid` so validation cascades.

## Try it

Write `POST /orders` taking `@Valid @RequestBody CreateOrder` with `@NotBlank sku` and `@Min(0) int quantity`. Send `{"sku":"A"}` and see it accepted with quantity 0. Change the field to `@NotNull @Min(0) Integer quantity` and send it again. Then add `BindingResult errors` after the parameter and return `errors.getFieldErrors()`. Note how the status and flow change each time.
