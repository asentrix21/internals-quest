import type { Level } from '../../types.ts'

export const levels: Level[] = [
  {
    id: 'java-primitives',
    track: 'java',
    module: 'java-lang',
    title: 'Primitives, wrappers & autoboxing',
    blurb: 'Know when Java boxes a number, what it costs, and where it throws',
    lesson: [
      'Java has 8 **primitives** (`byte short int long float double char boolean`) that hold raw values, and a **wrapper** class for each (`Integer`, `Long`, …) that is a real object.',
      '- **Autoboxing** compiles to `Integer.valueOf(x)`; **unboxing** compiles to `x.intValue()`.',
      '- Unboxing a `null` wrapper throws `NullPointerException`: `int n = map.get(k)`.',
      '- `valueOf` caches -128..127 for `Integer`, `Long`, `Short`, `Byte`, and `Character` up to 127. `Double` and `Float` never cache.',
      '- Collections and generics only hold objects, so `List<Integer>` costs a header and a pointer per number. Prefer `int[]`, `IntStream` and `long` in hot paths.',
    ],
    quizSize: 5,
  },
  {
    id: 'java-casting',
    track: 'java',
    module: 'java-lang',
    title: 'Operators, casting & overflow',
    blurb: 'Predict silent overflow, integer division and lossy casts, and handle money safely',
    lesson: [
      '`int` and `long` arithmetic **wraps silently** on overflow; `Math.addExact` / `multiplyExact` throw instead.',
      '- **Widening** (`int → long`) is automatic; **narrowing** (`long → int`) needs a cast and keeps only the low bits.',
      '- Integer `/` truncates toward zero and `%` takes the sign of the left operand; use `Math.floorMod` for a non-negative bucket.',
      '- `b += 1` hides a cast back to `byte`; `b = b + 1` doesn’t compile.',
      '- `double` can’t represent 0.1 exactly. For money use `BigDecimal` (from a String) or `long` minor units.',
    ],
    quizSize: 5,
  },
  {
    id: 'java-switch',
    track: 'java',
    module: 'java-lang',
    title: 'Switch expressions & control flow',
    blurb: 'Write switches that can’t fall through, return values, and break out of nested loops',
    lesson: [
      'Old `case X:` switches **fall through** to the next case unless you `break`; arrow `case X ->` switches never do.',
      '- A **switch expression** returns a value and must be **exhaustive**; use `yield` to return from a block.',
      '- Over an enum or sealed type, omit `default` so adding a constant becomes a compile error.',
      '- `break` inside a `switch` exits the switch, not the loop. Use a **label** (`break outer;`) or `return`.',
      '- `if (o instanceof Order ord && ord.total() > 0)` tests, casts and binds in one step.',
    ],
    quizSize: 5,
  },
]
