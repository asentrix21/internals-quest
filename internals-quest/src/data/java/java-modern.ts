import type { Level } from '../../types.ts'

export const levels: Level[] = [
  {
    id: 'java-sequenced',
    track: 'java',
    module: 'java-modern',
    title: 'Sequenced collections & newer APIs',
    blurb: 'Use getFirst, reversed and putFirst, plus the JDK 11–21 APIs that cut boilerplate',
    lesson: [
      'JDK 21 adds `SequencedCollection`, `SequencedSet` and `SequencedMap` for types with a defined encounter order.',
      '- `getFirst`/`getLast`/`removeFirst`/`addFirst` on `List`, `Deque`, `LinkedHashSet`, `TreeSet`. Empty → `NoSuchElementException`.',
      '- `reversed()` is an O(1) **live view**. `LinkedHashMap` gains `putFirst`, `firstEntry`, `pollFirstEntry`.',
      '- `HashSet`/`HashMap` are not sequenced, and a variable declared as `Set` hides the new methods.',
      '- Also: `strip`, `isBlank`, `repeat`, `lines`, text blocks, `Stream.toList()` (unmodifiable), `HttpClient`.',
    ],
    quizSize: 5,
  },
]
