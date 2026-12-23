## The idea

Java splits exceptions into two kinds, and the compiler treats them differently.

- **Checked exceptions** (`IOException`, `SQLException`, `InterruptedException`) must be caught or declared with `throws`. The compiler refuses to build code that ignores them.
- **Unchecked exceptions** (`IllegalArgumentException`, `NullPointerException`, `IllegalStateException`) need no declaration. They usually mean a bug or a broken precondition.

The idea behind checked exceptions: failures a caller can reasonably recover from (a missing file, a dropped connection) should be part of the method's signature, like its return type. In practice, most callers cannot recover and only pass the exception up. Modern frameworks, Spring above all, lean heavily on unchecked exceptions for that reason.

## How it works inside

Everything throwable extends `Throwable`:

```text
Throwable
├── Error                      unchecked: JVM trouble, don't catch
│   ├── OutOfMemoryError
│   └── StackOverflowError
└── Exception                  checked (unless under RuntimeException)
    ├── IOException
    │   └── FileNotFoundException
    ├── SQLException
    ├── InterruptedException
    └── RuntimeException       unchecked
        ├── IllegalArgumentException
        │   └── NumberFormatException
        ├── IllegalStateException
        ├── NullPointerException
        └── UncheckedIOException
```

The rule is simple: **checked = `Exception` and its subclasses, minus the `RuntimeException` branch.** The check is purely a compiler feature. The JVM does not care. Bytecode can throw a checked exception from a method with no `throws` clause, which is how Kotlin and Lombok's `@SneakyThrows` get away with it.

The compiler enforces a few more rules:

- An overriding method **cannot throw broader checked exceptions** than the method it overrides. A `Loader.load()` with no `throws` cannot be implemented by a method that throws `IOException`.
- `catch` blocks must go from specific to general. `catch (Exception e)` before `catch (IOException e)` is a compile error: the second block is unreachable.
- **Precise rethrow** (Java 7+): if you `catch (Exception e)` and rethrow `e` unchanged, the compiler knows only the checked exceptions the `try` could throw, so the method can declare `throws IOException` instead of `throws Exception`.

**What an exception costs.** The expensive part is not the `throw`. It is the constructor, which calls `fillInStackTrace()` and walks the whole stack. A deep Spring call stack has hundreds of frames. Throwing thousands of exceptions per second for normal control flow shows up in profiles. For a deliberate, high-volume signal you can skip the trace with the protected constructor `super(message, null, false, false)`.

HotSpot has its own trick: when the same built-in exception (`NullPointerException`, `ArithmeticException`) is thrown many times from one hot spot, the JIT may reuse a preallocated instance **with no message and no stack trace**. On JDK 21 with default settings, a hot loop of NPEs ends up throwing exceptions with an empty stack trace. If your logs show bare `java.lang.NullPointerException` lines, look for earlier occurrences with full traces, or run with `-XX:-OmitStackTraceInFastThrow`.

## Code you will write

```java
import java.io.*;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.BlockingQueue;
import java.util.function.Consumer;

// Domain exception: unchecked, carries data, keeps the cause.
class ReportLoadException extends RuntimeException {
    private final String reportId;
    ReportLoadException(String reportId, Throwable cause) {
        super("could not load report " + reportId, cause);   // pass the cause!
        this.reportId = reportId;
    }
    String reportId() { return reportId; }
}

class ReportStore {
    private final Path dir;
    ReportStore(Path dir) { this.dir = dir; }

    String load(String id) {
        try {
            return Files.readString(dir.resolve(id + ".csv"));
        } catch (NoSuchFileException e) {
            throw new ReportLoadException(id, e);          // translate at the boundary
        } catch (IOException e) {
            throw new UncheckedIOException(e);             // JDK's standard wrapper
        }
    }

    // Lambdas cannot throw checked exceptions out of Function.apply.
    List<String> loadAll(List<String> ids) {
        return ids.stream().map(this::load).toList();      // load() is unchecked, so fine
    }
}

// A worker that respects interruption.
static void drain(BlockingQueue<String> queue, Consumer<String> handler) {
    try {
        while (true) handler.accept(queue.take());
    } catch (InterruptedException e) {
        Thread.currentThread().interrupt();                // restore the flag
    }
}
```

Spring follows the same pattern at scale. `JdbcTemplate` catches `SQLException` and throws subclasses of `DataAccessException`, which is unchecked. Service interfaces stay free of `throws SQLException`, and `@Transactional` rolls back by default on any `RuntimeException` or `Error`, but **commits** on a checked exception unless you add `rollbackFor`.

## Coming from Rails

- Ruby has only unchecked exceptions. `rescue` is optional everywhere, which is how Spring-style Java code feels too.
- `rescue => e` catches `StandardError`, not `Exception`. Java's equivalent good habit is catching a specific type, never `Throwable`.
- Ruby's `raise NewError, "msg"` inside a `rescue` sets `cause` automatically. Java does not: you must pass the cause into the constructor or the original trace is lost.
- ActiveRecord raises `ActiveRecord::RecordNotFound` from `find`. The Spring Data equivalent returns `Optional` from `findById`, and you decide whether absence is an exception.

## Gotchas

- **Losing the cause.** `throw new RuntimeException("failed: " + e.getMessage())` drops the original stack trace. Always pass `e` as the cause.
- **Checked exception inside a lambda.** `files.forEach(f -> Files.readString(f))` does not compile, even if the enclosing method declares `throws IOException`. Wrap in `UncheckedIOException` inside the lambda, or use a plain loop.
- **Swallowing `InterruptedException`.** Catching it and carrying on clears the interrupt flag, so shutdown hangs. Restore it with `Thread.currentThread().interrupt()` or rethrow.
- **Checked exceptions and `@Transactional`.** A checked exception does not trigger rollback by default. Add `rollbackFor = Exception.class` or throw an unchecked exception.
- **Exceptions as control flow.** Using `try { Integer.parseInt(s) } catch` to test "is this a number" in a hot loop pays for a stack trace on every miss. Validate first, or use a no-trace exception.

## Interview questions

**What is the difference between checked and unchecked exceptions?** Checked exceptions extend `Exception` but not `RuntimeException`, and the compiler forces callers to catch or declare them. Unchecked exceptions (`RuntimeException` and `Error`) need no declaration. The distinction exists only in the compiler, not the JVM.

**Why does Spring prefer unchecked exceptions?** Most data-access failures cannot be handled by the immediate caller, and checked exceptions would leak `SQLException` into every service signature. Spring translates them into the unchecked `DataAccessException` hierarchy so code catches only what it can handle.

**Should you catch `Error`?** Almost never. `OutOfMemoryError` or `StackOverflowError` leaves the JVM in an unreliable state. Let it propagate, log at the top level, and let the process restart.

**Why are exceptions expensive?** Construction captures the stack trace by walking every frame. Throwing in a hot path costs far more than returning a value. Override with `writableStackTrace = false` for high-volume signals.

## Try it

In `jshell`:

```java
try { Integer.parseInt("12a"); } catch (IllegalArgumentException e) { System.out.println(e.getClass()); }
var e = new UncheckedIOException("load failed", new IOException("disk"));
e.getMessage() + " / " + e.getCause().getMessage()
class Cheap extends RuntimeException { Cheap() { super("x", null, false, false); } }
new Cheap().getStackTrace().length
```

You should see `NumberFormatException` caught as an `IllegalArgumentException`, the message chain `load failed / disk`, and a stack trace of length `0`. Then write a `List<Path>` and try `paths.forEach(p -> Files.readString(p))` to see the compile error.
