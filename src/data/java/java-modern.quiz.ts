import type { Question } from '../../types.ts'

// Quiz questions for java-modern, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'java-sequenced': [
    {
      q: 'What does this print on JDK 21?',
      code: `List<Integer> l = new ArrayList<>(List.of(1, 2, 3));
System.out.println(l.getFirst() + " " + l.getLast() + " " + l.reversed());`,
      options: ['1 3 [3, 2, 1]', '1 3 [1, 2, 3]', 'Compile error: no getFirst on List', '3 1 [3, 2, 1]'],
      answer: 0,
      explain: '`List` extends `SequencedCollection` in JDK 21, so `getFirst`, `getLast` and `reversed` are available on every list.',
    },
    {
      q: 'What does this print?',
      code: `List<Integer> l = new ArrayList<>(List.of(1, 2, 3));
var r = l.reversed();
l.add(4);
System.out.println(r);`,
      options: ['[3, 2, 1]', '[4, 3, 2, 1]', '[1, 2, 3, 4]', 'ConcurrentModificationException'],
      answer: 1,
      explain: '`reversed()` returns a view over the original list, not a copy, so later changes show through it.',
    },
    {
      q: 'What does this print?',
      code: `var m = new LinkedHashMap<String, Integer>();
m.put("a", 1);
m.put("b", 2);
m.putFirst("b", 3);
System.out.println(m);`,
      options: ['{a=1, b=3}', '{b=3, a=1, b=2}', '{b=3, a=1}', '{a=1, b=2}'],
      answer: 2,
      explain: '`putFirst` inserts the mapping, or updates it and moves it to the front if the key already exists.',
    },
    {
      q: 'What happens?',
      code: `List<String> pending = new ArrayList<>();
String next = pending.getFirst();`,
      options: [
        '`next` is `null`',
        '`IndexOutOfBoundsException`',
        'Compile error',
        '`NoSuchElementException`',
      ],
      answer: 3,
      explain: '`getFirst()` on an empty sequenced collection throws `NoSuchElementException`, matching `Deque.getFirst()`. The old `get(0)` threw `IndexOutOfBoundsException`.',
    },
    {
      q: 'Why doesn’t this compile on JDK 21?',
      code: `Set<String> recent = new LinkedHashSet<>();
recent.add("sku-1");
System.out.println(recent.getFirst());`,
      options: [
        '`LinkedHashSet` doesn’t keep order',
        '`getFirst` is declared on `SequencedSet`, and the variable’s static type is `Set`',
        '`getFirst` exists only on `List`',
        'It needs `--enable-preview`',
      ],
      answer: 1,
      explain: 'Method lookup uses the declared type. Declare `SequencedSet<String> recent = new LinkedHashSet<>();` to see the new methods.',
    },
    {
      q: 'What does this print?',
      code: `String s = "\\u2003hi\\u2003";   // em space on each side
System.out.println(s.trim().length() + " " + s.strip().length());`,
      options: ['2 2', '4 4', '2 4', '4 2'],
      answer: 3,
      explain: '`trim()` removes only characters up to `\' \'` (U+0020). `strip()` removes anything `Character.isWhitespace` accepts, including the em space.',
    },
    {
      q: 'What does this print?',
      code: `System.out.println(" ".isEmpty() + " " + " ".isBlank() + " " + "ab".repeat(3));`,
      options: ['false true ababab', 'true true ababab', 'false false ab ab ab', 'false true ab3'],
      answer: 0,
      explain: '`isEmpty` checks length 0; `isBlank` (JDK 11) is true for empty or whitespace-only. `repeat(n)` concatenates n copies.',
    },
    {
      q: 'What does this print?',
      code: `String json = """
    {
      "id": 1
    }
    """;
System.out.println(json.startsWith("{") + " " + json.endsWith("\\n") + " " + json.lines().count());`,
      options: ['false true 3', 'true false 3', 'true true 3', 'true true 4'],
      answer: 2,
      explain: 'Text blocks strip the common indentation (set here by the closing `"""`), and putting the closing delimiter on its own line adds a final newline. `lines()` doesn’t count an empty trailing line.',
    },
    {
      q: 'What happens at run time?',
      code: `List<String> names = users.stream().map(User::name).toList();
names.add("admin");`,
      options: [
        '`"admin"` is appended to `names`',
        '`UnsupportedOperationException`',
        '`"admin"` is appended to `users`',
        '`IllegalStateException`: stream already consumed',
      ],
      answer: 1,
      explain: '`Stream.toList()` returns an unmodifiable list. Use `collect(Collectors.toCollection(ArrayList::new))` when you need to mutate the result.',
    },
    {
      q: 'What does this print?',
      code: `var ids = new TreeSet<>(List.of(3, 1, 2));
System.out.println(ids.getFirst() + " " + ids.reversed());
ids.addFirst(0);`,
      options: [
        'Prints `1 [3, 2, 1]`, then `addFirst` throws `UnsupportedOperationException`',
        'Prints `3 [1, 2, 3]`, then adds 0',
        'Prints `1 [3, 2, 1]`, then adds 0 at the front',
        'Compile error: `TreeSet` is not sequenced',
      ],
      answer: 0,
      explain: '`TreeSet` is a `SequencedSet`, so reads and `reversed()` work. Its comparator decides positions, so `addFirst`/`addLast` throw.',
    },
    {
      q: 'How did JDK 21 add `getFirst()` to `List` without breaking every existing `List` implementation?',
      options: [
        'It recompiled all known implementations in the JDK and on Maven Central',
        'Through a new abstract class that all lists now extend',
        'As `default` methods on the interfaces, which implementations inherit and may override',
        'Through a bytecode agent loaded at startup',
      ],
      answer: 2,
      explain: 'Default methods exist for interface evolution. `List.getFirst()` defaults to an empty check plus `get(0)`; `ArrayList` overrides it directly.',
    },
    {
      q: 'What does `list.reversed()` on an `ArrayList` of a million elements cost?',
      options: [
        'O(n) time and memory to copy the elements',
        'O(1): it returns a view that maps each index to `size - 1 - i`',
        'O(n log n), because it sorts in reverse',
        'O(1), but the original list becomes read-only',
      ],
      answer: 1,
      explain: 'Nothing is copied. Reads and writes go through to the original, which also means the view is not a snapshot.',
    },
    {
      q: 'You need a "recently viewed products" list: no duplicates, newest first, drop the oldest past 20, all O(1). Best type in JDK 21?',
      options: [
        '`ArrayList<String>` with `contains` and `add(0, x)`',
        '`TreeSet<String>`',
        '`HashSet<String>`',
        '`LinkedHashSet<String>` declared as `SequencedSet`: `remove(x)`, `addFirst(x)`, `removeLast()`',
      ],
      answer: 3,
      explain: '`LinkedHashSet` gives O(1) membership and order. `ArrayList` makes `contains` and front inserts O(n); `TreeSet` orders by value, not recency.',
    },
    {
      q: 'A service must call a JSON API over HTTP/2 from plain Java 21, without adding a library, and handle the response asynchronously. Which API fits?',
      options: [
        '`java.net.http.HttpClient` with `sendAsync`, which returns a `CompletableFuture`',
        '`HttpURLConnection` on a new platform thread',
        '`new URL(...).openStream()`',
        '`java.net.Socket` with a hand-written HTTP request',
      ],
      answer: 0,
      explain: '`HttpClient` (JDK 11) supports HTTP/2, timeouts and async calls. `HttpURLConnection` is blocking and HTTP/1.1 only.',
    },
    {
      q: 'Why did JDK 21 add a new `SequencedCollection` interface rather than putting `getFirst()` on `Collection`?',
      options: [
        '`Collection` is `final` and can’t gain methods',
        'Adding methods to `Collection` would require a JVM change',
        'Not every collection has a defined order; `HashSet` has no meaningful first element, so the type system should say which ones do',
        'Default methods are not allowed on `Collection`',
      ],
      answer: 2,
      explain: 'The new interface unifies the old inconsistent APIs (`get(0)`, `peekFirst`, `first()`) only where order exists, and the compiler catches misuse on unordered types.',
    },
  ],
}
