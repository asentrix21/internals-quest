## The idea

A **ring buffer** (circular buffer) is a fixed-size array used as a queue. Instead of shifting elements when you remove from the front, you move two indices around the array and wrap them with modulo:

- `head`: the slot of the oldest item, the next one to read.
- `tail`: the next free slot to write.
- Advance either one with `i = (i + 1) % capacity`.

```text
capacity 5, after offer A B C D, poll, poll, offer E F

 index:  0   1   2   3   4
       [ F | . | C | D | E ]
             ^   ^
          tail   head          size = 4, reads go C D E F
```

Both operations are O(1), the memory is allocated once, and nothing is ever copied.

**Full or empty?** When `head == tail`, the buffer is either empty or completely full. Three standard fixes:

1. **Keep a count** (`size`). Empty is `size == 0`, full is `size == capacity`. The clearest option.
2. **Waste one slot**. Full is `(tail + 1) % capacity == head`, so a 4-slot array holds 3 items. No counter needed, popular when one thread writes and another reads.
3. **Monotonic counters**. Keep `head` and `tail` as ever-increasing `long` sequence numbers and compute the slot when you use them. `size = tail - head`, so empty and full are unambiguous.

**Power-of-two capacity** makes the slot calculation a mask: `slot = seq & (capacity - 1)`, which is cheaper than `%` and works for counters that never wrap back to 0. The LMAX Disruptor and many kernel and network-card rings use exactly this.

Where you meet them:

- `ArrayBlockingQueue` is a ring buffer with a lock and two conditions: a bounded producer-consumer queue.
- `ArrayDeque` is a circular array that doubles when full, so it is growable rather than fixed.
- Logging and tracing keep the last N events in memory and overwrite the oldest (flight recorders, `dmesg`).
- Audio and video streaming, network packet rings, and moving averages over the last k values.

## Spot it in a problem

- "Fixed capacity", "bounded queue", "last N items", "circular queue".
- "When full, overwrite the oldest" or "when full, reject or block".
- "Moving average of the last k values", "rate of events in the last 60 seconds".
- One producer and one consumer exchanging data with no allocation.

## The template

```java
class RingBuffer<T> {
    private final Object[] items;
    private int head = 0;                       // oldest item
    private int size = 0;                       // tail = (head + size) % capacity

    RingBuffer(int capacity) { items = new Object[capacity]; }

    boolean offer(T item) {
        if (size == items.length) return false;              // full: reject
        items[(head + size) % items.length] = item;
        size++;
        return true;
    }

    @SuppressWarnings("unchecked")
    T poll() {
        if (size == 0) return null;                          // empty
        T item = (T) items[head];
        items[head] = null;                                  // let the GC reclaim it
        head = (head + 1) % items.length;
        size--;
        return item;
    }
}
```

To overwrite instead of reject, when full write at `head` and advance `head` by one.

## Worked example

**Design Circular Queue.** Implement `MyCircularQueue(k)` with `enQueue`, `deQueue`, `Front`, `Rear`, `isEmpty` and `isFull`. `Front` and `Rear` return -1 when empty.

Reasoning:

1. Store `head` and `size`; derive the tail. That sidesteps the full-versus-empty ambiguity.
2. `enQueue` writes at `(head + size) % k`; `deQueue` moves `head` forward.
3. `Rear` is the last written slot: `(head + size - 1) % k`. Because `size ≥ 1` here, the sum is never negative, unlike `(tail - 1) % k` when `tail` is 0.

```java
class MyCircularQueue {
    private final int[] items;
    private int head = 0;
    private int size = 0;

    public MyCircularQueue(int k) { items = new int[k]; }

    public boolean enQueue(int value) {
        if (isFull()) return false;
        items[(head + size) % items.length] = value;
        size++;
        return true;
    }

    public boolean deQueue() {
        if (isEmpty()) return false;
        head = (head + 1) % items.length;
        size--;
        return true;
    }

    public int Front() { return isEmpty() ? -1 : items[head]; }

    public int Rear() { return isEmpty() ? -1 : items[(head + size - 1) % items.length]; }

    public boolean isEmpty() { return size == 0; }

    public boolean isFull() { return size == items.length; }
}
```

With k = 3: enqueue 1, 2, 3, then `deQueue`, then enqueue 4. The array is `[4, 2, 3]`, `head` is 1, `Front()` is 2 and `Rear()` is 4.

## Complexity

| Operation | Ring buffer | `ArrayList` as a queue | `LinkedList` as a queue |
|---|---|---|---|
| offer | O(1) | O(1) amortised | O(1), one allocation |
| poll | O(1) | O(n), `remove(0)` shifts | O(1) |
| Memory | fixed, one array | grows | one node object per item |

- Indices move instead of data, so nothing is shifted or copied.
- The array is contiguous, which is friendly to CPU caches and creates no garbage per item.

## Common mistakes

- Computing the previous slot as `(tail - 1) % capacity`. In Java, `-1 % 5` is `-1`, so the index is out of bounds. Use `(tail - 1 + capacity) % capacity`.
- Treating `head == tail` as "empty" with no count or spare slot, so a full buffer looks empty.
- Using `seq & (capacity - 1)` when the capacity is not a power of two. With capacity 10 the mask is `1001` in binary, and most slots are never used.
- Forgetting to null out polled slots in an object buffer, which keeps garbage reachable.
- Letting `int` sequence counters overflow. Use `long` counters, or wrap with modulo.

## Interview tips

- Say up front how you tell full from empty; it is the question the interviewer is waiting for.
- Ask what should happen when full: reject (`offer` returns false), block (backpressure, as `ArrayBlockingQueue.put` does), or overwrite (logs, metrics).
- If concurrency comes up, explain the single-producer single-consumer case: each index has one writer, so it needs only memory visibility, not locks.
- Mention why the Disruptor uses power-of-two sizes and `long` sequence numbers.

## Practise it

There are no ring buffer problems in the tracker list. On LeetCode (not in the tracker list):

- **Design Circular Queue**: the worked example.
- **Design Circular Deque**: both ends move; practise wrapping backwards safely.
- **Moving Average from Data Stream**: a ring of size k plus a running sum (Premium; NeetCode has a free version).
