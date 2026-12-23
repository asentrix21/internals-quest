import type { Question } from '../../types.ts'

// Quiz questions for java-strings, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'java-string-pool': [
    {
      q: 'What does this print?',
      code: `String prefix = "pay";
String a = prefix + "ment";
System.out.println(a == "payment");`,
      options: ['true', 'false', 'Compile error', 'It depends on the JIT'],
      answer: 1,
      explain: '`prefix` is not a constant, so the concatenation runs at runtime and builds a new String on the heap. Only constant expressions are folded and pooled by the compiler.',
    },
    {
      q: 'Now `prefix` is `final`. What does this print?',
      code: `final String prefix = "pay";
String a = prefix + "ment";
System.out.println(a == "payment");`,
      options: ['false', 'Compile error', 'true', 'Throws at runtime'],
      answer: 2,
      explain: 'A `final` local initialised with a literal is a **constant variable**, so `javac` folds `prefix + "ment"` into the literal `"payment"`, which is pooled.',
    },
    {
      q: 'What does this print?',
      code: `String s = new String("ab");
System.out.println((s.intern() == "ab") + " " + (s == "ab"));`,
      options: ['true false', 'false false', 'true true', 'false true'],
      answer: 0,
      explain: '`intern()` returns the pooled instance, which is the same object as the literal. `s` itself is still the separate heap copy.',
    },
    {
      q: 'What does this print?',
      code: `String code = "abc";
code.toUpperCase();
System.out.println(code);`,
      options: [
        'ABC (the call changed it)',
        'Compile error: result unused',
        'Throws `UnsupportedOperationException`',
        'abc',
      ],
      answer: 3,
      explain: '`toUpperCase` returns a new String and the result is thrown away. Write `code = code.toUpperCase();`. The same bug happens with `replace`, `trim` and `strip`.',
    },
    {
      q: 'What does this print?',
      code: `String a = "hi";
String b = a;
a += "!";
System.out.println(b);`,
      options: ['hi!', 'hi', 'null', '!'],
      answer: 1,
      explain: '`a += "!"` builds a new String and points `a` at it. `b` still refers to the original, unchanged `"hi"`.',
    },
    {
      q: 'What happens?',
      code: `String middle = null;
System.out.println("a" + middle);
System.out.println(middle.concat("b"));`,
      options: [
        'Prints `anull`, then throws `NullPointerException`',
        'Throws `NullPointerException` on the first println',
        'Prints `a` and `b`',
        'Prints `anull` and `nullb`',
      ],
      answer: 0,
      explain: '`+` converts null to the text `"null"`. `concat` is a method call on the null reference, so it throws.',
    },
    {
      q: 'Two background jobs in **different classes** do `synchronized ("job-lock") { ... }`. What’s the problem?',
      options: [
        'It doesn’t compile: you can’t lock on a String',
        'Each `synchronized` block gets its own copy, so nothing is locked',
        'Both literals are the same pooled object, so unrelated code shares one lock',
        'String locks are released at every GC',
      ],
      answer: 2,
      explain: 'Equal literals anywhere in the JVM resolve to one interned instance, so any library using the same text contends for your lock. Lock on a `private final Object lock = new Object()`.',
    },
    {
      q: 'Where does the string pool live on JDK 21?',
      options: [
        'In PermGen, with a fixed size',
        'In Metaspace, never collected',
        'In each thread’s stack',
        'On the regular heap, in a native hash table (`StringTable`) of references; unused entries can be collected',
      ],
      answer: 3,
      explain: 'Interned strings moved from PermGen to the heap in JDK 7. The table’s bucket count is set with `-XX:StringTableSize`, and pooled strings with no references are garbage collected.',
    },
    {
      q: 'How does `String.hashCode()` behave?',
      options: [
        'Computed when the String is constructed',
        'Recomputed on every call',
        'Computed on the first call, then cached in a field on the String',
        'Stored in the string pool, so only interned strings cache it',
      ],
      answer: 2,
      explain: 'The `hash` field starts at 0 and is filled lazily (with a `hashIsZero` flag for strings whose hash really is 0). Caching is only safe because the contents can’t change.',
    },
    {
      q: 'What does G1’s `-XX:+UseStringDeduplication` actually do?',
      options: [
        'Calls `intern()` on every String, so `==` works',
        'Points equal String objects at one shared `byte[]`; the String objects stay distinct, so `==` is still false',
        'Deletes duplicate Strings and rewrites references to them',
        'Compresses Strings with gzip in old generation',
      ],
      answer: 1,
      explain: 'Deduplication runs in the background on strings that survive a few GCs and only shares the backing array. It saves memory without changing identity.',
    },
    {
      q: 'How many objects can `new String("refund")` create?',
      options: [
        'Up to two: the pooled literal (if not already loaded) and the new heap String',
        'Exactly one',
        'Exactly three: two Strings and a `char[]`',
        'Zero; the JIT removes it',
      ],
      answer: 0,
      explain: 'The literal `"refund"` is resolved into the pool once, then `new` always copies it into a fresh String. (Each String also has its backing `byte[]`, which modern JDKs share in this constructor.)',
    },
    {
      q: '`status` comes from a request and may be null. Which check is safest?',
      options: [
        '`status.equals("ACTIVE")`',
        '`status == "ACTIVE"`',
        '`status.intern() == "ACTIVE"`',
        '`"ACTIVE".equals(status)`',
      ],
      answer: 3,
      explain: 'Calling `equals` on the literal never throws and returns false for null. `Objects.equals(status, "ACTIVE")` is equivalent.',
    },
    {
      q: 'Why is `String` immutable?',
      options: [
        'Because the JVM stores it in read-only memory',
        'So it can be shared, pooled, cached as a hash key and passed to security checks without defensive copies',
        'Because `final` classes must be immutable',
        'To make concatenation faster',
      ],
      answer: 1,
      explain: 'If a String could change, a file path checked by a security manager or a key already in a `HashMap` could be changed underneath. Immutability removes that whole class of bugs.',
    },
    {
      q: 'Why do security guides suggest `char[]` over `String` for a password read in memory?',
      options: [
        '`char[]` is encrypted by the JVM',
        'Strings can’t hold special characters',
        'You can overwrite a `char[]` with zeros when done; a String stays in memory until GC, possibly in a heap dump',
        '`char[]` is never written to the heap',
      ],
      answer: 2,
      explain: 'Immutability means you can’t wipe a String, so the secret lives until collection. `Console.readPassword()` returns `char[]` for this reason.',
    },
    {
      q: 'Why is `String` declared `final`?',
      options: [
        'A subclass could add mutable state or override methods and break immutability for code that receives a `String`',
        'To make it load faster',
        'Because the pool can only hold final classes',
        'So that `toString()` can’t be called on it',
      ],
      answer: 0,
      explain: 'Every guarantee above depends on every `String` really being the JDK’s `String`. A final class means no subclass can sneak in different behaviour.',
    },
  ],
  'java-stringbuilder': [
    {
      q: 'On JDK 21, what does `javac` emit for `return id + "-" + count;`?',
      options: [
        '`new StringBuilder().append(id).append("-").append(count).toString()`',
        'An `invokedynamic` call bootstrapped by `StringConcatFactory.makeConcatWithConstants`',
        'A call to `String.concat` for each `+`',
        'A call to `String.format("%s-%d", ...)`',
      ],
      answer: 1,
      explain: 'JEP 280 (JDK 9) moved the strategy into the runtime. The JDK can then pick a faster concatenation path without your code being recompiled. `javap -c` shows the `invokedynamic`.',
    },
    {
      q: 'This builds a CSV of 100,000 rows and gets slower and slower. Why?',
      code: `String csv = "";
for (Order o : orders) {
    csv += o.id() + "," + o.total() + "\\n";
}`,
      options: [
        'The `\\n` escape is slow',
        'Strings over 64 KB are stored off-heap',
        'Each `+=` copies the whole string built so far, so total work is O(n²)',
        '`o.total()` boxes every number',
      ],
      answer: 2,
      explain: 'Strings are immutable, so every iteration allocates a new one and copies all the earlier characters. One `StringBuilder` appended in the loop is O(n).',
    },
    {
      q: 'What does this print?',
      code: `StringBuilder sb = new StringBuilder("ab");
sb.append("c").reverse();
System.out.println(sb);`,
      options: ['cba', 'abc', 'ab', 'cab'],
      answer: 0,
      explain: '`StringBuilder` mutates in place and returns `this`, so the chained calls change `sb` itself. Compare with `String`, where the result would be thrown away.',
    },
    {
      q: 'What does this print?',
      code: `System.out.println(1 + 2 + "3" + 4 + 5);`,
      options: ['12345', '15', '339', '3345'],
      answer: 3,
      explain: '`+` is evaluated left to right. `1 + 2` is integer addition (3); once a String is involved, every later `+` is concatenation.',
    },
    {
      q: 'What does this print?',
      code: `StringBuilder sb = new StringBuilder('x');
sb.append("y");
System.out.println(sb);`,
      options: ['xy', 'y', 'x', 'Compile error'],
      answer: 1,
      explain: 'There’s no `StringBuilder(char)` constructor, so `\'x\'` widens to the int 120 and picks `StringBuilder(int capacity)`. Use `new StringBuilder("x")`.',
    },
    {
      q: 'A new `StringBuilder()` has capacity 16. You append 17 characters. What is its capacity now?',
      options: ['34', '17', '32', '24'],
      answer: 0,
      explain: 'It grows to `old * 2 + 2`, or to the needed length if that’s larger. Each growth copies the array, so `new StringBuilder(expectedLength)` avoids repeated copies.',
    },
    {
      q: 'You build a SQL fragment `IN (1, 2, 3)` from a `List<Long> ids`. Which is cleanest?',
      options: [
        'A loop with `+=` and a final `substring` to remove the trailing comma',
        '`ids.toString().replace("[", "IN (").replace("]", ")")`',
        '`ids.stream().map(String::valueOf).collect(Collectors.joining(", ", "IN (", ")"))`',
        '`String.format("IN (%s)", ids)`',
      ],
      answer: 2,
      explain: '`joining(delimiter, prefix, suffix)` handles the separators and the empty list correctly. The `toString` tricks depend on `List` formatting. (For real SQL, bind parameters instead of building values into text.)',
    },
    {
      q: 'Single-threaded code builds a large report. `StringBuilder` or `StringBuffer`?',
      options: [
        '`StringBuffer`: it’s the thread-safe one, so it’s always safer',
        '`StringBuffer`: it has a larger default capacity',
        'Either; the JVM removes the difference',
        '`StringBuilder`: same API without the synchronization',
      ],
      answer: 3,
      explain: '`StringBuffer` locks on every call. Even when the JIT removes uncontended locks, there’s no benefit to paying for it. Shared mutable builders across threads are a design smell anyway.',
    },
    {
      q: 'What does this print?',
      code: `String json = """
    {"id": 1}
    """;
System.out.println(json.length());`,
      options: ['9', '14', '10', '18'],
      answer: 2,
      explain: 'The closing `"""` sets the indentation to strip, so the text is `{"id": 1}` (9 chars) plus a trailing newline. Put the closing delimiter on the content line to drop the newline.',
    },
    {
      q: 'What does this print?',
      code: `StringBuilder a = new StringBuilder("ok");
StringBuilder b = new StringBuilder("ok");
System.out.println(a.equals(b) + " " + (a.compareTo(b) == 0));`,
      options: ['true true', 'false true', 'false false', 'true false'],
      answer: 1,
      explain: '`StringBuilder` doesn’t override `equals`, so it’s identity. Since JDK 11 it is `Comparable`, so `compareTo` compares contents; `"ok".contentEquals(a)` also works.',
    },
    {
      q: 'What is the performance bug in this hot path?',
      code: `log.debug("Order " + order + " total " + order.total());`,
      options: [
        'The message string (and `order.toString()`) is built even when debug logging is off',
        '`+` inside method arguments is not allowed by SLF4J',
        'It logs the order twice',
        'Nothing; the JIT skips unused strings',
      ],
      answer: 0,
      explain: 'Arguments are evaluated before the call. Use the placeholder form `log.debug("Order {} total {}", order, order.total())`, which formats only if the level is enabled.',
    },
    {
      q: 'Why did JDK 9 replace the `StringBuilder` chain with `invokedynamic` for `+`?',
      options: [
        'Because `StringBuilder` was removed from the JDK',
        'To make `+` thread-safe',
        'Because `invokedynamic` is required for lambdas',
        'The concatenation strategy is chosen at runtime, so JDK upgrades can make old bytecode faster',
      ],
      answer: 3,
      explain: 'With the logic in the JDK instead of in your class file, the runtime can compute the exact result size and write bytes directly. Bytecode compiled for JDK 9 benefits from later JDK improvements.',
    },
    {
      q: 'Does `javac` turn `s += x` inside a loop into a single `StringBuilder` for the whole loop?',
      options: [
        'Yes, since JDK 9',
        'No: each iteration does its own concatenation and creates a new String',
        'Yes, but only for `final` strings',
        'Only when the loop has fewer than 16 iterations',
      ],
      answer: 1,
      explain: 'The compiler translates each `+` expression on its own; it doesn’t hoist a builder out of the loop. The JIT doesn’t reliably fix it either.',
    },
    {
      q: 'You need a 40-character divider line of `-` for a CLI report. Which fits best?',
      options: [
        'A `for` loop appending to a `String` with `+=`',
        '`String.join("", Collections.nCopies(40, "-"))`',
        '`"-".repeat(40)`',
        '`String.format("%40s", "").replace(\' \', \'-\')`',
      ],
      answer: 2,
      explain: '`String.repeat` (JDK 11) allocates the exact size once and says what it means. The others work but are slower or harder to read.',
    },
    {
      q: 'What does this print?',
      code: `String sql = """
    SELECT id \\
    FROM orders""";
System.out.println(sql);`,
      options: [
        'SELECT id FROM orders',
        'SELECT id \\ FROM orders',
        'SELECT id (newline) FROM orders',
        'Compile error',
      ],
      answer: 0,
      explain: 'In a text block, `\\` at the end of a line removes the line break, so the two lines join. `\\s` is the escape for a trailing space that you want to keep.',
    },
  ],
  'java-unicode': [
    {
      q: 'What does this print?',
      code: `String smile = "\\uD83D\\uDE00";   // the emoji U+1F600
System.out.println(smile.length() + " " + smile.codePointCount(0, smile.length()));`,
      options: ['1 1', '2 1', '4 1', '2 2'],
      answer: 1,
      explain: 'U+1F600 is above U+FFFF, so UTF-16 stores it as a surrogate pair: two `char`s, one code point.',
    },
    {
      q: 'How many bytes is `"h\\u00e9llo".getBytes(StandardCharsets.UTF_8)` (the word “héllo”)?',
      options: ['5', '10', '6', '7'],
      answer: 2,
      explain: 'ASCII letters take 1 byte in UTF-8 and `é` (U+00E9) takes 2. A `€` would take 3 and an emoji 4.',
    },
    {
      q: 'What exactly is a Java `char`?',
      options: [
        'An unsigned 16-bit UTF-16 code unit, 0 to 65,535',
        'One Unicode code point, up to U+10FFFF',
        'One byte of UTF-8',
        'A signed 16-bit number, -32,768 to 32,767',
      ],
      answer: 0,
      explain: 'A `char` can’t hold code points above U+FFFF on its own; those need two chars. That’s why `char` is the wrong unit for “one character”.',
    },
    {
      q: 'A `name` column is `VARCHAR(10)`, so the code does `name.substring(0, 10)`. Which input produces corrupted data?',
      options: [
        'A name with exactly 10 ASCII letters',
        'A name containing `é`',
        'A name shorter than 10 chars',
        'A name where an emoji straddles position 10, leaving half a surrogate pair',
      ],
      answer: 3,
      explain: 'Cutting between the two chars of a pair leaves a lone surrogate, which encodes as `?` in UTF-8. Cut at a code point boundary with `offsetByCodePoints`, and remember the column limit may count bytes, not chars.',
    },
    {
      q: 'On JDK 21 with default settings, what does `Charset.defaultCharset()` return on a Linux server whose locale is `POSIX`?',
      options: ['US-ASCII', 'UTF-8', 'ISO-8859-1', 'It depends on `file.encoding` in the locale'],
      answer: 1,
      explain: 'JEP 400 (JDK 18) made UTF-8 the default everywhere. The OS locale still affects `System.out` (`stdout.encoding`) and is exposed as `native.encoding`.',
    },
    {
      q: 'A partner sends ISO-8859-1 files. What’s wrong with this line?',
      code: `String text = new String(Files.readAllBytes(path));`,
      options: [
        'It decodes with the default charset (UTF-8 on JDK 18+), so accented letters turn into replacement characters',
        'It reads the file twice',
        '`readAllBytes` strips non-ASCII bytes',
        'Nothing; Java detects the encoding',
      ],
      answer: 0,
      explain: 'Bytes carry no encoding information. Always name it: `new String(bytes, StandardCharsets.ISO_8859_1)`, or `Files.readString(path, ISO_8859_1)`.',
    },
    {
      q: 'With compact strings on JDK 21, which of these is stored with **2 bytes per char**?',
      options: [
        '`"h\\u00e9llo"` (contains é)',
        '`"hello"`',
        '`"price \\u20ac5"` (contains €)',
        '`"caf\\u00e9"` (contains é)',
      ],
      answer: 2,
      explain: 'A String uses the 1-byte LATIN1 coder if every char is ≤ U+00FF. `é` is U+00E9, inside Latin-1; `€` is U+20AC, so that string switches to UTF16.',
    },
    {
      q: 'What does this print?',
      code: `String street = "stra\\u00dfe";   // straße
String upper = street.toUpperCase(Locale.ROOT);
System.out.println(upper + " " + street.length() + " " + upper.length());`,
      options: ['STRAßE 6 6', 'STRASSE 6 6', 'STRASSE 7 7', 'STRASSE 6 7'],
      answer: 3,
      explain: 'German `ß` uppercases to two letters, `SS`, so the length changes. Never assume case conversion preserves length or index positions.',
    },
    {
      q: 'This check fails for some users and works for others. Why?',
      code: `if (header.toLowerCase().equals("title")) { ... }   // header = "TITLE"`,
      options: [
        '`toLowerCase` is not thread-safe',
        '`equals` is case-sensitive only on Windows',
        'In a Turkish default locale, `I` lowercases to dotless `ı`, giving `tıtle`',
        'Uppercase strings are interned differently',
      ],
      answer: 2,
      explain: 'The no-arg `toLowerCase()` uses the default locale. For protocol keys, enum names and identifiers use `toLowerCase(Locale.ROOT)` or `equalsIgnoreCase`.',
    },
    {
      q: 'What does this print?',
      code: `String s = "a\\uD83D\\uDE00b";   // a, emoji, b
System.out.println(s.codePoints().count() + " " + s.chars().count());`,
      options: ['4 3', '3 4', '3 3', '4 4'],
      answer: 1,
      explain: '`codePoints()` combines the surrogate pair into one value; `chars()` streams raw UTF-16 units.',
    },
    {
      q: 'A bio field has a limit of 160 **user-visible** characters, and users post emoji like 👍🏽 (thumbs up plus skin tone). Which counts correctly?',
      options: [
        'Count grapheme clusters, e.g. `Pattern.compile("\\\\X")` matches or `BreakIterator.getCharacterInstance()`',
        '`bio.length()`',
        '`bio.codePointCount(0, bio.length())`',
        '`bio.getBytes(UTF_8).length`',
      ],
      answer: 0,
      explain: '👍🏽 is 2 code points and 4 chars but one grapheme. On JDK 21 `\\X` matches extended grapheme clusters, so it counts 1.',
    },
    {
      q: 'Why is `char` 16 bits when Unicode needs 21 bits?',
      options: [
        'To save memory compared with UTF-8',
        'Because the JVM’s registers are 16-bit',
        'Unicode only needs 16 bits; emoji use a separate standard',
        'Java 1.0 (1996) was designed when Unicode fit in 16 bits; supplementary characters came later, and Java 5 added code point APIs on top',
      ],
      answer: 3,
      explain: 'Unicode 2.0 expanded past 65,536 code points, after Java fixed `char` at 16 bits. Changing it would have broken every program, so UTF-16 surrogates filled the gap.',
    },
    {
      q: 'What does this print?',
      code: `String a = "\\u00e9";      // é as one code point
String b = "e\\u0301";     // e + combining accent
System.out.println(a.equals(b) + " "
    + Normalizer.normalize(b, Normalizer.Form.NFC).equals(a));`,
      options: ['true true', 'false true', 'false false', 'true false'],
      answer: 1,
      explain: 'Both render as é, but they’re different code point sequences. Normalising to NFC composes `e` + accent into U+00E9. Normalise user input before comparing or storing it as a key.',
    },
    {
      q: 'On **JDK 17**, which call’s result can change with the server’s OS locale?',
      options: [
        '`Files.readString(path)`',
        '`Files.newBufferedReader(path)`',
        '`new FileReader(file)`',
        '`new String(bytes, StandardCharsets.UTF_8)`',
      ],
      answer: 2,
      explain: '`FileReader` without a charset uses the default charset, which before JDK 18 came from the locale. The `Files` methods always default to UTF-8.',
    },
    {
      q: 'What does this print?',
      code: `byte[] bytes = "caf\\u00e9".getBytes(StandardCharsets.US_ASCII);
System.out.println(new String(bytes, StandardCharsets.US_ASCII));`,
      options: ['caf?', 'café', 'caf', 'Throws `UnmappableCharacterException`'],
      answer: 0,
      explain: '`getBytes` silently replaces unmappable characters with `?`. To fail instead, use a `CharsetEncoder` with `CodingErrorAction.REPORT`.',
    },
  ],
}
