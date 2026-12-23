import type { Question } from '../../types.ts'

// Quiz questions for java-lang, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'java-primitives': [
    {
      q: 'What does this print?',
      code: `Integer x = 100;
Long y = 100L;
System.out.println(x.equals(y) + " " + y.equals(100));`,
      options: ['true true', 'false false', 'true false', 'Compile error'],
      answer: 1,
      explain: '`Integer.equals` returns false for any non-`Integer` argument, and `y.equals(100)` boxes 100 as an `Integer`, not a `Long`. Same number, different types.',
    },
    {
      q: 'What happens when this runs?',
      code: `Map<String, Integer> stock = new HashMap<>();
int qty = stock.get("sku-1");
System.out.println(qty);`,
      options: ['Prints 0', 'Prints null', 'Throws NullPointerException', 'Compile error'],
      answer: 2,
      explain: '`get` returns `null` for a missing key, and assigning it to an `int` calls `intValue()` on null. Use `getOrDefault("sku-1", 0)`.',
    },
    {
      q: 'What happens when this runs?',
      code: `Integer cached = null;
boolean hit = true;
Integer result = hit ? cached : 0;
System.out.println(result);`,
      options: ['Throws NullPointerException', 'Prints null', 'Prints 0', 'Compile error'],
      answer: 0,
      explain: 'One branch is `Integer` and the other is `int`, so the ternary’s type is `int` and `cached` is unboxed, even though the result is boxed again. Write `hit ? cached : Integer.valueOf(0)`.',
    },
    {
      q: 'What does this print?',
      code: `List<Integer> ids = new ArrayList<>(List.of(10, 20, 30));
ids.remove(1);
System.out.println(ids);`,
      options: ['[20, 30]', '[10, 20, 30]', 'Throws IndexOutOfBoundsException', '[10, 30]'],
      answer: 3,
      explain: 'Overload resolution picks `remove(int index)` before trying boxing, so it removes index 1. To remove the value, call `ids.remove(Integer.valueOf(1))`.',
    },
    {
      q: 'Does this compile?',
      code: `long limitBytes = 3_000_000_000;`,
      options: [
        'Yes, the value fits in a long',
        'No: `integer number too large`, because the literal is an `int`',
        'Yes, but it wraps to a negative number',
        'No: underscores aren’t allowed in numeric literals',
      ],
      answer: 1,
      explain: 'A literal without a suffix is an `int`, and 3 billion is above `Integer.MAX_VALUE`. Write `3_000_000_000L`.',
    },
    {
      q: 'This method runs 100 million times in a batch job and is slow. What is the main cost?',
      code: `Long total = 0L;
for (long i = 0; i < n; i++) {
    total += amounts[i];
}`,
      options: [
        'Every `+=` unboxes `total`, adds, and boxes a new `Long` object',
        'The loop variable should be an `int`',
        'Reading `amounts[i]` does a bounds check',
        '`Long` arithmetic is done in software',
      ],
      answer: 0,
      explain: '`total += x` compiles to `total = Long.valueOf(total.longValue() + x)`, allocating on most iterations. Declare `long total = 0`.',
    },
    {
      q: 'Where does this class fail?',
      code: `class RetryCounter {
    private Integer attempts;
    void recordFailure() { attempts++; }
}`,
      options: [
        'It doesn’t compile: you can’t `++` an `Integer`',
        '`attempts` overflows after 127 because of the cache',
        '`recordFailure()` throws `NullPointerException` on the first call',
        'It works and starts counting from 0',
      ],
      answer: 2,
      explain: 'An object field defaults to `null`, not 0, and `++` unboxes it. Use `private int attempts;` or initialise it.',
    },
    {
      q: 'What is `seen.size()` after the loop?',
      code: `Set<Short> seen = new HashSet<>();
for (short i = 0; i < 10; i++) {
    seen.add(i);
    seen.remove(i - 1);
}`,
      options: ['1', '0', '9', '10'],
      answer: 3,
      explain: '`i - 1` is an `int`, so it boxes to an `Integer`, which never equals a `Short`. `remove(Object)` accepts it without a compile error and removes nothing.',
    },
    {
      q: 'What does `Integer n = 5; int m = n;` compile to?',
      options: [
        '`Integer n = new Integer(5); int m = n.intValue();`',
        '`Integer n = Integer.valueOf(5); int m = (int) n.hashCode();`',
        '`Integer n = Integer.valueOf(5); int m = n.intValue();`',
        'No method calls; the JVM converts types natively',
      ],
      answer: 2,
      explain: 'Boxing goes through `valueOf` (which can return a cached instance) and unboxing through `xxxValue()`. You can see both with `javap -c`.',
    },
    {
      q: 'Which statement about the `Integer` cache is true on JDK 21?',
      options: [
        'Every `Integer` ever created is cached until GC',
        'The spec requires -128..127 to be cached; the upper bound can be raised with `-XX:AutoBoxCacheMax`',
        'The cache only applies to `new Integer(...)`',
        '`Double.valueOf` caches 0.0 to 127.0 the same way',
      ],
      answer: 1,
      explain: 'The JLS guarantees the -128..127 range for boxing. `-XX:AutoBoxCacheMax=2000` makes `Integer.valueOf(1000) == Integer.valueOf(1000)` true, which is one more reason never to rely on `==`.',
    },
    {
      q: 'You need to hold 50 million account balances in memory as whole cents. Which type fits best?',
      options: [
        '`long[]`',
        '`ArrayList<Long>`',
        '`HashMap<Integer, Long>` keyed by index',
        '`LinkedList<Long>`',
      ],
      answer: 0,
      explain: 'A `long[]` is 8 bytes per value in one contiguous block. Each boxed `Long` adds a 16-byte object plus a 4–8 byte reference, and the GC has to trace them all.',
    },
    {
      q: 'A JPA entity maps a nullable `discount_pct` column. Which field type should it use?',
      options: [
        '`int discountPct`',
        '`short discountPct`',
        '`OptionalInt discountPct`',
        '`Integer discountPct`',
      ],
      answer: 3,
      explain: 'Only the wrapper can represent SQL `NULL`. An `int` would silently load NULL as 0 (or fail), and `OptionalInt` isn’t meant for fields.',
    },
    {
      q: 'You sum the `quantity()` of a `List<Order>`. Which version avoids boxing every element?',
      options: [
        '`orders.stream().map(Order::quantity).reduce(0, Integer::sum)`',
        '`orders.stream().mapToInt(Order::quantity).sum()`',
        '`orders.stream().map(Order::quantity).collect(Collectors.toList())` then a loop',
        '`orders.stream().collect(Collectors.summingInt(Order::quantity))` boxed into a `Long`',
      ],
      answer: 1,
      explain: '`mapToInt` gives an `IntStream` that works on raw `int`s end to end. `map(...).reduce(0, Integer::sum)` keeps a `Stream<Integer>` and boxes each partial sum.',
    },
    {
      q: 'Why can’t you write `List<int>` in Java 21?',
      options: [
        '`int` is too small to be stored in a list',
        'It is allowed, but only with `var`',
        'Generics are erased to `Object`, and a primitive is not an `Object`',
        'Lists are synchronized and primitives can’t be locked',
      ],
      answer: 2,
      explain: 'After erasure a `List<T>` stores `Object` references, so type arguments must be reference types. Project Valhalla aims to change this; today you use `int[]` or a primitive-collection library.',
    },
    {
      q: 'Ruby treats every number as an object. Why did Java keep primitives?',
      options: [
        'Raw values live inline in arrays, fields and registers with no object header or GC cost',
        'Primitives are required for `equals` to work',
        'Objects can’t be stored on the stack',
        'Primitives make generics possible',
      ],
      answer: 0,
      explain: 'An `int[]` of a million values is 4 MB in one block; a million `Integer`s is several separate objects the GC must track. That speed was a core design goal in 1995 and still is.',
    },
  ],
  'java-casting': [
    {
      q: 'What does this print?',
      code: `int max = Integer.MAX_VALUE;
System.out.println(max + 1);`,
      options: ['2147483648', '-2147483648', 'Throws ArithmeticException', 'Compile error'],
      answer: 1,
      explain: '`int` arithmetic is two’s complement and wraps without any error. `Math.addExact(max, 1)` would throw `ArithmeticException: integer overflow`.',
    },
    {
      q: 'What does this print?',
      code: `System.out.println((7 / 2) + " " + (-7 / 2) + " " + (-7 % 2));`,
      options: ['3 -4 1', '3.5 -3.5 -1', '3 -3 -1', '3 -4 -1'],
      answer: 2,
      explain: 'Integer division truncates toward zero, and `%` takes the sign of the dividend. Python’s `//` would give -4 here; Java doesn’t floor.',
    },
    {
      q: 'Which line fails to compile?',
      code: `byte b = 10;
b += 1;      // line A
b = b + 1;   // line B
b++;         // line C`,
      options: ['Line B', 'Line A', 'Line C', 'All three compile'],
      answer: 0,
      explain: '`b + 1` is promoted to `int`, and assigning an `int` to a `byte` needs a cast. Compound assignment and `++` include a hidden `(byte)` cast, so A and C compile and can silently wrap.',
    },
    {
      q: 'What does this print?',
      code: `System.out.println((int) 3.99 + " " + (int) -3.99 + " " + Math.round(-2.5));`,
      options: ['4 -4 -3', '3 -4 -3', '3 -3 -3', '3 -3 -2'],
      answer: 3,
      explain: 'A cast to `int` truncates toward zero. `Math.round` is `floor(x + 0.5)`, so -2.5 becomes -2, not -3.',
    },
    {
      q: 'What does `new BigDecimal("2.0").equals(new BigDecimal("2.00"))` return, and what should you use instead?',
      options: [
        '`true`; `equals` compares numeric value',
        '`false`; use `compareTo(...) == 0` to compare amounts',
        '`false`; use `==` for BigDecimal',
        '`true`; but `hashCode` differs',
      ],
      answer: 1,
      explain: '`BigDecimal.equals` compares value **and scale**, so 2.0 and 2.00 differ. That also means they’re different keys in a `HashMap`. Use `compareTo` or normalise with `stripTrailingZeros()`.',
    },
    {
      q: 'This constant should be the number of microseconds in a day (86,400,000,000). What’s wrong?',
      code: `static final long MICROS_PER_DAY = 24 * 60 * 60 * 1000 * 1000;`,
      options: [
        'The multiplication is done in `int` and overflows before widening to `long`',
        '`static final` constants can’t be `long`',
        'Nothing; the result is widened automatically',
        'The literal `1000` should be `1_000`',
      ],
      answer: 0,
      explain: 'All operands are `int`, so the product wraps to 500654080 and only then widens. Make the first operand a long: `24L * 60 * 60 * 1000 * 1000`.',
    },
    {
      q: 'This comparator sorts orders by amount. Which input breaks it?',
      code: `Comparator<Order> byAmount =
    (a, b) -> a.amount() - b.amount();   // amount() returns int`,
      options: [
        'Two equal amounts',
        'An amount of 0',
        'Amounts far apart in sign, like -2,000,000,000 and 2,000,000,000',
        'Amounts above 127',
      ],
      answer: 2,
      explain: 'The subtraction overflows and returns a positive number, so the smaller value sorts as larger. Use `Comparator.comparingInt(Order::amount)` or `Integer.compare`.',
    },
    {
      q: 'Binary search over a huge array. Which line can produce a negative index?',
      code: `int lo = 0, hi = n - 1;
while (lo <= hi) {
    int mid = (lo + hi) / 2;
    ...
}`,
      options: [
        '`hi = n - 1` when `n` is 0',
        '`lo <= hi` when both are equal',
        'None; array indexes can’t be negative',
        '`(lo + hi) / 2` when `lo + hi` exceeds `Integer.MAX_VALUE`',
      ],
      answer: 3,
      explain: 'With `lo` and `hi` near 2 billion the sum wraps negative. Write `lo + (hi - lo) / 2` or `(lo + hi) >>> 1`.',
    },
    {
      q: 'What’s the bug?',
      code: `BigDecimal fee = new BigDecimal(0.1);
System.out.println(fee);`,
      options: [
        'It throws `NumberFormatException`',
        'It rounds to 0',
        'It prints 0.1000000000000000055511151231257827021181583404541015625',
        'Nothing; it prints 0.1',
      ],
      answer: 2,
      explain: 'The `double` constructor captures the exact binary value of 0.1. Use `new BigDecimal("0.1")` or `BigDecimal.valueOf(0.1)`, which goes through `Double.toString`.',
    },
    {
      q: 'Spreading jobs over 10 workers by `Math.abs(key.hashCode()) % 10`. Which key breaks it?',
      options: [
        'A key whose `hashCode()` is 0',
        'A key whose `hashCode()` is `Integer.MIN_VALUE`: the result is -8',
        'A key whose `hashCode()` is negative but not MIN_VALUE',
        'Two keys with the same hash',
      ],
      answer: 1,
      explain: '`Math.abs(Integer.MIN_VALUE)` overflows and stays negative, so the index is -8 and the array access throws. Use `Math.floorMod(hash, 10)`.',
    },
    {
      q: 'What does `Math.multiplyExact(a, b)` do when the result doesn’t fit in an `int`?',
      options: [
        'Throws `ArithmeticException`',
        'Returns `Integer.MAX_VALUE` (saturates)',
        'Returns the wrapped result like `*`',
        'Widens the result to `long`',
      ],
      answer: 0,
      explain: 'The `*Exact` methods are JIT intrinsics that check the CPU overflow flag, so failing loudly costs almost nothing. Use them where a wrapped value would be a silent data bug.',
    },
    {
      q: 'You store invoice totals and apply a 7.25% tax with rounding rules from finance. Which type should hold the amount?',
      options: [
        '`double`, rounded with `Math.round` when displayed',
        '`float`, to save memory',
        '`int` dollars',
        '`BigDecimal`, with an explicit scale and `RoundingMode`',
      ],
      answer: 3,
      explain: '`BigDecimal` is exact in base 10 and makes rounding explicit with `setScale(2, RoundingMode.HALF_EVEN)`. `long` cents also works for plain sums, but percentages need careful rounding.',
    },
    {
      q: 'Which **widening** conversion, done without a cast, can lose information?',
      options: ['`int` to `long`', '`long` to `float`', '`short` to `int`', '`char` to `int`'],
      answer: 1,
      explain: 'A `float` has 24 bits of precision, so a large `long` gets rounded: 123456789123456789 becomes 123456790519087104. The compiler allows it because the magnitude always fits.',
    },
    {
      q: 'Why does `(int) 3_000_000_000L` give -1294967296 instead of throwing?',
      options: [
        'The JVM throws only when assertions are enabled',
        'It clamps to the nearest representable value',
        'A narrowing cast keeps the low 32 bits with no range check, which is cheap and matches C',
        'The literal is parsed as an `int` first',
      ],
      answer: 2,
      explain: 'Casting is a promise that you know what you’re doing; the JVM does no check. Use `Math.toIntExact(long)` when out-of-range values must fail.',
    },
    {
      q: 'What does this print?',
      code: `System.out.println((1.0 / 0) + " " + (0.0 / 0) + " " + (Double.NaN == Double.NaN));`,
      options: [
        'Infinity NaN false',
        'Throws ArithmeticException',
        'Infinity NaN true',
        'NaN NaN false',
      ],
      answer: 0,
      explain: 'Floating-point division follows IEEE 754 and never throws; only integer `/ 0` throws. NaN is unequal to everything, itself included, so test with `Double.isNaN`.',
    },
  ],
  'java-switch': [
    {
      q: 'What does `fee(2)` return?',
      code: `static String fee(int code) {
    String s = "";
    switch (code) {
        case 1: s += "a";
        case 2: s += "b";
        case 3: s += "c";
        default: s += "d";
    }
    return s;
}`,
      options: ['"b"', '"bcd"', '"bd"', '"abcd"'],
      answer: 1,
      explain: 'Without `break`, execution jumps to `case 2` and runs every statement below it, `default` included.',
    },
    {
      q: 'Same logic with arrows. What does `fee(2)` return now?',
      code: `static String fee(int code) {
    String s = "";
    switch (code) {
        case 1 -> s += "a";
        case 2 -> s += "b";
        case 3 -> s += "c";
        default -> s += "d";
    }
    return s;
}`,
      options: ['"bcd"', '"bd"', '"b"', 'Compile error: switch must be exhaustive'],
      answer: 2,
      explain: 'Arrow cases run exactly one branch. A switch **statement** over `int` needn’t be exhaustive; only a switch expression must.',
    },
    {
      q: 'Does this compile?',
      code: `int discount(int tier) {
    return switch (tier) {
        case 1 -> 10;
        case 2 -> 20;
    };
}`,
      options: [
        'No: the switch expression does not cover all possible input values',
        'Yes; other tiers return 0',
        'Yes; other tiers throw `MatchException`',
        'No: `return switch` isn’t valid syntax',
      ],
      answer: 0,
      explain: 'An expression must produce a value for every input, and an `int` has billions. Add `default -> 0` (or throw).',
    },
    {
      q: 'What does `price("pro")` return?',
      code: `static int price(String plan) {
    return switch (plan) {
        case "free" -> 0;
        case "pro" -> {
            int base = 10;
            yield base * 2;
        }
        default -> -1;
    };
}`,
      options: ['10', '-1', 'Compile error: use return inside the block', '20'],
      answer: 3,
      explain: '`yield` gives the value of a block branch in a switch expression. `return` there would be a compile error, since it would try to leave the whole method.',
    },
    {
      q: '`OrderService` has a switch expression over `Status { NEW, PAID }` with no `default`. Someone adds `REFUNDED` and recompiles only the enum. What happens on JDK 21 when a `REFUNDED` value reaches the switch?',
      options: [
        'It returns null',
        'It throws `MatchException`',
        'It runs the last case',
        'The JVM refuses to load `OrderService`',
      ],
      answer: 1,
      explain: 'The compiler inserts a hidden default that throws (`MatchException` since Java 21, `IncompatibleClassChangeError` before). Recompiling `OrderService` turns it into a compile error instead.',
    },
    {
      q: 'What does this print?',
      code: `outer:
for (int i = 0; i < 3; i++) {
    for (int j = 0; j < 3; j++) {
        if (j == 2) continue outer;
        if (i == 2) break outer;
        System.out.print(i + "" + j + " ");
    }
}`,
      options: ['00 01 10 11 ', '00 01 10 11 20 21 ', '00 01 ', '00 01 02 10 11 12 '],
      answer: 0,
      explain: '`continue outer` moves to the next `i` when `j` hits 2, and `break outer` ends both loops as soon as `i` is 2.',
    },
    {
      q: 'The loop should stop at `"quit"`. How many commands get processed?',
      code: `String[] cmds = {"a", "quit", "b"};
int processed = 0;
for (String c : cmds) {
    switch (c) {
        case "quit": break;
        default: processed++;
    }
}`,
      options: ['1', '3', '2, because `break` only leaves the switch', '0'],
      answer: 2,
      explain: 'Inside a switch, an unlabeled `break` exits the switch. Label the loop and `break loop;`, or move the loop into a method and `return`.',
    },
    {
      q: 'Which version compiles?',
      code: `// A
if (obj instanceof String s && s.length() > 3) { ... }
// B
if (obj instanceof String s || s.length() > 3) { ... }`,
      options: ['Only B', 'Both', 'Neither', 'Only A'],
      answer: 3,
      explain: 'A pattern variable is in scope only where the match is definitely true. After `||`, the right side runs when the match **failed**, so `s` is not defined there.',
    },
    {
      q: 'What happens when `status` is null?',
      code: `String status = null;
switch (status) {
    case "PAID": ship(); break;
    default: log("unknown");
}`,
      options: [
        'Runs `default` and logs "unknown"',
        'Does nothing',
        'Throws `NullPointerException`',
        'Compile error',
      ],
      answer: 2,
      explain: 'Switch on a String calls `status.hashCode()` first. Java 21 lets you add `case null ->` to handle it; without that, a null throws.',
    },
    {
      q: 'How does `javac` compile a `switch` on a `String`?',
      options: [
        'A chain of `if (s.equals(...))` checks in source order',
        'A switch on `hashCode()`, then `equals()` to confirm, then a second switch on the matched position',
        'A `HashMap` lookup built at class load',
        'An `intern()` and `==` comparison',
      ],
      answer: 1,
      explain: '`javap -c` shows a `lookupswitch` on the hash, an `equals` call to rule out collisions, and a second `lookupswitch` on the case index.',
    },
    {
      q: 'You map a `PaymentMethod` enum to a fee rate and want the compiler to flag any new constant someone adds later. Which form fits?',
      options: [
        'A switch expression with one arrow case per constant and no `default`',
        'A switch statement with a `default` that returns 0',
        'An `if/else` chain on `==`',
        'A `Map<PaymentMethod, BigDecimal>` filled in a static block',
      ],
      answer: 0,
      explain: 'An exhaustive switch expression without `default` stops compiling when the enum grows. A `default` or a map would quietly accept the new value.',
    },
    {
      q: 'Does this compile?',
      code: `String size(Object o) {
    return switch (o) {
        case Integer i -> "int";
        case Integer i when i > 10 -> "big";
        default -> "other";
    };
}`,
      options: [
        'Yes; numbers above 10 return "big"',
        'Yes; the second case is ignored with a warning',
        'No: `when` only works on records',
        'No: the second case label is dominated by the first',
      ],
      answer: 3,
      explain: 'Pattern cases are tried in order, and `case Integer i` matches every `Integer`, so the guarded case can never run. Put the more specific `when` case first.',
    },
    {
      q: 'Why must a switch **expression** be exhaustive when an old switch **statement** need not be?',
      options: [
        'Expressions are compiled to a lookup table that needs every key',
        'An expression has to produce a value for every input; a statement can do nothing',
        'Statements are checked at runtime instead',
        'For backward compatibility with Java 1.0 expressions',
      ],
      answer: 1,
      explain: '`int x = switch (...)` has no sensible value for an unhandled case, so the compiler requires coverage. Statements predate that rule, and changing it would break old code.',
    },
    {
      q: 'What does this print?',
      code: `Object o = null;
System.out.println(o instanceof String);`,
      options: ['true', 'Throws NullPointerException', 'false', 'Compile error'],
      answer: 2,
      explain: '`instanceof` is null-safe and returns false for null, which is why `if (o instanceof String s)` needs no separate null check.',
    },
    {
      q: 'Does this compile, and what does it print?',
      code: `Object o = "hello";
if (!(o instanceof String s)) {
    return;
}
System.out.println(s.length());`,
      options: [
        'Compiles and prints 5',
        'Compile error: `s` is out of scope after the if',
        'Compiles but throws `ClassCastException`',
        'Compile error: patterns can’t be negated',
      ],
      answer: 0,
      explain: 'Flow scoping: the `if` body always returns, so after it the match must have succeeded and `s` stays in scope. This is the guard-clause style.',
    },
  ],
}
