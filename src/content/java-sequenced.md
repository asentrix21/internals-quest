## The idea

Before JDK 21, "give me the first and last element" had a different spelling for every collection: `list.get(0)` and `list.get(list.size() - 1)`, `deque.peekFirst()`, `sortedSet.first()`, and for a `LinkedHashSet` there was no way to get the last element without iterating all of it. JDK 21 (JEP 431) added three interfaces that name the shared idea: **a collection with a defined encounter order**.

```text
SequencedCollection<E>   addFirst addLast getFirst getLast removeFirst removeLast reversed
 ├─ List<E>              ArrayList, LinkedList, List.of(...)
 ├─ Deque<E>             ArrayDeque, LinkedList
 └─ SequencedSet<E>      LinkedHashSet, and SortedSet/NavigableSet (TreeSet)

SequencedMap<K,V>        firstEntry lastEntry pollFirstEntry pollLastEntry
                         putFirst putLast sequencedKeySet/Values/EntrySet reversed
 ├─ LinkedHashMap
 └─ SortedMap/NavigableMap (TreeMap)
```

`HashSet` and `HashMap` are **not** sequenced: they have no meaningful order, so they don't get these methods.

The rest of this level covers smaller APIs from JDK 11 to 21 that remove boilerplate you would otherwise write by hand.

## How it works inside

The JDK added these methods to existing interfaces as **default methods** (see the classes level), so every existing `List` implementation got them for free. `List.getFirst()` is a default that throws `NoSuchElementException` when the list is empty and otherwise returns `get(0)`. Classes such as `ArrayList` and `LinkedHashMap` then override them with direct versions.

**`reversed()` returns a view, not a copy.** It costs O(1). Reads and writes go through to the original, so adding to the original shows up in the reversed view, and `reversed().addFirst(x)` appends to the original. On an unmodifiable list the view is unmodifiable too.

**Sorted collections can't honour position.** `TreeSet.addFirst(x)` throws `UnsupportedOperationException`, because the comparator decides where `x` goes. `getFirst()`, `getLast()` and `reversed()` work fine.

**`LinkedHashMap.putFirst(k, v)`** inserts or moves the key to the front. `LinkedHashMap` keeps a doubly linked list through its entries, so `firstEntry`, `lastEntry`, `pollFirstEntry` and moving an entry are all O(1).

**Static type matters.** These methods live on the new interfaces. If you declare `Set<String> recent = new LinkedHashSet<>()`, then `recent.getFirst()` doesn't compile, because `Set` isn't sequenced. Declare the variable as `SequencedSet<String>`.

Other APIs worth knowing, all final in JDK 21:

| API | Since | What it does |
|---|---|---|
| `strip()`, `isBlank()`, `lines()`, `repeat(n)` | 11 | Unicode-aware trim, whitespace check, line stream, repetition |
| `java.net.http.HttpClient` | 11 | HTTP/1.1 and HTTP/2 client, sync and async |
| text blocks `"""` | 15 | Multi-line strings; common indent is stripped |
| `Stream.toList()` | 16 | Unmodifiable list, allows nulls |
| `String.formatted(...)` | 15 | `"id=%d".formatted(id)` |

`strip()` removes any Unicode whitespace (`Character.isWhitespace`); the old `trim()` removes only characters up to `' '`, so a non-breaking or em space survives `trim()`.

## Code you will write

