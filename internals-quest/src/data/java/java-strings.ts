import type { Level } from '../../types.ts'

export const levels: Level[] = [
  {
    id: 'java-string-pool',
    track: 'java',
    module: 'java-strings',
    title: 'String immutability & interning',
    blurb: 'Explain why String never changes, when two strings share one object, and what the pool costs',
    lesson: [
      'A `String` can never change after it’s built: every “modifying” method returns a **new** String.',
      '- Immutability makes Strings safe to share across threads, safe as `HashMap` keys, and lets `hashCode()` be cached.',
      '- Literals and **compile-time constants** (`"pay" + "ment"`, `final` locals) are interned in the **string pool**, which has lived on the heap since JDK 7.',
      '- `intern()` returns the pooled copy; `new String("x")` always makes a fresh object.',
      '- Interned strings are JVM-wide: never `synchronized` on a String literal.',
    ],
    quizSize: 5,
  },
  {
    id: 'java-stringbuilder',
    track: 'java',
    module: 'java-strings',
    title: 'StringBuilder & concatenation cost',
    blurb: 'Know what `+` compiles to, and build large strings without quadratic copying',
    lesson: [
      'Since JDK 9, `a + b + c` compiles to one `invokedynamic` call to `StringConcatFactory`, which sizes the result once.',
      '- In a **loop**, each `s += x` still builds a brand-new String, so n appends cost O(n²) copying. Use one `StringBuilder`.',
      '- `StringBuilder` starts with capacity 16 and grows to `old * 2 + 2`; presize it when you know the length.',
      '- `StringBuffer` is the old synchronized version; you almost never need it.',
      '- For lists use `String.join` or `Collectors.joining`; for multi-line text use **text blocks** (`"""`).',
    ],
    quizSize: 5,
  },
  {
    id: 'java-unicode',
    track: 'java',
    module: 'java-strings',
    title: 'char, Unicode & encodings',
    blurb: 'Count, cut and convert text correctly when it contains emoji, accents or other languages',
    lesson: [
      'A Java `char` is one 16-bit **UTF-16 code unit**, not one character. Code points above U+FFFF (most emoji) take **two** chars, a surrogate pair.',
      '- `length()` counts chars; `codePointCount` and `codePoints()` count code points. What a user sees as one character may be several code points (a grapheme).',
      '- Bytes need a **charset**: `getBytes(UTF_8)`, `new String(bytes, UTF_8)`. Since JDK 18 the default charset is UTF-8.',
      '- **Compact strings** (JDK 9+) store Latin-1-only text as 1 byte per char, and anything else as 2.',
      '- Use `Locale.ROOT` for case conversion of identifiers, and `Normalizer` before comparing user-entered text.',
    ],
    quizSize: 5,
  },
]
