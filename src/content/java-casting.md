## The idea

Java's numeric operators look like the ones you know, but they follow fixed-width machine rules. An `int` is exactly 32 bits, and when a result doesn't fit, the extra bits fall off with no error. Integer division throws away the remainder. A cast to a smaller type keeps the low bits and drops the rest. None of these throw, and that is deliberate: it keeps arithmetic as fast as the CPU instruction underneath. Your job is to know where the silent cases are and to opt into checks where a wrong number would be a bug.

## How it works inside

**Overflow.** `int` and `long` use two's complement. `Integer.MAX_VALUE + 1` is the bit pattern `0x80000000`, which is `Integer.MIN_VALUE`. The JVM's `iadd` instruction never checks. `Math.addExact`, `multiplyExact`, `subtractExact` and `toIntExact` do check, and the JIT compiles them to the add plus a jump on the CPU overflow flag, so they cost almost nothing.

**Promotion.** Before any arithmetic, `byte`, `short` and `char` are promoted to `int`. If either operand is `long`, the operation happens in `long`; if either is `double`, in `double`. The type is decided per operation, left to right, which is why this overflows:

```text
24 * 60 * 60 * 1000 * 1000      int * int * ... = 500654080 (wrapped), then widened
24L * 60 * 60 * 1000 * 1000     long from the first operand on = 86400000000
```

**Widening and narrowing.** Widening (`int → long`, `int → double`) happens automatically because the magnitude always fits. `long → float` and `int → float` are also "widening" but can lose precision, since a `float` has only 24 bits of mantissa. Narrowing (`long → int`, `double → int`) needs an explicit cast. An integer narrowing cast keeps the low bits; a floating-to-integer cast truncates toward zero and clamps to the target range.

**Compound assignment.** The JLS defines `b += x` as `b = (byte) (b + x)`. The cast is hidden, so `b += 300` compiles and quietly wraps, while `b = b + 1` is a compile error.

**Division.** `/` on integers truncates toward zero (`-7 / 2 == -3`), and `%` takes the sign of the left operand (`-7 % 2 == -1`). Integer `/ 0` throws `ArithmeticException`; floating `/ 0` gives `Infinity` or `NaN` per IEEE 754.

**Floating point.** `double` stores binary fractions, so 0.1 has no exact representation and `0.1 + 0.2` prints `0.30000000000000004`. `BigDecimal` stores an unscaled `BigInteger` plus a base-10 scale, so `"0.10"` is exactly 10 × 10^-2.

## Code you will write

```java
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;

record LineItem(String sku, int quantity, BigDecimal unitPrice) {}

class Pricing {
    static final BigDecimal TAX_RATE = new BigDecimal("0.0725");   // from a String, never a double
    static final long MICROS_PER_DAY = 24L * 60 * 60 * 1000 * 1000;

    static BigDecimal totalWithTax(LineItem item) {
        BigDecimal net = item.unitPrice().multiply(BigDecimal.valueOf(item.quantity()));
        BigDecimal tax = net.multiply(TAX_RATE).setScale(2, RoundingMode.HALF_EVEN);
        return net.add(tax).setScale(2, RoundingMode.HALF_EVEN);
    }

    static int totalUnits(int[] quantities) {
        int sum = 0;
        for (int q : quantities) sum = Math.addExact(sum, q);   // throws instead of wrapping
        return sum;
    }

    static int shardFor(String key, int shards) {
        return Math.floorMod(key.hashCode(), shards);   // always 0..shards-1
    }

    // Never (a, b) -> a.quantity() - b.quantity(): the subtraction can overflow.
    static final Comparator<LineItem> BY_QTY = Comparator.comparingInt(LineItem::quantity);
}
```

`BigDecimal.divide` without a scale throws for results like 10 / 3 (`Non-terminating decimal expansion`), so always pass a scale and `RoundingMode`.

## Coming from Rails

- Ruby integers never overflow: `2**64` becomes a bignum automatically. Java's `long` wraps, and `BigInteger` is the explicit choice for arbitrary size.
- Ruby's `-7 / 2` is `-4` (floor) and `-7 % 2` is `1`. Java gives `-3` and `-1`. Porting modulo logic needs `Math.floorDiv` / `Math.floorMod`.
- `BigDecimal` exists in both. Rails' `decimal` columns map to Ruby `BigDecimal`, and JPA maps `NUMERIC` to `java.math.BigDecimal`. Java just lacks the operator overloading, so you write `a.add(b)`.
- Ruby's `Float` has the same IEEE 754 surprises as Java's `double`; the difference is that Java also has `float`, which is even less precise.

## Gotchas

- **Constant expressions overflow in `int`.** Put an `L` on the first operand of any big product.
- **`Math.abs(Integer.MIN_VALUE)` is negative**, so `Math.abs(hash) % n` can be -8. Use `Math.floorMod`.
- **Subtraction comparators overflow.** Use `Integer.compare` or `Comparator.comparingInt`.
- **`(lo + hi) / 2`** overflows on large arrays. Write `lo + (hi - lo) / 2`.
- **`new BigDecimal(0.1)`** captures the binary error. Use `new BigDecimal("0.1")` or `BigDecimal.valueOf(0.1)`.
- **`BigDecimal.equals` compares scale**, so 2.0 and 2.00 are not equal and are different `HashMap` keys. Use `compareTo`.

## Interview questions

- **What happens when an `int` overflows?** It wraps around silently using two's complement. Use `Math.addExact` and friends, or `long` / `BigInteger`, when overflow must be detected.
- **Why shouldn't you use `double` for money?** Most decimal fractions can't be represented exactly in binary, so sums drift and rounding is implicit. Use `BigDecimal` with explicit rounding, or `long` minor units.
- **Why does `byte b = 1; b += 1;` compile but `b = b + 1` doesn't?** `b + 1` is promoted to `int`. Compound assignment includes an implicit narrowing cast; plain assignment requires an explicit one.
- **What is `-7 % 3` in Java?** `-1`, because the remainder takes the sign of the dividend. `Math.floorMod(-7, 3)` gives `2`.

## Try it

In `jshell`:

```java
Integer.MAX_VALUE + 1
Math.addExact(Integer.MAX_VALUE, 1)
24 * 60 * 60 * 1000 * 1000
24L * 60 * 60 * 1000 * 1000
byte b = 10; b += 300; b
new BigDecimal(0.1)
new BigDecimal("2.0").equals(new BigDecimal("2.00"))
Math.floorMod(-7, 3)
```

You should see `-2147483648`, an `ArithmeticException`, `500654080` vs `86400000000`, `54` (310 minus 256), the long binary expansion of 0.1, `false`, and `2`.
