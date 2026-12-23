## The idea

`javac` doesn't produce machine code. It produces **bytecode**: a compact instruction set for an imaginary stack machine, stored in `.class` files. The JVM interprets it at first and compiles the hot parts to native code later (see the JIT level).

Reading bytecode settles arguments. What does `i++` really do? Does string `+` still use `StringBuilder`? Why did a line with nothing null on it throw a `NullPointerException`? `javap -c` answers all three.

## How it works inside

Each method call gets a frame with two areas:

- **Local variable slots.** In an instance method, slot 0 is `this`, then the parameters, then locals. `long` and `double` take two slots each.
- **An operand stack.** Instructions pop their inputs from it and push their results onto it.

Instruction names carry a type prefix: `i` for int, `l` long, `d` double, `a` reference. `iload_1` pushes local slot 1 as an int; `iadd` pops two ints and pushes their sum; `ireturn` pops and returns.

```java
int add(int a, int b) { return a + b; }
```

```text
$ javap -c Add
  int add(int, int);
    Code:
       0: iload_1        stack: [a]          slot 0 is `this`, so a is slot 1
       1: iload_2        stack: [a, b]
       2: iadd           stack: [a+b]
       3: ireturn
```

(The right-hand notes are mine; `javap` prints the left part, and later listings are trimmed.) The number before each instruction is its byte offset.

Method calls come in five flavours. This is a favourite interview question:

| Instruction | Used for | Dispatch |
|---|---|---|
| `invokestatic` | static methods, `Integer.valueOf` (autoboxing) | none: target known at compile time |
| `invokespecial` | constructors (`<init>`), `super.method()` | none: exact method |
| `invokevirtual` | instance methods on a class type, and private methods since JDK 11 | through the class's vtable |
| `invokeinterface` | methods called through an interface type, like `List.size()` | searches the interface table |
| `invokedynamic` | lambdas, string `+` (JDK 9+), records' `toString`, pattern `switch` | a bootstrap method decides at first call, then the call site is linked |

`invokedynamic` is the clever one. On its first run, the JVM calls a **bootstrap method** (`LambdaMetafactory` for lambdas, `StringConcatFactory` for `+`) that builds the implementation and links it to that call site; later calls go straight there. The JDK can then improve lambdas or concatenation without anyone recompiling. A lambda's body becomes a private synthetic method such as `lambda$handler$0`, and no extra `.class` file is written for it, unlike an anonymous class (`Handlers$1.class`).

## Code you will write

You'll mostly read bytecode, so here are three methods worth compiling once (`javac Calc.java && javap -c Calc`):

```java
public class Calc {
    void inc() { int i = 0; i++; i = i++; }

    long overflow(int a, int b) { long total = a * b; return total; }

    int status(String s) {
        return switch (s) {
            case "PAID" -> 1;
            case "REFUNDED" -> 2;
            default -> 0;
        };
    }
}
```

`i++` on a local is one instruction, `iinc`, that changes the slot without touching the stack. `i = i++` loads the old value onto the stack first, increments the slot, then stores the old value back:

```text
  void inc();
       0: iconst_0
       1: istore_1          i = 0
       2: iinc   1, 1       i++        slot 1 is now 1
       5: iload_1           push 1
       6: iinc   1, 1       slot 1 is now 2
       9: istore_1          pop the 1 back into slot 1: i == 1
```

`overflow` shows a real bug in two instructions: `imul` multiplies in 32 bits, and only then `i2l` widens the already-overflowed result.

```text
  long overflow(int, int);
       0: iload_1
       1: iload_2
       2: imul
       3: i2l
```

A string `switch` compiles to a switch on `hashCode()`, then `equals` to rule out collisions, then a second switch on the matched position:

```text
       5: invokevirtual #7    // Method java/lang/String.hashCode:()I
       8: lookupswitch  { // 2
               2448076: 36    "PAID".hashCode()
              74702359: 50    "REFUNDED".hashCode()
               default: 61
          }
      36: aload_2
      37: ldc           #13   // String PAID
      39: invokevirtual #15   // Method java/lang/String.equals:(Ljava/lang/Object;)Z
```

That first `s.hashCode()` is why switching on a `null` string throws `NullPointerException` (unless you add `case null`, Java 21).

## Coming from Rails

- **YARV vs JVM.** Ruby also compiles to stack-based bytecode; `RubyVM::InstructionSequence.compile("a + b").disasm` is Ruby's `javap -c`. Java's is written to disk ahead of time and verified on load.
- **`send` vs `invokedynamic`.** Ruby decides every call at runtime by name. Java fixes most targets at compile time and uses `invokedynamic` only where it wants Ruby-style late binding, with the result cached per call site.
- **Operators are methods in Ruby.** `a + b` is `a.send(:+, b)`. In Java, `+` on ints is a single `iadd`; on strings it's an `invokedynamic`.

## Gotchas

- **Hidden calls.** `int c = counts.get(key);` compiles to `Map.get` followed by `Integer.intValue`. A missing key throws an NPE there. Use `getOrDefault(key, 0)`.
- **Overflow before widening.** `long total = qty * cents` with two `int`s overflows. Write `(long) qty * cents` so `lmul` is used.
- **Compound assignment casts silently.** `x += 2.7` on an `int` compiles to `i2d, dadd, d2i` and drops the fraction. `x = x + 2.7` doesn't compile.
- **`finally` doesn't change a returned value.** `try { return x; } finally { x = 2; }` returns the old `x`: javac saves it to a hidden slot before running the `finally` code.
- **`javap -c` hides private members.** Add `-p` to see private methods and lambda bodies, and `-v` for the constant pool.

## Interview questions

- **Why is the JVM stack-based?** Stack code is compact and doesn't assume any number of CPU registers, so it runs anywhere and is easy to verify. The JIT allocates real registers when it compiles.
- **Name the invoke instructions.** `invokestatic`, `invokespecial` (constructors, `super`), `invokevirtual`, `invokeinterface` and `invokedynamic` (lambdas, string concat). Private methods use `invokevirtual` on JDK 11+.
- **How is a lambda compiled?** The body goes into a private synthetic method, and the creation site becomes an `invokedynamic` bootstrapped by `LambdaMetafactory`, which builds a class implementing the interface at runtime.
- **What does a string switch compile to?** A `lookupswitch` on `hashCode()`, `equals` checks to rule out collisions, then a second switch on the matched case number.
- **Why is `i = i++` a no-op?** The old value is pushed before `iinc` changes the slot, then stored back over it.

## Try it

Save `Calc.java` from above, then run:

```text
javac Calc.java
javap -c Calc       # status, inc, overflow
javap -c -p Calc    # same, plus anything private or synthetic
```

Then add `String label(String id, int n) { return "Order " + id + " x" + n; }` and recompile. You'll find an `invokedynamic ... makeConcatWithConstants` instead of a chain of `StringBuilder.append` calls. Compile it again with `javac --release 8 Calc.java` (the switch expression must go first) and the `StringBuilder` chain comes back.
