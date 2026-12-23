## The idea

A Java `String` never changes after it's created. `toUpperCase`, `replace`, `trim`, `concat` and `+` all return a **new** String and leave the original alone. That one rule lets the JVM share strings freely: many variables, threads and map entries can point at the same object with no risk that one of them edits it.

Sharing is taken further by the **string pool**: a JVM-wide table of canonical String instances. Every string literal in your code is looked up in the pool, so `"PAID"` in ten different classes is one object. The Equality level covers why that makes `==` look like it works on literals. This level covers what the pool really is, when strings end up in it, and what immutability buys you.

## How it works inside

A String is a small object with three important fields (JDK 9+):

```text
String
 ├─ byte[] value   the characters (see the Unicode level for the encoding)
 ├─ byte   coder   LATIN1 or UTF16
 └─ int    hash    0 until hashCode() is first called, then cached
```

`value` is private and never handed out, and the class is `final`, so nothing can modify it or subclass around it. Because the contents are fixed, `hashCode()` can be computed once and cached; a `HashMap` lookup with a String key you've used before skips the hashing work.

**The pool.** Since JDK 7 the pool lives on the ordinary heap, as a native hash table called the `StringTable` holding references to String objects. Pooled strings with no other references can be garbage collected. You can tune the bucket count with `-XX:StringTableSize` and inspect it with `jcmd <pid> VM.stringtable`.

Strings get into the pool three ways:

1. **Literals.** The first time a class executes `ldc "PAID"`, the JVM resolves it to the pooled instance, creating it if needed.
2. **Constant expressions.** `javac` folds `"pay" + "ment"`, and `prefix + "ment"` when `prefix` is a `final` local or `static final` field initialised with a constant, into one literal at compile time.
3. **`intern()`.** Returns the pooled instance equal to this string, adding this one if none exists.

Anything computed at runtime, such as `prefix + "ment"` with a non-final `prefix`, `substring`, `new String(...)`, or text read from a request, is a fresh heap object, not pooled.

`new String("refund")` therefore involves up to two Strings: the pooled literal and the new copy (which shares the literal's `byte[]`). It's almost never what you want.

**G1 string deduplication** (`-XX:+UseStringDeduplication`) is a different mechanism. It finds equal strings that survive a few GCs and points them at one shared `byte[]`. The String objects stay separate, so identity doesn't change; only memory drops.

## Code you will write

```java
import java.util.*;

record Customer(String id, String email) {
    Customer {
        // Normalise once at the boundary; the result can't be changed later.
        email = email.strip().toLowerCase(Locale.ROOT);
    }
}

class CustomerCache {
    private final Map<String, Customer> byEmail = new HashMap<>();   // String keys: immutable, hash cached
    private final Object lock = new Object();                         // never lock on a String literal

    void put(Customer c) {
        synchronized (lock) {
            byEmail.put(c.email(), c);
        }
    }

    Optional<Customer> find(String rawEmail) {
        String key = rawEmail.strip().toLowerCase(Locale.ROOT);   // assign the result: strings don't change in place
        synchronized (lock) {
            return Optional.ofNullable(byEmail.get(key));
        }
    }

    static boolean isActive(String status) {
        return "ACTIVE".equals(status);   // null-safe, compares contents
    }
}
```

## Coming from Rails

- Ruby strings are **mutable** by default: `s << "x"` and `s.upcase!` change the object in place. Java has no in-place String methods; the mutable type is `StringBuilder`.
- `# frozen_string_literal: true` makes Ruby literals frozen and deduplicated, which is close to Java's default behaviour for literals.
- Ruby symbols (`:paid`) are the nearest thing to interned strings: one object per name, compared by identity. In Java, prefer an `enum` over interned strings for a fixed set of values.
- `String#-@` (`-"text"`) returns a deduplicated frozen copy, Ruby's version of `intern()`.

## Gotchas

- **Ignoring the result.** `name.trim();` does nothing. Write `name = name.trim();`.
- **Locking on a literal.** `synchronized ("lock")` shares one monitor with any code in the JVM using the same text. Lock on a private `Object`.
- **`intern()` as a cache.** Interning millions of unique strings bloats the `StringTable` and slows GC. For deduplicating a known set, use your own `HashMap<String, String>` or an `enum`.
- **`equals` on a possibly-null value.** `status.equals("X")` throws on null. Write `"X".equals(status)` or `Objects.equals`.
- **Secrets in Strings.** You can't wipe a String, so it can show up in heap dumps. Hold passwords in a `char[]` and clear it.

## Interview questions

- **Why is String immutable in Java?** It lets strings be shared and pooled safely, makes them thread-safe without locks, allows the hash code to be cached for map keys, and stops anyone from changing a value after it's been validated.
- **Where is the string pool, and can it be garbage collected?** On the heap since JDK 7, as a native table of references. Entries with no other references are collected.
- **What does `intern()` do?** It returns the canonical pooled String with the same contents, adding the receiver to the pool if none exists.
- **How many objects does `new String("a")` create?** One new String every time, plus the pooled literal the first time that literal is resolved.

## Try it

Save this as `Pool.java` and run `java Pool.java`. (Use a file, not `jshell`: jshell ignores `final` on top-level variables, so the constant folding wouldn't happen.)

```java
public class Pool {
    public static void main(String[] args) {
        String prefix = "pay";
        System.out.println((prefix + "ment") == "payment");   // false: built at runtime
        final String fixed = "pay";
        System.out.println((fixed + "ment") == "payment");    // true: folded at compile time
        System.out.println(new String("ab").intern() == "ab"); // true
        String s = "abc";
        s.toUpperCase();
        System.out.println(s);                                 // still abc
    }
}
```

Then run `javap -c Pool` after `javac Pool.java`: the second println has no concatenation and no comparison at all, only `iconst_1`. `javac` folded `fixed + "ment"` into the literal and then folded the whole `==` into `true`. Finally, run a long-lived app (or `jshell` itself) and, from another terminal, `jcmd <pid> VM.stringtable`. Look at the number of entries and the average bucket size: that's the pool you've been reasoning about.
