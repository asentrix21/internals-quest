## The idea

The JVM doesn't load your whole application at startup. The first time something needs a class, it reads the bytes from a jar or the JDK image, checks them, and runs the class's static setup code. That is **class loading**.

Lazy loading keeps startup fast: you pay only for classes you touch. The cost is that errors show up late. A missing jar fails the first request that reaches the class, not the build.

Loaders also give **isolation**. A class is identified by its name *and* the loader that defined it, so an app server can run two versions of one library side by side.

## How it works inside

Every class goes through three phases:

```text
Loading       find the bytes (jar, dir, network), parse them, create the Class object
Linking
  Verify      check the bytecode is safe (stack types, jumps, access rules)
  Prepare     allocate static fields, set them to defaults: 0, false, null
  Resolve     turn symbolic references ("java/util/List.size") into real pointers, often lazily
Initialization  run <clinit>: static field initializers and static {} blocks, top to bottom
```

Initialization happens on **first active use**: `new`, a static method call, reading or writing a static field, `Class.forName(name)`, or initializing a subclass (the superclass goes first). These do **not** initialize: creating an array of it, reading a `static final` compile-time constant (javac copies the value into the caller), `ClassLoader.loadClass`, and the `Foo.class` literal.

Initialization holds a per-class lock: if two threads arrive at once, one runs `<clinit>` and the other waits.

Loaders form a chain and use **parent delegation**: before loading a class itself, a loader asks its parent.

```text
Bootstrap  (shows as null)   java.base: String, HashMap, Thread
   ^ parent
Platform   ("platform")      java.sql, java.net.http, ...
   ^ parent
Application ("app")          your code and the classpath jars
   ^ parent
Custom loaders               plugins, one per web app in Tomcat
```

So nobody can replace `java.lang.String` from the classpath: the bootstrap loader answers first. Tomcat's web app loaders go **child-first** for app classes, so each app's `WEB-INF/lib` wins over the server's copy.

Two failures that sound alike:

| Error | Meaning | Usual cause |
|---|---|---|
| `ClassNotFoundException` (checked) | You asked by name (`Class.forName`, `loadClass`) and no loader found it | Typo in config, missing plugin jar |
| `NoClassDefFoundError` (an `Error`) | Compiled code referenced the class, and at runtime it can't be defined | Jar missing at runtime, or its static init already failed |

The sneaky case: if `<clinit>` throws, the first caller gets `ExceptionInInitializerError` and the class is marked broken. Every later caller gets `NoClassDefFoundError: Could not initialize class X`, without the real cause.

## Code you will write

A lazy, thread-safe singleton with no locks on the read path:

```java
import java.util.Map;

public final class FxRates {
    private final Map<String, Double> rates;

    private FxRates() {
        System.out.println("loading rates");     // runs once, on the first get()
        rates = Map.of("EUR", 1.08, "GBP", 1.27);
    }

    // Holder is not initialized until get() first reads INSTANCE.
    // The JVM's class-init lock makes this safe across threads.
    private static final class Holder {
        static final FxRates INSTANCE = new FxRates();
    }

    public static FxRates get() { return Holder.INSTANCE; }

    public double toUsd(String ccy, double amount) { return rates.get(ccy) * amount; }
}
```

When a class "works locally but not in prod", find out which loader and jar supplied it:

```java
static void whereFrom(Class<?> c) {
    var source = c.getProtectionDomain().getCodeSource();
    System.out.println(c.getName() + " <- " + c.getClassLoader() + " @ "
            + (source == null ? "JDK runtime image" : source.getLocation()));
}
// whereFrom(String.class);      java.lang.String <- null @ JDK runtime image
// whereFrom(FxRates.class);     FxRates <- jdk.internal.loader.ClassLoaders$AppClassLoader@... @ file:/app/classes/
```

For every class at once, start the JVM with `-Xlog:class+load=info`.

## Coming from Rails

- **Zeitwerk vs lazy loading.** Zeitwerk loads `app/models/order.rb` when Ruby first hits the missing constant `Order`. The JVM does the same for every class, in every environment.
- **Class bodies vs `<clinit>`.** A Ruby class body runs top to bottom when the file is required. Java's static initializers also run top to bottom, but only on first active use, and only once per loader.
- **Dev reloading.** Rails removes constants and loads the files again. Java can't redefine a loaded class in place, so Spring Boot DevTools throws away a whole class loader and creates a new one.
- **Gem versions.** Bundler allows one version of a gem per process. A flat Java classpath is similar (the first jar wins), but separate class loaders can hold two versions at once.

## Gotchas

- **Static field order matters.** `static final Registry INSTANCE = new Registry();` declared above `static final Map DEFAULTS = new HashMap<>();` runs the constructor while `DEFAULTS` is still `null`. Declare dependencies first, or use the holder idiom.
- **"Could not initialize class X".** That is a second failure. Search the logs for the first `ExceptionInInitializerError`, which carries the real cause.
- **Constants are copied into callers.** Change `static final int MAX = 10` in a library jar and callers compiled against the old jar still see 10. Rebuild the callers, or make the value non-constant.
- **Same name, different loader, different class.** `ClassCastException: Order cannot be cast to Order` means two loaders each defined `Order`. Look for a duplicate jar in a plugin or web app.
- **Class loader leaks.** After a hot redeploy, a thread the app started, a JDBC driver left in `DriverManager`, or a `ThreadLocal` on a server thread keeps the old app's loader reachable, and with it every class it loaded. A few redeploys later: `OutOfMemoryError: Metaspace`. Stop threads and deregister drivers on shutdown.

## Interview questions

- **What are the phases of class loading?** Loading reads the bytes and creates the `Class`. Linking verifies, prepares statics with default values, and resolves references. Initialization runs `<clinit>` on first active use.
- **What is parent delegation and why does it exist?** A loader asks its parent before loading a class itself. Core classes then always come from the bootstrap loader, which protects `java.*` and avoids duplicate copies.
- **ClassNotFoundException vs NoClassDefFoundError?** The first is a checked exception from loading by name. The second is an `Error` when compiled code's dependency can't be defined at runtime, often because its static initializer failed earlier.
- **Why is the holder idiom thread-safe?** Class initialization holds a JVM lock, and the nested class isn't initialized until `get()` first touches it.

## Try it

Save this as `Init.java` and run `java Init.java`:

```java
public class Init {
    static class Config {
        static { System.out.println("Config init"); }
        static final int MAX = 10;
        static int count = 5;
    }
    public static void main(String[] args) {
        Config[] slots = new Config[3];
        System.out.println(Config.MAX);
        System.out.println(Config.count);
    }
}
```

You'll see `10`, then `Config init`, then `5`. The array and the constant don't trigger initialization; reading `count` does. Now run `javac Init.java && java -Xlog:class+load=info Init | grep -iE 'init|^[0-9]'`. The log line for `Init$Config` appears before `10`: the class is *loaded* well before it is *initialized*.
