## The idea

Java's original `switch` came from C: you jump to a matching `case:` label and keep running until a `break`. Forget the `break` and execution **falls through** into the next case. Modern Java (14+) added the arrow form `case X ->`, which runs exactly one branch, and **switch expressions**, which return a value and must cover every input. Java 21 adds patterns in `switch` and `instanceof`, so you can test a type, cast it and bind it in one step.

Alongside switch, Java has **labeled** `break` and `continue` for leaving nested loops, a tool Ruby solves with `catch/throw` or by returning from a method.

## How it works inside

**Switch on int or enum** compiles to a jump table (`tableswitch`) when the cases are dense, or a sorted lookup (`lookupswitch`) when they're sparse. An enum switch uses each constant's `ordinal()` through a small mapping array, so reordering enum constants doesn't break compiled callers.

**Switch on String** compiles into two switches:

```text
switch (s.hashCode())          lookupswitch on the hash (NPE here if s is null)
  case 0x...: if (s.equals("PAID")) idx = 0
  case 0x...: if (s.equals("NEW"))  idx = 1
switch (idx)                   tableswitch on the matched position
```

The `equals` check is what makes hash collisions safe. It's also why a `null` String throws `NullPointerException` unless you write `case null` (Java 21).

**Exhaustiveness.** A switch expression must produce a value, so the compiler checks coverage. For an enum or a sealed interface, listing every constant or subtype counts as exhaustive, and you can leave out `default`. The compiler still adds a hidden default branch for safety: if a new constant appears at runtime because only the enum was recompiled, that branch throws `MatchException` (Java 21; earlier versions threw `IncompatibleClassChangeError`).

**Pattern scope.** A pattern variable exists only where the match is definitely true. In `o instanceof String s && s.isEmpty()` the right side sees `s`; with `||` it doesn't. With a negated guard clause, `if (!(o instanceof String s)) return;`, `s` is in scope for the rest of the method. In a pattern `switch`, cases are tried top to bottom, and the compiler rejects a case that an earlier one **dominates**, like `case Integer i` before `case Integer i when i > 10`.

## Code you will write

```java
import java.math.BigDecimal;

enum PaymentMethod { CARD, BANK_TRANSFER, WALLET }

record Refund(String orderId, BigDecimal amount) {}

class Fees {
    // No default: adding a PaymentMethod constant breaks the build here, on purpose.
    static BigDecimal rate(PaymentMethod m) {
        return switch (m) {
            case CARD -> new BigDecimal("0.029");
            case BANK_TRANSFER -> BigDecimal.ZERO;
            case WALLET -> {
                BigDecimal base = new BigDecimal("0.015");
                yield base.add(new BigDecimal("0.005"));   // yield returns from a block
            }
        };
    }

    static String describe(Object event) {
        return switch (event) {
            case null -> "missing";
            case Refund r when r.amount().signum() == 0 -> "empty refund " + r.orderId();
            case Refund r -> "refund " + r.orderId();
            case String s -> "note: " + s;
            default -> "unknown " + event.getClass().getSimpleName();
        };
    }

    static int firstNegativeRow(int[][] grid) {
        search:
        for (int row = 0; row < grid.length; row++) {
            for (int v : grid[row]) {
                if (v < 0) return row;
                if (v == Integer.MAX_VALUE) break search;   // leaves both loops
            }
        }
        return -1;
    }
}
```

## Coming from Rails

- Ruby's `case/when` never falls through and returns a value, so it's closest to Java's arrow switch expression. Old-style `case X:` with fall-through has no Ruby equivalent.
- `when 1, 2` maps to `case 1, 2 ->`. Ruby's `when` uses `===`, so ranges, regexes and classes all work; Java cases are constants, types (patterns) or `when` guards.
- Ruby 3's `case/in` pattern matching is the analogue of Java 21's pattern switch. The difference is the compile-time exhaustiveness check over enums and sealed types, which Ruby can only do at runtime with `NoMatchingPatternError`.
- Ruby has no labeled `break`. Java's `break outer;` replaces the "extract a method and `return`" trick, though that trick is still often cleaner.

## Gotchas

- **Missing `break` in an old-style switch** runs the next case. Use arrows, which can't fall through.
- **`break` inside a `switch` inside a loop** only leaves the switch. Use a labeled `break`, or `return` from a helper method.
- **`switch` on a null String or enum throws** `NullPointerException`. Check first, or add `case null` on Java 21.
- **`default` on an enum switch expression** hides new constants. Leave it out so the compiler catches them.
- **Case order matters for patterns.** Put guarded and specific cases before general ones, or the compiler rejects them as dominated.
- **`return` inside a switch-expression block** is a compile error. Use `yield`.

## Interview questions

- **What's the difference between a switch statement and a switch expression?** A statement runs code and can skip cases. An expression produces a value, must be exhaustive, and uses `->` or `yield`.
- **How is a switch on String implemented?** `javac` switches on `hashCode()`, confirms with `equals()`, then switches on the matched index. A null throws before any case is checked.
- **Why leave out `default` when switching over an enum?** So that adding a constant becomes a compile error at every switch that needs updating, instead of silently taking the default branch.
- **How do you exit two nested loops at once?** Label the outer loop and use `break label;`, or move the loops into a method and `return`.

## Try it

Save this as `Flow.java` and run `java Flow.java`:

```java
public class Flow {
    public static void main(String[] args) {
        int code = 2;
        switch (code) {
            case 1: System.out.print("one ");
            case 2: System.out.print("two ");
            case 3: System.out.print("three ");
        }
        System.out.println();
        String status = null;
        System.out.println(switch (status) {
            case null -> "null handled";
            case "PAID" -> "paid";
            default -> "other";
        });
    }
}
```

You should see `two three` (fall-through), then `null handled`. Remove the `case null` line and run it again to see the `NullPointerException`. Finally, compile a class whose switch expression over `int` has no `default`, and read the error: `the switch expression does not cover all possible input values`.
