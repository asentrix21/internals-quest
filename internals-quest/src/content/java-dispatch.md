## The idea

When you write `notifier.send(msg)`, two separate decisions happen at two separate times:

1. **Compile time: which method signature?** javac looks at the *declared* (static) types of the receiver and the arguments and picks one overload. This is **overloading**: same name, different parameter lists.
2. **Run time: which implementation of that signature?** The JVM looks at the *actual* class of the receiver object and runs its version. This is **overriding**: a subclass redefines a method with the same signature.

Almost every tricky dispatch question in an interview is a mix-up between these two steps. Keep them apart and the puzzles become mechanical.

## How it works inside

javac writes the chosen signature into the bytecode. For an ordinary instance call it emits `invokevirtual Base.who()Ljava/lang/String;`. At run time the JVM reads the receiver's class and looks up `who()` in that class's **method table** (vtable): an array of method pointers where each overridable method has a fixed slot, and a subclass's table copies its parent's and overwrites the slots it overrides.

```text
Base b = new Sub();  f(b);

compile time:  static type of b is Base  -> pick f(Base)       (overload)
run time:      inside f, b.who()          -> Sub's vtable slot  (override)
result:        "f(Base):sub"
```

Things that are **not** dispatched dynamically:

- **`static` methods** use `invokestatic`, bound to the declared type. A subclass static method with the same signature **hides** the parent's; it does not override it.
- **`private` methods** cannot be overridden. A call to a private method always runs the version in the class that wrote the call.
- **Fields** are never dispatched. `x.label` reads the field of the declared type of `x`. Only methods are virtual.
- **`super.m()`** uses `invokespecial`: it calls the parent's implementation directly, skipping the vtable.

**`final`** on a method blocks overriding; on a class it blocks subclassing. **Covariant returns** let an override narrow the return type (`Circle copy()` overriding `Shape copy()`). The JVM matches methods by exact descriptor including return type, so javac generates a hidden **bridge method** `Shape copy()` in `Circle` that calls `Circle copy()`.

An override may not reduce visibility (public to package-private fails to compile) and may not throw broader checked exceptions. `@Override` makes javac check that you really override something.

## Code you will write

```java
import java.util.List;

sealed interface Payment permits Card, BankTransfer { }
record Card(String last4) implements Payment { }
record BankTransfer(String iban) implements Payment { }

abstract class Notifier {
    // Template method: final so subclasses can't skip the logging.
    public final void notify(String user, String msg) {
        System.out.println("[" + channel() + "] " + format(user, msg));
    }
    protected abstract String channel();
    protected String format(String user, String msg) { return user + ": " + msg; }
}

class SmsNotifier extends Notifier {
    @Override protected String channel() { return "sms"; }
    @Override protected String format(String user, String msg) {
        String full = super.format(user, msg);            // reuse the parent's version
        return full.length() > 20 ? full.substring(0, 20) : full;   // SMS is short
    }
}

// Composition: wrap a notifier instead of extending it.
class RetryingNotifier {
    private final Notifier delegate;
    RetryingNotifier(Notifier delegate) { this.delegate = delegate; }
    void notify(String user, String msg) {
        for (int i = 0; i < 2; i++) delegate.notify(user, msg + " #" + i);
    }
}

public class Main {
    // Double dispatch on the argument's runtime type: pattern switch.
    static String fee(Payment p) {
        return switch (p) {
            case Card c -> "2.9% on card " + c.last4();
            case BankTransfer b -> "flat 0.50";
        };
    }

    public static void main(String[] args) {
        Notifier n = new SmsNotifier();               // static type Notifier, runtime SmsNotifier
        n.notify("ana", "your order shipped today");  // runs SmsNotifier.channel and format
        new RetryingNotifier(n).notify("bo", "hi");
        for (Payment p : List.of(new Card("4242"), new BankTransfer("DE89")))
            System.out.println(fee(p));
    }
}
```

## Coming from Rails

- Ruby has **no overloading**. Defining `def charge(x)` twice keeps the last one. Java picks among same-named methods by parameter types at compile time, which Ruby never does.
- Ruby method calls are all dynamic, like Java's `invokevirtual`, but looked up by name at call time. Java fixes the signature when compiling, so adding an overload can silently change which method an existing call binds to on recompile.
- Ruby **class methods are inherited and overridable** through the singleton class. Java `static` methods are only hidden: `Parent p = new Child(); p.name()` runs `Parent.name()`.
- Ruby instance variables live on the object, so a subclass and parent share one `@label`. In Java a subclass field with the same name creates a **second field** that shadows the first.

## Gotchas

- **Overridable call in a constructor.** A base constructor calling an abstract method runs the subclass version before the subclass's fields are initialised, so they are still `null`. Do not call overridable methods from constructors.
- **`List<Integer>.remove(1)`** binds to `remove(int index)`, not `remove(Object)`. Write `remove(Integer.valueOf(1))` to remove by value.
- **Extending a collection to add behaviour.** `HashSet.addAll` calls `add` internally, so overriding both double counts. Wrap the set (composition) instead of extending it.
- **Overload instead of override.** `equals(Order o)` overloads `equals(Object)`, and collections never call it. Always put `@Override` on overrides so javac catches this.
- **Shadowed fields.** Redeclaring a parent's field in a subclass gives two fields, and which one you read depends on the declared type. Never redeclare; use a getter.

## Interview questions

- **Overloading vs overriding?** Overloading is several methods with the same name and different parameters, chosen by javac from static types. Overriding is a subclass replacing an inherited method with the same signature, chosen by the JVM from the receiver's runtime class.
- **Can you override a static method?** No. A same-signature static in a subclass hides the parent's, and the call is bound to the declared type at compile time.
- **How does the JVM find the right override fast?** Each class has a vtable with a fixed slot per virtual method; `invokevirtual` indexes into the receiver class's table. The JIT inlines monomorphic call sites.
- **Why prefer composition over inheritance?** Inheritance couples you to the parent's internal self-calls and breaks when the parent changes. Composition depends only on the public contract and can swap the delegate.

## Try it

Save as `Main.java` and run `java Main.java`:

```java
public class Main {
    static class Shape { Shape copy() { return new Shape(); } }
    static class Circle extends Shape { @Override Circle copy() { return new Circle(); } }
    static String f(Object o) { return "object"; }
    static String f(String s) { return "string"; }
    public static void main(String[] a) {
        Object x = "hi";
        System.out.println(f(x) + " " + f("hi"));     // object string
        Shape s = new Circle();
        System.out.println(s.copy().getClass().getSimpleName());   // Circle
    }
}
```

Then `javac -d out Main.java && javap -p out/Main\$Circle.class`. Observe two `copy()` methods: yours returning `Circle` and the bridge returning `Shape`.
