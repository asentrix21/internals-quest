import type { Level } from '../../types.ts'

export const levels: Level[] = [
  {
    id: 'java-classes',
    track: 'java',
    module: 'java-oop',
    title: 'Classes, interfaces & abstract classes',
    blurb: 'Pick the right kind of type and predict what compiles',
    lesson: [
      'A class extends **one** class but implements **many** interfaces: Java shares contracts and behaviour freely, never fields.',
      '- **Interface**: a capability. `default` methods add behaviour; `static` methods are not inherited; fields are `public static final`.',
      '- **Abstract class**: shared state, a constructor, or a template method with abstract steps.',
      '- Access ladder: `private` < package-private (no modifier) < `protected` (package + subclasses) < `public`.',
      '- A non-static **inner** class needs an outer instance and keeps it alive. Prefer `static` nested classes.',
    ],
    quizSize: 5,
  },
  {
    id: 'java-dispatch',
    track: 'java',
    module: 'java-oop',
    title: 'Inheritance & dynamic dispatch',
    blurb: 'Know which method runs: chosen by javac or by the JVM',
    lesson: [
      'Two decisions: javac picks the **overload** from static types; the JVM picks the **override** from the receiver’s runtime class.',
      '- `invokevirtual` looks up the receiver class’s vtable. `static`, `private` and `super.m()` calls are bound at compile time.',
      '- Static methods are **hidden**, not overridden. Fields are never dispatched: `x.field` uses the declared type.',
      '- `final` blocks overriding; covariant returns work through a javac **bridge method**.',
      '- Never call overridable methods from a constructor. Prefer composition to extending classes you don’t own.',
    ],
    quizSize: 5,
  },
  {
    id: 'java-object-contracts',
    track: 'java',
    module: 'java-oop',
    title: 'equals, hashCode & toString contracts',
    blurb: 'Write equals that collections can trust, and spot the ones they can’t',
    lesson: [
      '`equals` must be reflexive, **symmetric**, transitive, consistent and false for null; equal objects need equal `hashCode`s.',
      '- Adding a field in a subclass breaks symmetry with `instanceof`. Make value classes `final` or use records.',
      '- `getClass()` equality is symmetric but rejects subclasses and framework proxies.',
      '- Records compare every component; arrays by reference, doubles via `Double.compare`.',
      '- `TreeSet`/`TreeMap` use only `compareTo`. Keep it consistent with `equals`. Basics: see the java-equality level.',
    ],
    quizSize: 5,
  },
  {
    id: 'java-immutability',
    track: 'java',
    module: 'java-oop',
    title: 'Immutability & defensive copies',
    blurb: 'Build objects nobody can change, and know when final is not enough',
    lesson: [
      '`final` stops reassignment of a variable, not mutation of the object it points to.',
      '- Immutable class: `private final` fields, can’t be subclassed, no setters, **defensive copies** in and out.',
      '- `Collections.unmodifiableList` is a live **view**; `List.copyOf` is a snapshot; both reject `add`.',
      '- Records are shallowly immutable: copy list components in the compact constructor.',
      '- Final fields are safely visible to all threads after construction, so immutable objects need no locks.',
    ],
    quizSize: 5,
  },
]
