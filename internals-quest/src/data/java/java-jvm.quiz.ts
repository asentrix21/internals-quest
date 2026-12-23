import type { Question } from '../../types.ts'

// Quiz questions for java-jvm, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'java-classloading': [
    {
      q: 'What does this print?',
      code: `class Config {
    static { System.out.println("Config init"); }
    static final int MAX = 10;
    static int count = 5;
}
// in main:
System.out.println(Config.MAX);
System.out.println(Config.count);`,
      options: [
        '`10`, `Config init`, `5`',
        '`Config init`, `10`, `5`',
        '`10`, `5`',
        '`Config init`, `10`, `Config init`, `5`',
      ],
      answer: 0,
      explain: '`MAX` is a compile-time constant, so javac copies `10` into `main` and `Config` isn’t touched. Reading `count` is an active use and runs the static block once.',
    },
    {
      q: 'What does this print?',
      code: `class Parent {
    static int shared = 1;
    static { System.out.println("Parent init"); }
}
class Child extends Parent {
    static { System.out.println("Child init"); }
}
// in main:
Child[] kids = new Child[3];
System.out.println(Child.shared);`,
      options: ['`Parent init`, `Child init`, `1`', '`Child init`, `Parent init`, `1`', '`1`', '`Parent init`, `1`'],
      answer: 3,
      explain: 'Creating an array doesn’t initialize `Child`. `Child.shared` is really `Parent`’s field, so only the class that declares it is initialized.',
    },
    {
      q: 'With `FX_RATE` unset, what does this print?',
      code: `class Rates {
    static final double FX = Double.parseDouble(
        System.getenv().getOrDefault("FX_RATE", "oops"));
}
// in main:
for (int i = 0; i < 2; i++) {
    try { System.out.println(Rates.FX); }
    catch (Throwable t) { System.out.println(t.getClass().getSimpleName()); }
}`,
      options: [
        '`NumberFormatException` twice',
        '`ExceptionInInitializerError` twice',
        '`ExceptionInInitializerError`, then `NoClassDefFoundError`',
        '`NumberFormatException`, then `ExceptionInInitializerError`',
      ],
      answer: 2,
      explain: 'The first failure wraps the cause in `ExceptionInInitializerError` and marks the class broken. Every later use gets `NoClassDefFoundError: Could not initialize class Rates`.',
    },
    {
      q: 'The first access to `Registry.DEFAULTS` fails. Why?',
      code: `class Registry {
    static final Registry INSTANCE = new Registry();
    static final Map<String, String> DEFAULTS = new HashMap<>();

    private Registry() {
        DEFAULTS.put("region", "eu");
    }
}`,
      options: [
        '`HashMap` can’t be used during static initialization because it isn’t thread-safe',
        'Static initializers run top to bottom, so the constructor runs while `DEFAULTS` is still `null`',
        'A `private` constructor can’t be called from a static field initializer',
        'A `static final` map can’t be modified after it’s assigned',
      ],
      answer: 1,
      explain: 'Preparation set `DEFAULTS` to `null`, and `INSTANCE` is initialized first. The NPE surfaces as `ExceptionInInitializerError`. Swap the two lines.',
    },
    {
      q: 'What does this print?',
      code: `class Audit { static { System.out.println("Audit init"); } }
// in main:
ClassLoader cl = Main.class.getClassLoader();
Class<?> a = cl.loadClass("Audit");
System.out.println("loaded");
Class<?> b = Class.forName("Audit");
System.out.println(a == b);`,
      options: [
        '`loaded`, `Audit init`, `true`',
        '`Audit init`, `loaded`, `true`',
        '`loaded`, `Audit init`, `false`',
        '`loaded`, `true`',
      ],
      answer: 0,
      explain: '`loadClass` loads without initializing. `Class.forName(name)` initializes by default, and returns the same `Class` object because the same loader defined it.',
    },
    {
      q: 'Two `URLClassLoader`s, both with the platform loader as parent, load `Plugin` from the same directory. What does this print?',
      code: `Class<?> a = loader1.loadClass("Plugin");
Class<?> b = loader2.loadClass("Plugin");
System.out.println(a.getName().equals(b.getName()));
System.out.println(a == b);
Object p = a.getDeclaredConstructor().newInstance();
System.out.println(b.isInstance(p));`,
      options: [
        '`true`, `true`, `true`',
        '`true`, `false`, `true`',
        '`false`, `false`, `false`',
        '`true`, `false`, `false`',
      ],
      answer: 3,
      explain: 'A runtime class is its name plus its defining loader. Neither parent can find `Plugin`, so each loader defines its own copy, and a cast between them throws `ClassCastException`.',
    },
    {
      q: 'Why can’t you replace the JDK’s `java.lang.String` by putting your own `String.class` on the classpath?',
      options: [
        'The verifier rejects any class whose name matches a JDK class',
        'javac refuses to compile a class named `String`',
        'The app loader asks its parents first, and the bootstrap loader already supplies `java.lang.String`',
        'The classpath is only searched for classes outside the `java` package when running in a container',
      ],
      answer: 2,
      explain: 'Parent delegation means the bootstrap loader answers first for core classes. (The JVM also refuses to define `java.*` classes from other loaders.)',
    },
    {
      q: 'In which phase are static fields set to `0`, `false` or `null`, before any static initializer code runs?',
      options: ['Loading', 'Preparation', 'Verification', 'Initialization'],
      answer: 1,
      explain: 'Preparation allocates static storage with default values. Initialization later runs `<clinit>`, which assigns the real values.',
    },
    {
      q: 'Why is the holder idiom (`private static class Holder { static final Svc INSTANCE = new Svc(); }`) thread-safe without `synchronized`?',
      options: [
        'The JVM runs class initialization under a per-class lock, and other threads wait until it finishes',
        '`static final` fields are stored in thread-local memory',
        'javac inserts a `synchronized` block around every static field read',
        'Nested classes are always initialized eagerly when the JVM starts',
      ],
      answer: 0,
      explain: 'The JVM guarantees `<clinit>` runs once and that other threads see its results. `Holder` isn’t initialized until the first read of `INSTANCE`, so it’s also lazy.',
    },
    {
      q: 'Production logs show `NoClassDefFoundError: Could not initialize class PdfRenderer` on many requests. What should you look for first?',
      options: [
        'A missing jar on the runtime classpath',
        'A `ClassNotFoundException` thrown by `Class.forName`',
        'A full Metaspace in the GC logs',
        'An earlier `ExceptionInInitializerError` for `PdfRenderer`, which holds the real cause',
      ],
      answer: 3,
      explain: '“Could not initialize class” means the class was found but its static initializer failed earlier. Only the first failure carries the original exception.',
    },
    {
      q: 'A class “works locally, breaks in prod” and you suspect two jars contain it. Which option shows which jar each class was loaded from?',
      options: ['`-XX:+PrintCompilation`', '`jstack <pid>`', '`-Xlog:class+load=info`', '`javap -c`'],
      answer: 2,
      explain: 'The class-load log prints every class with its source jar or directory. `PrintCompilation` is about the JIT, `jstack` shows threads and `javap` reads a single file.',
    },
    {
      q: 'You need a lazily created, thread-safe singleton that takes no lock on each `get()`. Which fits best?',
      options: [
        'A `static synchronized get()` that creates the instance if it’s `null`',
        'A static nested `Holder` class with a `static final` instance',
        'Double-checked locking on a non-`volatile` field',
        'Creating the instance in the outer class’s static block, which also loads its config',
      ],
      answer: 1,
      explain: 'The holder is initialized on first use under the JVM’s init lock, and later reads are plain field reads. The synchronized getter locks every call, and the non-volatile version is broken.',
    },
    {
      q: 'Why does the JVM load classes lazily rather than all at startup?',
      options: [
        'Startup is faster and memory smaller because you pay only for classes you use, at the cost of errors appearing later',
        'The JVM can only hold a fixed number of classes in memory',
        'Bytecode verification is only possible after `main` starts',
        'Lazy loading is required for the garbage collector to unload classes',
      ],
      answer: 0,
      explain: 'Large apps reference thousands of classes they rarely touch. The downside is that a missing dependency fails on first use, not at boot.',
    },
    {
      q: 'Why does Tomcat’s web app class loader look in `WEB-INF/lib` **before** asking its parent for application classes?',
      options: [
        'It makes class loading faster than parent delegation',
        'Because the parent loader can’t read jar files',
        'To let a web app replace `java.lang` classes',
        'So each web app can use its own library versions without clashing with the server’s copies or other apps',
      ],
      answer: 3,
      explain: 'Child-first gives isolation per app. Tomcat still sends JDK classes and the Servlet API to the parent first, so those can’t be overridden.',
    },
    {
      q: 'After about ten hot redeploys, an app server dies with `OutOfMemoryError: Metaspace`. Which cause fits best?',
      options: [
        'The heap is too small for the new version',
        'The JIT code cache filled up with compiled methods',
        'Something outside the app, such as a thread it started or a driver it registered, still references an old web app class loader',
        'Static fields are stored in Metaspace and never cleared',
      ],
      answer: 2,
      explain: 'A loader can be unloaded only when nothing reaches it or its classes. One leaked reference pins every class from that deployment.',
    },
  ],
  'java-bytecode': [
    {
      q: 'What does this print?',
      code: `int i = 5;
i = i++;
System.out.println(i);`,
      options: ['`6`', '`5`', '`4`', 'It doesn’t compile'],
      answer: 1,
      explain: 'Bytecode: `iload` pushes 5, `iinc` makes the slot 6, then `istore` writes the pushed 5 back over it.',
    },
    {
      q: 'What does this print?',
      code: `int x = 10;
x += 2.7;
System.out.println(x);`,
      options: ['`12`', '`12.7`', '`13`', 'It doesn’t compile'],
      answer: 0,
      explain: 'Compound assignment includes a cast: `i2d`, `dadd`, then `d2i`, which truncates. `x = x + 2.7` would be a compile error.',
    },
    {
      q: 'This prints `1410065408`, not `10000000000`. Why?',
      code: `int qty = 100_000;
int cents = 100_000;
long total = qty * cents;
System.out.println(total);`,
      options: [
        '`println` truncates `long` values to `int` range',
        'Underscores in numeric literals change their value',
        'The JIT reorders the multiply and the assignment',
        'The multiply is an `imul` in 32 bits, and only its overflowed result is widened with `i2l`',
      ],
      answer: 3,
      explain: 'Java picks the operation from the operand types, not the target. Write `(long) qty * cents` to get `lmul`.',
    },
    {
      q: 'What does `fee()` return?',
      code: `static int fee() {
    int x = 1;
    try {
        return x;
    } finally {
        x = 2;
    }
}`,
      options: ['`2`', 'It doesn’t compile: `finally` can’t assign a returned variable', '`1`', '`0`'],
      answer: 2,
      explain: 'javac copies `x` into a hidden slot before running the `finally` code, then returns that copy. Changing `x` afterwards doesn’t affect it.',
    },
    {
      q: 'This line throws `NullPointerException`. Why?',
      code: `Map<String, Integer> counts = new HashMap<>();
int c = counts.get("orders");`,
      options: [
        '`HashMap.get` throws on a missing key',
        'The compiler inserts `Integer.intValue()` on the `null` that `get` returns',
        '`HashMap` doesn’t allow `String` keys without a comparator',
        'Primitive locals can’t be assigned from method calls',
      ],
      answer: 1,
      explain: 'Unboxing compiles to `invokevirtual Integer.intValue`. Use `getOrDefault("orders", 0)`.',
    },
    {
      q: 'Calling `status(null)` throws `NullPointerException`. Why?',
      code: `static int status(String s) {
    switch (s) {
        case "PAID": return 1;
        default: return 0;
    }
}`,
      options: [
        'The compiled switch calls `s.hashCode()` before any case or `default` is chosen',
        '`default` doesn’t match `null`, so the method falls off the end',
        '`switch` on `String` needs a `case null` to compile',
        'The string `"PAID"` is interned, and `null` can’t be compared with interned strings',
      ],
      answer: 0,
      explain: 'A string switch is a `lookupswitch` on `hashCode()` plus `equals`. Java 21 lets you add `case null` to handle it.',
    },
    {
      q: 'Which method compiles to this bytecode?',
      code: `  static int ???(int);
    Code:
       0: iload_0
       1: iconst_2
       2: imul
       3: ireturn`,
      options: [
        '`static int twice(int x) { return x + x; }`',
        '`int twice(int x) { return x * 2; }`',
        '`static long twice(int x) { return x * 2L; }`',
        '`static int twice(int x) { return x * 2; }`',
      ],
      answer: 3,
      explain: '`x + x` would be `iload_0, iload_0, iadd`. An instance method would load slot 1, since slot 0 is `this`. A `long` result would use `lmul` and `lreturn`.',
    },
    {
      q: 'In `int add(int a, int b) { return a + b; }`, the bytecode starts with `iload_1`, not `iload_0`. Why?',
      options: [
        'Slot 0 is reserved for the return value',
        'Slots are numbered from 1',
        'Slot 0 holds `this` in an instance method',
        'Slot 0 holds the method’s argument count',
      ],
      answer: 2,
      explain: 'Instance methods get `this` in slot 0, then parameters in order. Static methods start parameters at slot 0.',
    },
    {
      q: 'Which instruction does javac use for `list.size()` where `list` is declared as `List<String>`?',
      options: ['`invokevirtual`', '`invokeinterface`', '`invokestatic`', '`invokedynamic`'],
      answer: 1,
      explain: 'The call goes through an interface type. If the variable were declared `ArrayList<String>`, javac would emit `invokevirtual`.',
    },
    {
      q: 'Compiled with javac 21, which instruction calls a `private` instance method from another method of the same class?',
      options: ['`invokevirtual`', '`invokespecial`', '`invokestatic`', '`invokeinterface`'],
      answer: 0,
      explain: 'Since JDK 11 (nestmates), javac emits `invokevirtual` for private methods. Older javac used `invokespecial`; the JVM still binds it to the exact method.',
    },
    {
      q: 'On JDK 9+, what does `"Order " + id + " x" + n` compile to?',
      options: [
        'A `StringBuilder` with three `append` calls and `toString()`',
        'Nested `String.concat` calls',
        'A call to `String.format`',
        'An `invokedynamic` call bootstrapped by `StringConcatFactory` (`makeConcatWithConstants`)',
      ],
      answer: 3,
      explain: 'The JDK picks the concatenation strategy at runtime, so it can improve without recompiling. `javac --release 8` still emits the `StringBuilder` chain.',
    },
    {
      q: 'A class has three anonymous `Runnable` classes and three lambdas. After `javac`, how many `.class` files exist for it?',
      options: ['1', '7', '4', '6'],
      answer: 2,
      explain: 'The anonymous classes become `X$1`, `X$2` and `X$3`. Lambda bodies are private synthetic methods inside `X.class`; their classes are spun up at runtime by `LambdaMetafactory`.',
    },
    {
      q: 'A string `switch` compiles to a `lookupswitch` on `hashCode()`. Why does the bytecode still call `equals` after it?',
      options: [
        '`hashCode()` can change between calls on the same string',
        'Different strings can share a hash code, such as `"Aa"` and `"BB"`',
        'The JVM requires an `equals` call before any `return`',
        'It checks the string isn’t `null`',
      ],
      answer: 1,
      explain: 'The hash narrows it to a candidate case; `equals` confirms it. Equal hashes don’t mean equal strings.',
    },
    {
      q: 'Why is JVM bytecode stack-based instead of register-based?',
      options: [
        'Stack code is compact and assumes no particular CPU registers, so it’s portable and easy to verify; the JIT assigns real registers later',
        'Stack machines execute faster than register machines on modern CPUs',
        'Java doesn’t allow more than one local variable per method',
        'The garbage collector can only scan stacks, not registers',
      ],
      answer: 0,
      explain: 'Portability and fast verification were the design goals. Speed comes from the JIT, which compiles stack code into register-based machine code.',
    },
    {
      q: 'You want to read the bytecode of a private helper and of the synthetic method that holds a lambda body. Which command?',
      options: ['`javap -c Order`', '`javap -s Order`', '`jcmd <pid> Compiler.codecache`', '`javap -c -p Order`'],
      answer: 3,
      explain: 'Without `-p`, `javap` shows only package, protected and public members. `-s` prints type signatures, and `jcmd` reports on compiled native code.',
    },
  ],
  'java-jit': [
    {
      q: 'On JDK 21 with default settings, this worker often never prints. What’s the bug?',
      code: `static boolean stop = false;

// worker thread
while (!stop) { count++; }
System.out.println("stopped");

// main thread, 500 ms later
stop = true;`,
      options: [
        '`count++` overflows and throws, killing the worker',
        'Static fields aren’t visible to threads other than `main`',
        '`stop` isn’t `volatile`, so the JIT may read it once and hoist it out of the loop',
        'The loop runs too fast for the OS scheduler to switch threads',
      ],
      answer: 2,
      explain: 'Without a happens-before edge, compiled code may keep the value in a register forever. With `-Xint` it usually stops, which is why it “works in debug”. Make the field `volatile`.',
    },
    {
      q: 'This reports `0 ms` for 500 million calls on JDK 21. What’s wrong with the benchmark?',
      code: `static int hash(int i) { return (i * 31) ^ (i >>> 7); }

long t = System.nanoTime();
for (int i = 0; i < 500_000_000; i++) hash(i);
System.out.println((System.nanoTime() - t) / 1_000_000 + " ms");`,
      options: [
        '`System.nanoTime()` has only millisecond resolution',
        'The result of `hash(i)` is unused, so C2 inlines it and deletes the loop',
        'The loop counter overflows and the loop never runs',
        '`hash` is static, so it runs at class-load time',
      ],
      answer: 1,
      explain: 'Dead code elimination removed the work. With `-Xint` the same loop takes seconds. Sum the results and print them, or use JMH’s `Blackhole`.',
    },
    {
      q: 'What’s misleading about this measurement?',
      code: `public static void main(String[] args) {
    long t = System.nanoTime();
    for (int i = 0; i < 1_000; i++) checksum += priceOrder(sampleOrder);
    System.out.println("avg ns: " + (System.nanoTime() - t) / 1_000);
}`,
      options: [
        'It mostly measures the interpreter and JIT compilation, not steady-state speed',
        '`System.nanoTime()` is not allowed in `main`',
        'Dividing by 1,000 loses precision',
        'It measures garbage collection only',
      ],
      answer: 0,
      explain: 'A thousand calls barely reaches C1. Run warm-up iterations you don’t count, or better, use JMH.',
    },
    {
      q: 'With tiered compilation on (the JDK 21 default), what path does a hot method usually take?',
      options: [
        'Compiled by C2 at class load, never interpreted',
        'C2 first, then C1 once the profile is ready',
        'Interpreter → C2, with C1 only used in client JVMs',
        'Interpreter (tier 0) → C1 with profiling (tier 3) → C2 (tier 4)',
      ],
      answer: 3,
      explain: 'Tier 3 compiles quickly and keeps gathering type and branch profiles; tier 4 uses them. Defaults are about 200 calls for tier 3 and 5,000 for tier 4.',
    },
    {
      q: 'A program calls `checkout(flat)` 100,000 times, then switches to `checkout(pct)`, a second `Pricing` implementation. `-XX:+PrintCompilation` shows the lines below. What happened at `phase 2`?',
      code: `29   67       4       Deopt::checkout (10 bytes)
phase 2
30   67       4       Deopt::checkout (10 bytes)   made not entrant
30   71       4       Deopt::checkout (10 bytes)`,
      options: [
        'The code cache was full, so the method was evicted',
        'The method was too big to inline, so it was moved back to C1',
        'C2 had specialised `checkout` for the only type it had seen; the new type broke that bet, so the code was deoptimised and recompiled',
        'A GC pause invalidated all compiled code',
      ],
      answer: 2,
      explain: '“Made not entrant” retires a compiled version. Compile id 71 is the new C2 version that handles both types.',
    },
    {
      q: 'On JDK 21 with default settings, `sum` allocates hundreds of MB on its first run, then about 0 MB per run once warm. Why?',
      code: `record Money(long cents, String currency) {
    Money plus(Money o) { return new Money(cents + o.cents, currency); }
}
static long sum(int n) {
    long total = 0;
    for (int i = 0; i < n; i++)
        total += new Money(i, "EUR").plus(new Money(1, "EUR")).cents();
    return total;
}`,
      options: [
        'Records are allocated on the stack by javac',
        'After inlining, escape analysis sees no `Money` leaves `sum`, so C2 replaces them with plain locals',
        'The JVM caches `Money` instances like `Integer.valueOf`',
        'The GC frees them so fast that the allocation counter doesn’t see them',
      ],
      answer: 1,
      explain: 'This is scalar replacement. Run with `-XX:-DoEscapeAnalysis` and every run allocates about 720 MB.',
    },
    {
      q: 'Why is **inlining** called the most important JIT optimisation?',
      options: [
        'It removes call overhead and puts caller and callee in one body, so escape analysis, constant folding and dead code elimination can work across them',
        'It removes the need for garbage collection',
        'It turns virtual methods into static methods in the bytecode',
        'It lets the JVM skip bytecode verification',
      ],
      answer: 0,
      explain: 'Most other optimisations only see one compiled body at a time. Inlining makes that body big enough to optimise.',
    },
    {
      q: '`-XX:+PrintCompilation` shows `Hot::main @ 4` with a `%` sign. What does the `%` mean?',
      options: [
        'The method was compiled by C1 only',
        'The method failed to compile',
        'The percentage of CPU time spent compiling',
        'On-stack replacement: a long-running loop was compiled and swapped in while the method was still executing',
      ],
      answer: 3,
      explain: '`main` runs only once, so waiting for call counts would never compile it. OSR compiles the loop, entering at bytecode index 4.',
    },
    {
      q: 'After warm-up, which call site is usually cheapest?',
      options: [
        'An interface call that has seen five different implementations',
        'A reflective `Method.invoke` call',
        'An interface call that has only ever seen one implementation',
        'An interface call through a `MethodHandle` stored in a non-final field',
      ],
      answer: 2,
      explain: 'A monomorphic site is inlined behind a cheap type check. A megamorphic one (three or more types) falls back to a real virtual dispatch with no inlining.',
    },
    {
      q: 'You want to know whether `StringBuilder` beats `String.join` for your hot path. Which approach gives trustworthy numbers?',
      options: [
        'A `main` method that times one call with `System.currentTimeMillis()`',
        'JMH, with warm-up iterations, several forks, and results returned or sent to a `Blackhole`',
        'Running the code with `-Xint` so the JIT doesn’t distort the timing',
        'Timing a single request in production logs',
      ],
      answer: 1,
      explain: 'JMH controls warm-up, isolates runs in fresh JVMs and defeats dead code elimination. `-Xint` measures code that never runs that way in production.',
    },
    {
      q: 'A service in a container spends a noticeable part of every startup loading and parsing the same 8,000 classes. Which option targets that directly?',
      options: [
        'A class data sharing (CDS / AppCDS) archive built from a training run',
        '`-Xint` to skip JIT compilation',
        'A larger `-Xmx`',
        'Switching to ZGC',
      ],
      answer: 0,
      explain: 'CDS maps already parsed and verified class data from an archive. JDK 24+ AOT caches extend this further. `-Xint` would make the service much slower.',
    },
    {
      q: 'After each deploy, p99 latency is high for several minutes on pods limited to 1 CPU. Which explanation fits best?',
      options: [
        'The GC is promoting objects to the old generation',
        'The JVM ignores container CPU limits',
        'Class loading happens again on every request',
        'The JIT compiler threads compete with request threads for the single CPU while the hot code is still interpreted',
      ],
      answer: 3,
      explain: 'Warm-up needs CPU. Replay traffic before the pod reports ready, or give pods more CPU at startup.',
    },
    {
      q: 'Why does HotSpot interpret first instead of compiling everything ahead of time?',
      options: [
        'Bytecode can’t be compiled before it’s verified at runtime',
        'Interpreted code uses less memory for the heap',
        'Startup is faster, and the profile lets the JIT speculate on real types and branches, then deoptimise if it’s wrong',
        'Ahead-of-time compilation isn’t possible for Java',
      ],
      answer: 2,
      explain: 'Profile-guided speculation is the JIT’s edge. GraalVM native image shows the trade: instant startup, but no runtime profile.',
    },
    {
      q: 'What does `-XX:TieredStopAtLevel=1` trade?',
      options: [
        'Higher peak throughput for slower startup, because only C2 is used',
        'Lower peak throughput for less compile CPU and faster warm-up, because only C1 is used',
        'Less heap for less GC time',
        'It turns the JIT off completely, like `-Xint`',
      ],
      answer: 1,
      explain: 'Level 1 is C1 without profiling. It suits short-lived processes such as CLI tools that exit before C2 would pay off.',
    },
    {
      q: 'Why is marking a method `final` usually no faster than leaving it non-final on HotSpot?',
      options: [
        'If only one implementation is loaded, class hierarchy analysis lets C2 inline it anyway, and deoptimise if a subclass appears',
        '`final` methods are always interpreted',
        'javac removes the `final` modifier',
        '`final` only affects fields, never methods',
      ],
      answer: 0,
      explain: 'The JIT bets on what’s loaded rather than what’s declared. Use `final` for design reasons, not speed.',
    },
  ],
  'java-leaks': [
    {
      q: 'What does this print?',
      code: `final class Key {
    String id;
    Key(String id) { this.id = id; }
    public boolean equals(Object o) { return o instanceof Key k && k.id.equals(id); }
    public int hashCode() { return id.hashCode(); }
}
Map<Key, String> cache = new HashMap<>();
Key k = new Key("order-1");
cache.put(k, "data");
k.id = "order-2";
cache.remove(k);
cache.remove(new Key("order-1"));
System.out.println(cache.size());`,
      options: ['`0`', '`2`', 'It throws `ConcurrentModificationException`', '`1`'],
      answer: 3,
      explain: 'The entry sits in the bucket for `"order-1"`, but its key now equals only `"order-2"`. Neither lookup matches, so the entry can never be removed.',
    },
    {
      q: 'What does this print?',
      code: `static final ThreadLocal<String> USER = new ThreadLocal<>();

ExecutorService pool = Executors.newFixedThreadPool(1);
pool.submit(() -> USER.set("alice")).get();
String seen = pool.submit(() -> USER.get()).get();
System.out.println(seen);`,
      options: ['`null`', 'It throws `IllegalStateException`', '`alice`', 'An empty line'],
      answer: 2,
      explain: 'Both tasks run on the same pool thread, which never dies, so the value survives. That’s a leak and a data bug: clear it with `remove()` in a `finally`.',
    },
    {
      q: 'Entries in this `WeakHashMap` never go away, even after the orders are unused and GC runs. Why?',
      code: `record Meta(Object owner, String note) {}
Map<Object, Meta> meta = new WeakHashMap<>();

void track(Order order) {
    meta.put(order, new Meta(order, "audit"));
}`,
      options: [
        '`WeakHashMap` only drops entries when `remove` is called',
        'The value references the key strongly, and the map holds values strongly, so the key stays reachable',
        'Records can’t be weakly referenced',
        'The GC never collects objects used as map keys',
      ],
      answer: 1,
      explain: 'Only the key is held weakly. A value that points back at its key keeps the whole entry alive.',
    },
    {
      q: 'On JDK 21 run with `-Xmx8g`, what message does the `OutOfMemoryError` carry?',
      code: `try {
    int[] ids = new int[Integer.MAX_VALUE];
} catch (OutOfMemoryError e) {
    System.out.println(e.getMessage());
}`,
      options: [
        '`Requested array size exceeds VM limit`',
        '`Java heap space`',
        '`GC overhead limit exceeded`',
        '`Metaspace`',
      ],
      answer: 0,
      explain: 'HotSpot caps array length slightly below `Integer.MAX_VALUE`, whatever the heap size. A smaller array that doesn’t fit would give `Java heap space`.',
    },
    {
      q: 'After 500 jobs, `BUS` holds 500 listeners and none of the jobs can be collected. What’s the bug?',
      code: `static final EventBus BUS = new EventBus();

final class ReportJob {
    private final byte[] buffer = new byte[1024];
    ReportJob() { BUS.subscribe(this::onEvent); }
    void onEvent(String e) { buffer[0]++; }
    void run() { /* ... */ }
}`,
      options: [
        '`buffer` should be `static` so it’s shared',
        'Method references are stored in Metaspace and never freed',
        'The constructor must call `super()` before subscribing',
        'The bound method reference captures `this`; the static bus keeps every job reachable because nothing unsubscribes',
      ],
      answer: 3,
      explain: 'Store the listener in a field and unsubscribe it in `close()`. A fresh `this::onEvent` in `unsubscribe` wouldn’t match, since each evaluation creates a new object.',
    },
    {
      q: 'This price cache grows by one entry on every call, even for the same SKU. Why?',
      code: `final class PriceKey {
    final String sku, currency;
    PriceKey(String sku, String currency) { this.sku = sku; this.currency = currency; }
}
static final Map<PriceKey, Long> PRICES = new ConcurrentHashMap<>();

static long price(String sku, String currency) {
    return PRICES.computeIfAbsent(new PriceKey(sku, currency), k -> load(k));
}`,
      options: [
        '`computeIfAbsent` always inserts a new entry',
        '`ConcurrentHashMap` doesn’t support custom key types',
        '`PriceKey` has no `equals`/`hashCode`, so every new key is distinct by identity',
        '`final` fields can’t be used in hashing',
      ],
      answer: 2,
      explain: 'Identity equality means no lookup ever hits. Make it `record PriceKey(String sku, String currency)` and bound the cache.',
    },
    {
      q: 'With a tracing GC, what is a Java memory leak?',
      options: [
        'Memory the GC forgot to free after an object became unreachable',
        'Objects still reachable from a GC root that the program will never use again',
        'Any object that survives into the old generation',
        'Objects created with `new` inside a loop',
      ],
      answer: 1,
      explain: 'The GC is correct: it frees everything unreachable. Leaks are references your code forgot to drop.',
    },
    {
      q: 'In Eclipse MAT, what is an object’s **retained size**?',
      options: [
        'The memory that would be freed if that object were collected: itself plus everything reachable only through it',
        'The memory of its own fields only',
        'The total size of every object it references, shared or not',
        'How long it has survived in the old generation',
      ],
      answer: 0,
      explain: 'That’s the set it dominates. Objects also reachable some other way don’t count, because they’d survive.',
    },
    {
      q: 'In the dominator tree, a `HashMap` has a shallow size of 48 bytes and a retained size of 1.9 GB. What does that tell you?',
      options: [
        'MAT miscounted, since a map object can’t be that large',
        'The map has 1.9 GB of empty buckets',
        'The map is about to be collected',
        'The map itself is tiny, but 1.9 GB of objects are reachable only through it; it’s the likely leak',
      ],
      answer: 3,
      explain: 'Sort by retained size to find leaks. Shallow size only counts the object header and fields.',
    },
    {
      q: 'Heap use on a production instance has grown for three days, and you need to see **who references** the growing objects. Which command?',
      options: [
        '`jcmd <pid> GC.class_histogram`',
        '`jstack <pid>`',
        '`jcmd <pid> GC.heap_dump /dumps/app.hprof`',
        '`jcmd <pid> VM.flags`',
      ],
      answer: 2,
      explain: 'Only a heap dump has the reference graph for paths to GC roots. The histogram gives counts per class, which is a cheaper first look.',
    },
    {
      q: 'Pods crash with OOM at night and are replaced before anyone can look. Which setup gets you the evidence?',
      options: [
        'A larger `-Xmx` so the pods stop crashing',
        '`-XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/dumps/` with `/dumps` on a persistent volume',
        '`-XX:+PrintCompilation` in the startup flags',
        'Calling `System.gc()` every hour',
      ],
      answer: 1,
      explain: 'The JVM writes the dump at the moment of failure. Without a persistent volume the file disappears with the container.',
    },
    {
      q: 'A service fails with `OutOfMemoryError: unable to create native thread`, and the heap is only 30% used. Which fix should you try first?',
      options: [
        'Find what creates threads without bound (for example a new executor per request) and fix it, checking OS and container limits too',
        'Raise `-Xmx` so more threads fit in the heap',
        'Switch the GC to ZGC',
        'Increase Metaspace with `-XX:MaxMetaspaceSize`',
      ],
      answer: 0,
      explain: 'Thread stacks live in native memory, not the heap. A bigger heap leaves even less room for them.',
    },
    {
      q: 'After several hot redeploys, an app server dies with `OutOfMemoryError: Metaspace` while the heap looks fine. Where should you look?',
      options: [
        'A static `List` growing on each request',
        'Too many `byte[]` buffers',
        'The JIT code cache size',
        'A class loader leak: something still references classes from an old deployment',
      ],
      answer: 3,
      explain: 'Metaspace holds class metadata. Old deployments’ classes are freed only when their loader becomes unreachable.',
    },
    {
      q: 'Why should a heap dump from production be handled carefully?',
      options: [
        'It permanently disables the JIT for that JVM',
        'It deletes all objects that were not reachable',
        'Taking it pauses the JVM, and the file contains everything in memory, including tokens, passwords and personal data',
        'It can only be opened on the same machine',
      ],
      answer: 2,
      explain: 'Treat the `.hprof` like a database backup, and take it from an instance out of the load balancer if you can.',
    },
    {
      q: 'What does the `live` option in `jmap -dump:live,format=b,file=app.hprof <pid>` change?',
      options: [
        'It streams the dump over the network',
        'It runs a full GC first, so the dump holds only reachable objects',
        'It dumps only objects created in the last minute',
        'It keeps the JVM running without any pause',
      ],
      answer: 1,
      explain: 'Leaks are about reachable objects, so `live` gives a smaller, cleaner dump. `jcmd GC.heap_dump` does the same by default; `-all` keeps unreachable objects.',
    },
  ],
}
