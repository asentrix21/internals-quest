## The idea

Files, sockets, database connections and locks must be released even when something fails. Before Java 7 that meant a `finally` block around every resource, often nested, often wrong. **try-with-resources** does it for you:

```java
try (var conn = dataSource.getConnection();
     var stmt = conn.prepareStatement("select total from orders where id = ?")) {
    stmt.setLong(1, orderId);
    // ...
}   // stmt.close(), then conn.close(), always
```

Anything that implements `AutoCloseable` can go in the parentheses. The resources close automatically, in reverse order, whether the block finishes normally or throws.

The second half of this level is exception **design**: what to throw, what to catch, and where to log, so that failures in a backend are visible exactly once and carry enough context to debug.

## How it works inside

The compiler rewrites try-with-resources into roughly this (simplified for one resource):

```text
final Resource r = init();            // if init throws, nothing to close
Throwable primary = null;
try {
    body;
} catch (Throwable t) {
    primary = t;
    throw t;
} finally {
    if (r != null) {                   // a null resource is skipped, no NPE
        if (primary != null) {
            try { r.close(); }
            catch (Throwable s) { primary.addSuppressed(s); }   // close failure is kept, not lost
        } else {
            r.close();                 // close failure becomes the exception
        }
    }
}
```

Three behaviours fall out of this:

1. **Reverse close order.** Each resource gets its own nested block, so the last one opened closes first. That matters: a statement must close before its connection.
2. **Partial initialisation is safe.** If the second resource's constructor throws, the first one is already open and is closed.
3. **Suppressed exceptions.** If the body throws and `close()` also throws, the body's exception wins and the close failure is attached via `addSuppressed`. Read it back with `getSuppressed()`. Stack traces print it under `Suppressed:`.

Compare the old `try`/`finally`. If the body throws and the `finally` block's `close()` throws too, the close exception **replaces** the original. You lose the real error and debug a misleading "stream closed".

`finally` has other sharp edges, all in the language spec:

| Code | Result |
|---|---|
| `try { return 1; } finally { return 2; }` | returns `2` |
| `try { throw ex; } finally { return "ok"; }` | returns `"ok"`, exception discarded |
| `int x = 1; try { return x; } finally { x = 2; }` | returns `1` (the value was already saved) |
| `try { System.exit(0); } finally { ... }` | `finally` never runs |

`AutoCloseable.close()` throws `Exception`. The older `Closeable.close()` throws `IOException` and must be **idempotent**: calling it twice is harmless. Make your own `close()` methods idempotent too, and declare a narrower `throws` (or none) so callers are not forced to catch `Exception`.

Since Java 9 you can also put an existing variable in the header, `try (conn) { ... }`, as long as it is final or effectively final.

## Code you will write

```java
import java.util.*;

// One exception type per failure a caller might handle differently.
class OrderNotFoundException extends RuntimeException {
    private final long orderId;
    OrderNotFoundException(long orderId) {
        super("order " + orderId + " not found");
        this.orderId = orderId;
    }
    long orderId() { return orderId; }
}

// A resource of your own: idempotent close, no checked exception.
class ExportFile implements AutoCloseable {
    private boolean closed;
    void write(String line) { if (closed) throw new IllegalStateException("closed"); }
    @Override public void close() {
        if (closed) return;
        closed = true;
        // flush and release here
    }
}

class OrderService {
    private final Map<Long, String> orders = new HashMap<>();

    // Absence is normal: return Optional.
    Optional<String> find(long id) { return Optional.ofNullable(orders.get(id)); }

    // Absence breaks the caller's contract: throw a specific exception.
    String get(long id) { return find(id).orElseThrow(() -> new OrderNotFoundException(id)); }

    void export(List<Long> ids) {
        try (var file = new ExportFile()) {
            for (long id : ids) file.write(get(id));
        }
        // No catch here. Let OrderNotFoundException reach the web layer,
        // which maps it to a 404 and logs once.
    }
}
```

In Spring, the "log once at the edge" point is usually a `@RestControllerAdvice` with `@ExceptionHandler(OrderNotFoundException.class)` returning a 404. Lower layers add context by wrapping with a cause, not by logging.

## Coming from Rails

- `File.open(path) { |f| ... }` is Ruby's try-with-resources: the block form closes the file for you. Java needs `AutoCloseable` plus the `try (...)` syntax to get the same guarantee.
- Ruby's `ensure` is Java's `finally`, with the same trap: an explicit `return` in `ensure` swallows the exception.
- `rescue_from ActiveRecord::RecordNotFound` in a controller maps to Spring's `@ExceptionHandler` in a `@ControllerAdvice`: one central place that turns exceptions into HTTP responses.
- Ruby has no suppressed exceptions. If `ensure` raises, the original error is lost, much like Java's plain `finally`.

## Gotchas

- **`return` in `finally`.** It overrides the `try`'s return and silently discards any exception. Never return or throw from `finally`.
- **Closing in `finally` by hand.** A throwing `close()` masks the body's exception. Use try-with-resources, which keeps both.
- **`catch (Exception e)` everywhere.** It also catches `NullPointerException` and other bugs, then hides them behind a fallback value. Catch the specific types you can handle.
- **Log and rethrow at every layer.** Each layer logs the same stack trace, so one failure becomes five error entries. Either handle it (and log), or wrap and rethrow (and don't log). Log once at the boundary.
- **Generic exception types.** `throw new RuntimeException("not found")` forces callers to parse messages. Give each recoverable case its own type with the data as fields.
- **Non-idempotent `close()`.** Frameworks and nested wrappers may call it twice. Guard with a `closed` flag.

## Interview questions

**In what order are resources closed, and what if one fails to open?** In reverse order of declaration. If a later resource's initialiser throws, the ones already opened are closed before the exception propagates.

**What are suppressed exceptions?** When the try block throws and `close()` throws as well, the close exception is attached to the primary one with `addSuppressed` instead of replacing it. `getSuppressed()` returns them, and stack traces print them.

**What does `try { return 1; } finally { return 2; }` return, and why is it bad?** It returns `2`, because the `finally` completes abruptly and overrides the pending return. The same mechanism discards a pending exception, which hides failures.

**When should a lookup throw versus return `Optional`?** Return `Optional` when absence is an ordinary outcome the caller should handle. Throw a specific unchecked exception when absence means the caller's assumptions are broken, such as an ID taken from a URL that must exist.

**Why is "log and rethrow" an anti-pattern?** The same failure gets logged at every layer it passes through, cluttering logs and alerts. Add context by wrapping with a cause, and log once where the exception is finally handled.

## Try it

Paste into `jshell`:

```java
record Res(String name) implements AutoCloseable {
    Res { System.out.println("open " + name); }
    public void close() { System.out.println("close " + name); throw new IllegalStateException("close " + name); }
}
try (var a = new Res("A"); var b = new Res("B")) { throw new RuntimeException("body"); }
catch (RuntimeException e) { System.out.println(e.getMessage() + " " + Arrays.toString(e.getSuppressed())); }
```

You should see `open A`, `open B`, `close B`, `close A`, then `body` with two suppressed exceptions, `close B` first. Then write `int f() { try { throw new RuntimeException(); } finally { return 7; } }` and call `f()`: it returns `7` and the exception disappears.
