## The idea

Java gives you three building blocks for types: **classes** (state plus behaviour), **interfaces** (a contract, plus optional shared behaviour since Java 8) and **abstract classes** (a half-built class you finish by extending it). A class can extend exactly one class but implement any number of interfaces.

The split exists because multiple inheritance of *state* is where things get messy: two parents with a field of the same name, two constructors to run. Java allows multiple inheritance of *contracts* and, since default methods, of *behaviour*, but never of fields.

Pick by the question you are answering:

| You need | Use |
|---|---|
| A capability many unrelated types share (`Comparable`, `Notifier`) | interface |
| Shared fields, a constructor, or a fixed algorithm with blanks to fill | abstract class |
| A closed set of variants | `sealed interface` plus records |

## How it works inside

**Default methods** are ordinary instance methods stored in the interface's class file. When `OrderService implements Audited`, the JVM finds `tag()` on `Audited` if no class in the hierarchy defines it. Rules for conflicts:

1. A method from a class always beats an interface default.
2. A more specific interface beats its parent interface.
3. Otherwise two unrelated defaults with the same signature is a **compile error**. You must override and pick one with `Audited.super.tag()`.

**Static interface methods** belong to the interface only. They are not inherited, so `OrderIds.next()` does not compile even if `OrderIds implements Ids`. Call `Ids.next()`.

**Interface fields** are implicitly `public static final`. They are constants, not state.

**Access modifiers** form a ladder:

```text
private        same top-level class only
(no modifier)  same package            <- "package-private", the default
protected      same package + subclasses in other packages
public         everyone
```

Note that `protected` is *wider* than package-private, not narrower. Any class in the same package can read a `protected` field.

**Nested vs inner classes.** A `static` nested class is a normal class that lives inside another for namespacing and access to its private members. A non-static **inner** class needs an outer instance: `outer.new Row()`. When it uses that instance, javac adds a hidden `final Outer this$0` field and passes the outer object to its constructor. That hidden reference keeps the outer object alive as long as the inner one lives.

**Static vs instance.** A `static` field has one copy per class, stored with the class. An instance field has one copy per object. Static methods have no `this`, so they cannot touch instance fields directly.

## Code you will write

```java
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

interface Notifier {
    void send(String userId, String message);

    // Added later without breaking existing implementations.
    default void sendAll(List<String> userIds, String message) {
        userIds.forEach(id -> send(id, message));
    }

    static Notifier noop() { return (id, msg) -> { }; }   // factory, not inherited
}

// Shared state and a fixed algorithm: an abstract class fits.
abstract class ScheduledJob {
    private final String name;
    private Instant lastRun;

    protected ScheduledJob(String name) { this.name = name; }

    public final void runOnce() {          // template method: subclasses fill in doWork
        doWork();
        lastRun = Instant.now();
        System.out.println(name + " ran, lastRun set: " + (lastRun != null));
    }

    protected abstract void doWork();
}

class InvoiceReport {
    private final List<Row> rows = new ArrayList<>();

    // Static nested: no hidden reference to InvoiceReport.
    static final class Row {
        final String invoiceId;
        final long cents;
        Row(String invoiceId, long cents) { this.invoiceId = invoiceId; this.cents = cents; }
    }

    void add(String id, long cents) { rows.add(new Row(id, cents)); }
    long total() { return rows.stream().mapToLong(r -> r.cents).sum(); }
}

public class Main {
    public static void main(String[] args) {
        Notifier email = (id, msg) -> System.out.println("email " + id + ": " + msg);
        email.sendAll(List.of("u1", "u2"), "invoice ready");
        Notifier.noop().send("u3", "ignored");

        new ScheduledJob("cleanup") {
            @Override protected void doWork() { System.out.println("deleting temp files"); }
        }.runOnce();

        var report = new InvoiceReport();
        report.add("inv-1", 1_500);
        report.add("inv-2", 2_500);
        System.out.println(report.total());   // 4000
    }
}
```

## Coming from Rails

- A Ruby **module** mixed in with `include` is close to an interface with default methods, but modules can hold instance variables and Java interfaces cannot hold state.
- Ruby has no abstract classes. The Rails habit of `raise NotImplementedError` in a base class becomes `abstract void doWork();`, and the compiler enforces it instead of a runtime error.
- Ruby's `private` means "no explicit receiver"; Java's `private` means "only code in this top-level class". Java's default, package-private, has no Ruby equivalent. Think of it as "visible inside this folder".
- Class methods (`def self.find`) map to `static` methods, but Ruby class methods are inherited and can be overridden. Java static methods are only hidden (see the dispatch level).

## Gotchas

- **Two defaults collide.** Implementing two interfaces with the same default method fails to compile. Override it and delegate with `A.super.method()`.
- **Inner class leaks.** A non-static inner class (or anonymous class) handed to a long-lived cache or executor keeps its outer object alive. Make it `static` unless it truly needs the outer instance.
- **`protected` leaks within the package.** Any class in the same package can read a `protected` field. Use `private` plus a getter if that matters.
- **Default methods cannot override `Object` methods.** `default boolean equals(Object o)` in an interface is a compile error. Classes always win for `equals`, `hashCode` and `toString`.
- **Forgetting package-private exists.** A method with no modifier is invisible outside its package. Code in `com.app.web` calling it fails to compile with "is not public".

## Interview questions

- **Abstract class or interface?** An interface for a capability that unrelated classes share; an abstract class when subclasses share state, a constructor or a fixed algorithm. Since Java 8 both can carry behaviour, so the deciding factor is state.
- **Why does Java allow multiple interfaces but one superclass?** Multiple inheritance of fields and constructors creates ambiguity about layout and initialisation order. Interfaces carry no instance state, and conflicting defaults are a compile error you resolve explicitly.
- **Why were default methods added?** To evolve interfaces such as `Collection` (adding `stream()`, `forEach`) without breaking every existing implementation.
- **Static nested vs inner class?** An inner class holds a reference to an enclosing instance and needs one to be created. A static nested class does not, so it is cheaper and cannot leak its outer object.

## Try it

In `jshell`, define two interfaces with the same default method and a class implementing both:

```java
interface A { default String hi() { return "A"; } }
interface B { default String hi() { return "B"; } }
class C implements A, B { }
```

Observe the error "inherits unrelated defaults". Now redefine `C` with `public String hi() { return A.super.hi() + B.super.hi(); }` and call `new C().hi()`: you get `"AB"`.
