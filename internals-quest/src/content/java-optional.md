## The idea

`Optional<T>` is a box that holds one value or nothing. It exists so a method's signature can say "there may be no result" out loud. `Optional<User> findByEmail(String email)` forces the caller to decide what happens when the user is missing; a method returning a bare `User` that is sometimes `null` hides that decision until it fails as a `NullPointerException` three calls later.

Its authors were specific about its job: a **return type** for methods where "no result" is a normal outcome. It is not a general null replacement. It does not belong in fields, method parameters, or collections, and it is not meant to wrap every value in your code.

## How it works inside

`Optional` is a small final class with one field, `value`. `Optional.empty()` returns a shared singleton with `value == null`. `Optional.of(x)` throws if `x` is null; `Optional.ofNullable(x)` returns the empty singleton for null.

The useful methods are each a one-line `if`:

```text
map(f)        empty -> empty;   value -> ofNullable(f(value))   (f returning null gives empty)
flatMap(f)    empty -> empty;   value -> f(value)               (f already returns Optional)
filter(p)     empty -> empty;   value -> p(value) ? this : empty
orElse(x)     x is evaluated by the caller BEFORE the call, always
orElseGet(s)  s.get() runs only when empty
```

The `orElse` line is plain Java semantics: arguments are evaluated before a method runs. So `cached.orElse(loadFromDb())` hits the database even when the cache had the value. `orElseGet(() -> loadFromDb())` passes a `Supplier`, which only runs on the empty path.

`Optional` is a **value-based class**. Its identity carries no meaning, so never compare with `==`, never `synchronized` on it, and expect future JDKs (Project Valhalla) to flatten it into a value with no object header. It also does **not** implement `Serializable`, which is one concrete reason not to put it in entity or DTO fields.

For primitives there are `OptionalInt`, `OptionalLong` and `OptionalDouble`, returned by `IntStream.max()`, `average()` and friends, which avoid boxing.

## Code you will write

```java
import java.util.*;

record Address(String city) {}
record User(long id, String email, Address address) {}   // address may be null

class UserNotFound extends RuntimeException {
    UserNotFound(long id) { super("user " + id); }
}

class UserService {
    private final Map<Long, User> store = new HashMap<>();

    UserService() {
        store.put(1L, new User(1, "ann@x.io", new Address("Lisbon")));
        store.put(2L, new User(2, "bob@x.io", null));
    }

    // Return type: Optional says "may be absent".
    Optional<User> findById(long id) {
        return Optional.ofNullable(store.get(id));
    }

    // Collections: return an empty list, never Optional<List<...>>.
    List<User> findByCity(String city) {
        return store.values().stream()
            .filter(u -> u.address() != null && city.equals(u.address().city()))
            .toList();
    }

    String cityOf(long id) {
        return findById(id)
            .map(User::address)          // null address becomes empty
            .map(Address::city)
            .orElse("unknown");          // constant default: orElse is fine
    }

    User require(long id) {
        // Missing means "404" at the controller: say so with a domain exception.
        return findById(id).orElseThrow(() -> new UserNotFound(id));
    }

    public static void main(String[] args) {
        var svc = new UserService();
        System.out.println(svc.cityOf(1) + " " + svc.cityOf(2) + " " + svc.cityOf(9));  // Lisbon unknown unknown
        System.out.println(svc.findByCity("Lisbon").size());                            // 1
        svc.findById(2).ifPresentOrElse(
            u -> System.out.println("found " + u.email()),                              // found bob@x.io
            () -> System.out.println("missing"));
        try { svc.require(9); } catch (UserNotFound e) { System.out.println(e.getMessage()); }  // user 9
    }
}
```

## Coming from Rails

- Ruby's safe navigation `user&.address&.city` is `findById(id).map(User::address).map(Address::city)`. Rails' `try(:city)` is the same idea.
- `find_by` returns `nil` and `find` raises `RecordNotFound`. In Java, `Optional<User> findById` plus `orElseThrow(() -> new UserNotFound(id))` gives you both from one method.
- `value || default` maps to `orElse(default)`, but Ruby's `||` is lazy and `orElse` is not. The lazy one is `orElseGet`.
- Ruby has no compile-time help: any value can be `nil`. In Java the type `Optional<User>` documents the possibility, but a plain `User` can still be `null`, so the safety is by convention.

## Gotchas

- **`orElse` with a side effect.** `orElse(createDefaultUser())` inserts a row on every call. Use `orElseGet(() -> createDefaultUser())`.
- **Calling `get()` without checking.** It throws `NoSuchElementException: No value present`. Use `map`, `orElse`, `orElseThrow`, or `ifPresent`. If absence is truly a bug, `orElseThrow()` (Java 10) says so in its name.
- **`Optional.of(maybeNull)`.** Throws `NullPointerException` at once. Use `ofNullable` for values that may be null.
- **`map` where you need `flatMap`.** If the function already returns an `Optional`, `map` gives `Optional<Optional<T>>`, which will not fit an `Optional<T>` variable. Use `flatMap`.
- **Optional parameters.** `void search(Optional<String> filter)` still lets callers pass `null`, and makes every caller wrap. Use an overload, or a nullable parameter with a clear contract.
- **Returning a null Optional.** A method declared `Optional<T>` that returns `null` defeats the point. Return `Optional.empty()`.

## Interview questions

- **What is the difference between `orElse` and `orElseGet`?** `orElse` takes a value that is computed before the call, every time. `orElseGet` takes a `Supplier` that runs only when the Optional is empty, so use it when the default is expensive or has side effects.
- **Why not use `Optional` for fields?** It is not `Serializable`, frameworks like JPA and many JSON mappers do not map it naturally, and it adds an object per field. Keep the field nullable and return `Optional` from the getter if you like.
- **When is `Optional.get()` acceptable?** Almost never. After an `isPresent()` check it works, but `map` / `orElse` say the same thing more clearly. `orElseThrow()` is the honest name for "I know it is there".
- **How do you turn a `List<Optional<T>>` into a `List<T>`?** `list.stream().flatMap(Optional::stream).toList()`. `Optional.stream()` (Java 9) yields zero or one element.

## Try it

In `jshell`:

```java
String load() { System.out.print("load "); return "db"; }
var cached = Optional.of("cache");
cached.orElse(load());
cached.orElseGet(() -> load());
Optional.of("x").map(s -> (String) null);
Optional.of(17).filter(a -> a >= 18).map(a -> "adult").orElse("minor");
```

Observe that `load ` prints for the `orElse` line but not for `orElseGet`, even though both return `"cache"`. The `map` returning null gives `Optional.empty`, and the age check gives `"minor"`.