```java
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.*;

public class Main {
    record Event(String id, String type) { }

    public static void main(String[] args) {
        // Recent items, newest first, no duplicates.
        SequencedSet<String> recent = new LinkedHashSet<>();
        for (String sku : List.of("a", "b", "c", "a")) {
            recent.remove(sku);
            recent.addFirst(sku);
        }
        System.out.println(recent + " newest=" + recent.getFirst() + " oldest=" + recent.getLast());

        // Insertion-ordered queue of jobs: pop the oldest in O(1).
        var jobs = new LinkedHashMap<String, Integer>();
        jobs.put("job-1", 3);
        jobs.put("job-2", 1);
        jobs.putFirst("urgent", 9);
        System.out.println(jobs.pollFirstEntry() + " then " + jobs.firstEntry());

        List<Event> events = List.of(new Event("e1", "login"), new Event("e2", "pay"));
        List<String> ids = events.stream().map(Event::id).toList();   // unmodifiable
        System.out.println(ids.reversed());

        String body = """
            {"user": "%s", "active": %b}
            """.formatted("ana", true);
        System.out.print(body);
        System.out.println("   ".isBlank() + " " + "-".repeat(5));

        // Built-in HTTP client; build the request without sending it here.
        HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(2)).build();
        HttpRequest req = HttpRequest.newBuilder(URI.create("https://example.com/api/orders"))
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(body))
            .build();
        System.out.println(req.method() + " " + req.uri());
        // client.sendAsync(req, HttpResponse.BodyHandlers.ofString()).thenApply(HttpResponse::body);
    }
}
```

## Coming from Rails

- Ruby's `first`, `last` and `reverse` work on every `Array`, and `Hash` keeps insertion order. JDK 21 finally gives Java the same vocabulary, but only on ordered types.
- Ruby's `reverse` returns a new array; Java's `reversed()` returns a live view. `reverse_each` is the closer analogy.
- `strip`, `blank?` (from ActiveSupport), `lines` and `*` map to `strip()`, `isBlank()`, `lines()` and `repeat(n)`. `isBlank()` is only about whitespace; it is not `nil`-safe like `blank?`.
- Heredocs with `<<~` map to text blocks: both strip the common indent.
- `Net::HTTP` or Faraday map to `HttpClient`; `sendAsync` returns a `CompletableFuture`, closer to a promise than a blocking call.

## Gotchas

- **Declared type hides the methods.** `Set<String> s = new LinkedHashSet<>(); s.getFirst()` fails to compile. Declare `SequencedSet` or `SequencedMap`.
- **`getFirst()` on empty throws.** It throws `NoSuchElementException`, not `null`. Check `isEmpty()` first, or use `peekFirst()` on a `Deque`.
- **`reversed()` is live.** Store it and the original changes later, the view changes too. Copy with `List.copyOf(list.reversed())` for a snapshot.
- **`Stream.toList()` is unmodifiable.** Adding to it throws `UnsupportedOperationException`. Use `collect(Collectors.toCollection(ArrayList::new))` if you need to mutate.
- **`addFirst` on sorted sets throws.** `TreeSet` decides order by comparator. Use `add`.
- **`trim()` vs `strip()`.** User input with Unicode spaces survives `trim()`. Prefer `strip()` for new code.

## Interview questions

- **Why add `SequencedCollection` instead of putting `getFirst` on `Collection`?** Not every collection has an order; `HashSet` has no meaningful first element. The new interface types the idea of encounter order so the compiler can tell you which types support it.
- **How could the JDK add methods to `List` without breaking every implementation?** Default methods on the interface. Implementations inherit the default and may override it for speed.
- **What does `list.reversed()` cost?** O(1): it returns a view that maps indexes back to the original. It copies nothing, and writes go through.
- **`Stream.toList()` vs `Collectors.toList()`?** `toList()` returns an unmodifiable list and accepts nulls. `Collectors.toList()` makes no promise about mutability; in practice it returns an `ArrayList`.
- **How do you build an LRU-style "most recent first" list in Java 21?** A `LinkedHashSet` declared as `SequencedSet`: remove the item, then `addFirst`, and `removeLast` when over capacity. All O(1).

## Try it

In `jshell`:

```java
var list = new ArrayList<>(List.of(1, 2, 3));
var rev = list.reversed();
list.add(4);
rev
rev.addFirst(9);
list
new TreeSet<>(List.of(3, 1, 2)).reversed()
```

Observe `[4, 3, 2, 1]`, then `[1, 2, 3, 4, 9]` (adding first to the reversed view appended to the original), then `[3, 2, 1]`. Finally run `new TreeSet<>(List.of(1)).addFirst(0)` and see `UnsupportedOperationException`.
