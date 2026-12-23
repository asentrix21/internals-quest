import type { Question } from '../../types.ts'

// Quiz questions for java-concurrency, keyed by level id. Loaded on demand (see ../quizzes.ts).
export const quiz: Record<string, Question[]> = {
  'java-jmm': [
    {
      q: 'What does this print?',
      code: `static int x = 0;

public static void main(String[] args) throws Exception {
    x = 1;
    Thread t = new Thread(() -> x = x + 10);
    t.start();
    t.join();
    System.out.println(x);
}`,
      options: ['`1` or `11`, depending on timing', '`10`', '`11`, every time', 'It doesn’t compile: `x` is not final'],
      answer: 2,
      explain: '`start()` happens-before everything in `t`, so `t` sees `x = 1`; everything in `t` happens-before `join()` returns, so `main` sees 11. Static fields don’t need to be effectively final.',
    },
    {
      q: 'Does this compile?',
      code: `public static void main(String[] args) {
    int count = 0;
    Thread t = new Thread(() -> count++);
    t.start();
}`,
      options: [
        'Yes, and `count` is shared between the threads',
        'No: a lambda can only capture effectively final local variables',
        'Yes, but each thread gets its own copy of `count`',
        'No: `Thread` has no constructor taking a lambda',
      ],
      answer: 1,
      explain: 'Locals live on one thread’s stack and lambdas capture a copy, so Java forbids capturing a variable that changes. Shared state must live in a field or an object such as an `AtomicInteger`.',
    },
    {
      q: '`data` is a plain `int`, `ready` is `volatile boolean`, both start at 0/false. Thread A runs `data = 42; ready = true;`. Thread B runs `if (ready) System.out.println(data);`. What can B print?',
      options: ['Nothing, `0` or `42`', 'Always `42`', 'Nothing, or `42`', 'Always `0`'],
      answer: 2,
      explain: 'If B reads `ready == true`, the volatile write happens-before that read and, by program order and transitivity, so does `data = 42`. B may also run first and print nothing.',
    },
    {
      q: 'Same as before, but `ready` is a **plain** `boolean`. What does the Java Memory Model allow B to print?',
      code: `// Thread A               // Thread B
data = 42;                  if (ready)
ready = true;                   System.out.println(data);`,
      options: ['Nothing, or `42`', 'Always `42`', 'Only `0`', 'Nothing, `0` or `42`'],
      answer: 3,
      explain: 'With no happens-before edge, the two writes may be reordered or seen out of order, so B can see `ready == true` and still read `data == 0`. x86 rarely shows it; the spec allows it.',
    },
    {
      q: 'What is the bug?',
      code: `class Counter {
    private int n;
    synchronized void inc() { n++; }
    int get() { return n; }
}`,
      options: [
        '`inc()` is not atomic even with `synchronized`',
        '`synchronized` on an instance method locks the class, not the object',
        '`get()` takes no lock, so it has no happens-before edge with `inc()` and may return a stale value',
        'An `int` field can’t be read while another thread holds the lock',
      ],
      answer: 2,
      explain: 'Visibility needs both sides to use the same lock (or `volatile`). Make `get()` `synchronized` too, or use an `AtomicInteger`.',
    },
    {
      q: 'What is the bug in this lazy singleton?',
      code: `private static Config instance;

static Config get() {
    if (instance == null) {
        synchronized (Config.class) {
            if (instance == null) instance = new Config(load());
        }
    }
    return instance;
}`,
      options: [
        'Two threads can both create a `Config`',
        'The second `null` check is dead code',
        'A thread can see a non-null `instance` whose fields are not yet initialized',
        'It deadlocks if two threads call `get()` at once',
      ],
      answer: 2,
      explain: 'The reference assignment can become visible before the constructor’s writes. The first check runs outside the lock, so make `instance` `volatile` to forbid that reordering.',
    },
    {
      q: 'A worker loops `while (!stopRequested) process();`. Another thread sets `stopRequested = true` and the worker never stops. `stopRequested` is a plain `boolean`. Why?',
      options: [
        'Boolean writes are not atomic in Java',
        'The setter thread must call `notify()` after writing',
        'The worker must call `Thread.yield()` to see the write',
        'The JIT may hoist the read out of the loop, since nothing in the thread changes it',
      ],
      answer: 3,
      explain: 'Without a happens-before edge the compiler may treat the field as loop-invariant. Declaring it `volatile` forces a fresh read on every iteration.',
    },
    {
      q: 'What does the JMM promise about `final` fields?',
      options: [
        'Final fields are stored in a special read-only memory region',
        'Objects with final fields are copied to each thread’s cache',
        'Reading a final field takes the object’s monitor',
        'Once the constructor finishes without leaking `this`, any thread that sees the reference sees the final fields initialized',
      ],
      answer: 3,
      explain: 'The JIT inserts a barrier at the end of the constructor (the “freeze”). That is why properly built immutable objects are safe to share without locks.',
    },
    {
      q: 'Which statement about happens-before is true?',
      options: [
        'If X happens-before Y, Y is guaranteed to see X’s writes and X appears ordered before Y',
        'It means the first action ran earlier in wall-clock time',
        'It only applies to `volatile` fields',
        'It is enforced by the operating system scheduler',
      ],
      answer: 0,
      explain: 'Happens-before is a visibility and ordering guarantee, not a timing claim. Actions with no hb relation can be seen in either order.',
    },
    {
      q: 'You need a lazily initialized, expensive, application-wide singleton. Which approach is simplest and correct?',
      options: [
        'A plain `static` field with a `null` check',
        'A `synchronized` block around the field read in every caller',
        'A `ThreadLocal` holding the instance',
        'A private static nested holder class with a `static final` field',
      ],
      answer: 3,
      explain: 'The JVM initializes `Holder` on first use, exactly once, under the class-initialization lock, and that initialization happens-before every read. No `volatile` or explicit locking needed.',
    },
    {
      q: 'Many request threads read a rate-limit config; an admin thread replaces it a few times a day. What fits best?',
      options: [
        'A `volatile` field holding an immutable record, replaced as a whole',
        'A mutable `HashMap` of settings updated in place',
        'A plain static field updated inside `synchronized`',
        'A `ThreadLocal` copy per request thread',
      ],
      answer: 0,
      explain: 'Readers pay one volatile read and always see a complete, consistent snapshot. Updating a mutable map in place lets readers see half-applied changes; a plain field read outside the lock has no visibility guarantee.',
    },
    {
      q: 'A worker thread fills a plain `ArrayList`. Afterwards `main` reads it. What guarantees `main` sees every element?',
      options: [
        'Call `t.join()` before reading',
        'Call `Thread.sleep(1000)` before reading',
        'Wrap it with `Collections.unmodifiableList` before reading',
        'Declare the local variable holding the list `final`',
      ],
      answer: 0,
      explain: 'Every action in a thread happens-before another thread returns from `join()` on it. Sleeping creates no hb edge, however long you wait.',
    },
    {
      q: 'Why does the JMM allow the compiler and CPU to reorder memory operations at all?',
      options: [
        'To make single-threaded programs behave differently on each run',
        'Because the JVM can’t control the order of bytecode instructions',
        'It is a bug in early JVMs kept for backward compatibility',
        'Reordering, caching in registers and store buffers are key optimizations; the JMM keeps them legal except where you ask for ordering',
      ],
      answer: 3,
      explain: 'Single-threaded code can’t observe the reordering, so it is free speed. You pay for ordering only at `volatile`, locks and other sync points.',
    },
    {
      q: 'Why do many teams prefer the holder-class idiom over double-checked locking with `volatile`?',
      options: [
        'Both are correct, but the holder idiom has no locking code to get wrong and no volatile read on each call',
        'Double-checked locking with `volatile` is still broken on Java 21',
        'The holder idiom also works for per-instance fields',
        'The holder idiom allows the instance to be replaced later',
      ],
      answer: 0,
      explain: 'Since Java 5, `volatile` DCL is correct. The holder idiom relies on class initialization, which the JVM already makes lazy and thread-safe, so there is less to get wrong. It only works for static singletons.',
    },
    {
      q: 'One thread writes a plain (non-volatile) `long` field while another reads it. What does the Java Language Specification permit the reader to see?',
      options: [
        'Only the old value or the new value',
        'A torn value: 32 bits from one write and 32 bits from another',
        'Always the new value, because `long` writes are atomic',
        'An exception, because the access is racy',
      ],
      answer: 1,
      explain: 'JLS 17.7 lets non-volatile 64-bit writes be split in two. Most 64-bit JVMs don’t tear, but only `volatile long` or `AtomicLong` guarantee it.',
    },
  ],
  'java-volatile': [
    {
      q: 'What does this print?',
      code: `var a = new AtomicInteger(5);
int x = a.getAndIncrement();
int y = a.incrementAndGet();
System.out.println(x + " " + y + " " + a.get());`,
      options: ['`5 7 7`', '`6 7 7`', '`5 6 7`', '`6 6 6`'],
      answer: 0,
      explain: '`getAndIncrement` returns the old value (5) and leaves 6; `incrementAndGet` returns the new value (7).',
    },
    {
      q: 'What does this print?',
      code: `var a = new AtomicInteger(10);
boolean first = a.compareAndSet(10, 20);
boolean second = a.compareAndSet(10, 30);
System.out.println(first + " " + second + " " + a.get());`,
      options: ['`true false 20`', '`true true 30`', '`false false 10`', '`true false 30`'],
      answer: 0,
      explain: 'The first CAS sees 10 and writes 20. The second expects 10 but finds 20, so it fails and changes nothing.',
    },
    {
      q: 'What does this print?',
      code: `var ref = new AtomicReference<>(new String("on"));
boolean ok = ref.compareAndSet("on", "off");
System.out.println(ok + " " + ref.get());`,
      options: ['`true off`', '`true on`', '`false on`', '`false off`'],
      answer: 2,
      explain: '`AtomicReference.compareAndSet` compares references with `==`, not `equals`. `new String("on")` is a different object from the literal `"on"`, so the CAS fails.',
    },
    {
      q: 'What does this print?',
      code: `var adder = new LongAdder();
adder.add(5);
adder.increment();
long s = adder.sumThenReset();
adder.add(2);
System.out.println(s + " " + adder.sum());`,
      options: ['`6 8`', '`5 2`', '`0 2`', '`6 2`'],
      answer: 3,
      explain: '`sumThenReset` returns the total so far (6) and zeroes the base and every cell; then 2 is added.',
    },
    {
      q: 'Eight threads each call `recordHit()` 100,000 times. What is wrong?',
      code: `private volatile int hits;

void recordHit() {
    hits++;
}`,
      options: [
        '`volatile` fields can’t be incremented',
        'Readers can’t see `hits` because it is private',
        'Nothing: `volatile` makes the increment atomic',
        '`hits++` is read, add, write; `volatile` doesn’t make that atomic, so updates are lost',
      ],
      answer: 3,
      explain: 'Two threads can read the same value and both write value + 1. A run with 8 threads typically ends far below 800,000. Use `AtomicInteger` or `LongAdder`.',
    },
    {
      q: 'This should cap concurrent jobs at 10. Many threads call it at once. What goes wrong?',
      code: `private final AtomicInteger active = new AtomicInteger();

boolean tryAcquire() {
    if (active.get() < 10) {
        active.incrementAndGet();
        return true;
    }
    return false;
}`,
      options: [
        '`incrementAndGet` can lose updates under contention',
        '`get()` returns a cached value and is never updated',
        'Several threads can see 9 and all increment, so `active` can exceed 10',
        'It deadlocks when `active` reaches 10',
      ],
      answer: 2,
      explain: 'Each call is atomic but the check and the increment are separate. Put the check inside a CAS loop (`compareAndSet(cur, cur + 1)` only if `cur < 10`), or use a `Semaphore`.',
    },
    {
      q: 'What is wrong with this under contention?',
      code: `balance.updateAndGet(b -> {
    auditLog.write("debit 10 from " + b);
    return b - 10;
});`,
      options: [
        'The lambda can run more than once when the CAS fails, so the audit log gets duplicate or wrong entries',
        '`updateAndGet` holds a lock while the log is written',
        'The lambda runs on a different thread from the caller',
        'The returned value is the old balance, not the new one',
      ],
      answer: 0,
      explain: '`updateAndGet` retries the function until its CAS wins. Keep the function pure and do side effects after it returns.',
    },
    {
      q: 'What does a compare-and-swap (CAS) instruction do?',
      options: [
        'Locks the cache line until the thread calls `unlock`',
        'Swaps the values of two memory locations',
        'Atomically writes a new value only if the location still holds the expected value, and reports success',
        'Compares two values and blocks the thread if they differ',
      ],
      answer: 2,
      explain: 'It is one hardware instruction (`lock cmpxchg` on x86). Atomic classes build lock-free retry loops on top of it.',
    },
    {
      q: 'How does `LongAdder` stay fast when 32 threads increment it at once?',
      options: [
        'It takes a lock but releases it faster than `AtomicLong`',
        'Threads that collide on the base value are spread across separate cells; `sum()` adds them up',
        'It batches increments and applies them every few milliseconds',
        'It uses `volatile` without CAS',
      ],
      answer: 1,
      explain: 'Separate cells (padded to avoid sharing a cache line) mean threads stop fighting over one memory location. The cost is a slower, non-atomic `sum()`.',
    },
    {
      q: 'In a lock-free stack, thread 1 reads top = A, pauses; thread 2 pops A, pops B, pushes A back. Thread 1’s CAS from A succeeds. What is this called?',
      options: ['The ABA problem', 'A lost update', 'False sharing', 'Priority inversion'],
      answer: 0,
      explain: 'CAS saw A both times and couldn’t tell the stack changed underneath it. A version stamp (`AtomicStampedReference`) makes the CAS fail.',
    },
    {
      q: 'What is `VarHandle` (Java 9) mainly for?',
      options: [
        'Declaring variables whose type is inferred at runtime',
        'Reflection on private methods',
        'Replacing `volatile` with a faster keyword',
        'Atomic and memory-ordered access (CAS, acquire/release) to ordinary fields and array elements without wrapper objects',
      ],
      answer: 3,
      explain: 'The atomic classes and `ConcurrentHashMap` use it internally. Application code rarely needs it.',
    },
    {
      q: 'A request counter is incremented on every request and read by a metrics scrape every 15 seconds. Which type fits best?',
      options: ['`LongAdder`', '`AtomicLong`', '`volatile long`', '`long` inside `synchronized`'],
      answer: 0,
      explain: 'Write-heavy and rarely read is exactly what `LongAdder` is for. `volatile long` loses updates; `AtomicLong` and locks work but contend under load.',
    },
    {
      q: 'You need unique, increasing order ids generated across many threads in one JVM. Which fits?',
      options: [
        '`LongAdder.increment()` then `sum()`',
        'A `volatile long` with `++`',
        '`System.nanoTime()`',
        '`AtomicLong.incrementAndGet()`',
      ],
      answer: 3,
      explain: 'Each call returns a distinct value atomically. `LongAdder` can’t return the value of your own increment, and `nanoTime` can repeat.',
    },
    {
      q: 'You are writing a lock-free stack that recycles node objects from a pool. What protects it from ABA?',
      options: [
        '`AtomicStampedReference` for the top pointer',
        '`AtomicReference` for the top pointer',
        'A `volatile` top pointer',
        '`LongAdder` for the size',
      ],
      answer: 0,
      explain: 'The stamp is incremented on every change, so a recycled node with the same reference but a new stamp fails the CAS.',
    },
    {
      q: 'A `shuttingDown` flag is written once and read on every request. Why is `volatile boolean` a better fit than `synchronized` getters?',
      options: [
        'There is no compound action, so visibility is all you need, and a volatile read is much cheaper than taking a lock',
        '`synchronized` getters don’t guarantee visibility',
        '`volatile` makes the flag atomic, `synchronized` doesn’t',
        'Locks can’t be used on boolean fields',
      ],
      answer: 0,
      explain: 'A single write and many reads need only the visibility edge. `synchronized` would also be correct but serializes every reader.',
    },
  ],
  'java-executors': [
    {
      q: 'Each task sleeps for 500 ms. What does this print right after the loop?',
      code: `var pool = new ThreadPoolExecutor(2, 10, 60, TimeUnit.SECONDS,
        new LinkedBlockingQueue<>());
for (int i = 0; i < 20; i++) pool.execute(() -> sleep(500));
System.out.println(pool.getPoolSize());`,
      options: ['`10`', '`20`', '`2`', '`12`'],
      answer: 2,
      explain: 'Threads above core are created only when the queue refuses a task. An unbounded `LinkedBlockingQueue` never refuses, so the max of 10 is never used.',
    },
    {
      q: 'Each task sleeps for 500 ms. What does this print?',
      code: `var pool = new ThreadPoolExecutor(1, 2, 60, TimeUnit.SECONDS,
        new ArrayBlockingQueue<>(1));
int accepted = 0;
for (int i = 0; i < 4; i++) {
    try { pool.execute(() -> sleep(500)); accepted++; }
    catch (RejectedExecutionException e) { }
}
System.out.println(accepted);`,
      options: ['`2`', '`4`', '`3`', '`1`'],
      answer: 2,
      explain: 'Task 1 starts the core thread, task 2 fills the queue, task 3 starts the second (max) thread, task 4 is rejected by the default `AbortPolicy`.',
    },
    {
      q: 'What does this print?',
      code: `var pool = Executors.newSingleThreadExecutor();
Future<?> f = pool.submit(() -> { throw new IllegalStateException("boom"); });
try {
    f.get();
} catch (ExecutionException e) {
    System.out.println(e.getCause().getClass().getSimpleName());
}
pool.shutdown();`,
      options: [
        '`ExecutionException`',
        'A stack trace from the worker thread, then nothing',
        '`RuntimeException`',
        '`IllegalStateException`',
      ],
      answer: 3,
      explain: '`submit` catches the exception and stores it in the `Future`. `get()` rethrows it wrapped in an `ExecutionException`, whose cause is the original.',
    },
    {
      q: 'The first task sleeps 500 ms. What does the second task print?',
      code: `var pool = new ThreadPoolExecutor(1, 1, 0, TimeUnit.SECONDS,
        new SynchronousQueue<>(), new ThreadPoolExecutor.CallerRunsPolicy());
pool.execute(() -> sleep(500));
pool.execute(() -> System.out.println(Thread.currentThread().getName()));
pool.shutdown();`,
      options: ['`pool-1-thread-1`', '`pool-1-thread-2`', 'Nothing; the task is discarded', '`main`'],
      answer: 3,
      explain: 'The only worker is busy and a `SynchronousQueue` holds nothing, so the task is rejected and `CallerRunsPolicy` runs it on the submitting thread.',
    },
    {
      q: 'An API handler submits a report job per request. During a spike, latency climbs for minutes and then the service dies with `OutOfMemoryError`. Which line is the root cause?',
      code: `private final ExecutorService reports = Executors.newFixedThreadPool(8);

void onRequest(ReportRequest r) {
    reports.submit(() -> generate(r));
}`,
      options: [
        '8 threads is too few; the pool keeps creating threads until memory runs out',
        '`submit` leaks a `Future` per call even after the task finishes',
        'The lambda captures `r`, which can never be garbage collected',
        '`newFixedThreadPool` uses an unbounded queue, so tasks pile up in memory instead of being rejected',
      ],
      answer: 3,
      explain: 'The pool never grows beyond 8 threads, but its `LinkedBlockingQueue` grows without limit. Use a bounded queue and a rejection policy.',
    },
    {
      q: 'This program prints both lines. What happens next?',
      code: `public static void main(String[] args) {
    ExecutorService pool = Executors.newFixedThreadPool(4);
    pool.submit(() -> System.out.println("report sent"));
    System.out.println("main done");
}`,
      options: [
        'The JVM exits as soon as `main` returns',
        'The task is cancelled when `main` returns',
        'The JVM keeps running, because idle non-daemon worker threads stay alive',
        'The JVM exits after the keep-alive time',
      ],
      answer: 2,
      explain: 'Core threads of a fixed pool never time out and are non-daemon. Call `shutdown()`, or use try-with-resources on the executor (Java 19+).',
    },
    {
      q: 'Nightly cleanup jobs sometimes fail silently: no log line, no alert. What is the bug?',
      code: `void runAll(List<Job> jobs) {
    for (Job job : jobs) {
        pool.submit(() -> job.run());   // run() may throw
    }
}`,
      options: [
        'Exceptions thrown inside a `submit`ted task are stored in the returned `Future`, which nobody reads',
        '`submit` swallows exceptions only on platform threads',
        'The loop variable `job` is shared by every task',
        'The pool runs the jobs in reverse order',
      ],
      answer: 0,
      explain: 'With `execute` the uncaught exception would at least print. With `submit` you must call `get()`, or catch and log inside the task.',
    },
    {
      q: 'When does a `ThreadPoolExecutor` start a thread beyond `corePoolSize`?',
      options: [
        'Whenever all core threads are busy',
        'Only when the work queue rejects the task (it is full)',
        'When a task has waited longer than the keep-alive time',
        'Never; max is only a safety limit',
      ],
      answer: 1,
      explain: 'Core threads first, then the queue, then extra threads up to max. That is why an unbounded queue makes max irrelevant.',
    },
    {
      q: 'What is the difference between `shutdown()` and `shutdownNow()`?',
      options: [
        '`shutdown` stops new tasks and lets queued ones finish; `shutdownNow` interrupts running tasks and returns the queued ones unrun',
        '`shutdown` waits for tasks to finish; `shutdownNow` returns immediately but runs them anyway',
        '`shutdownNow` kills worker threads with `Thread.stop`',
        '`shutdown` discards the queue; `shutdownNow` keeps it',
      ],
      answer: 0,
      explain: 'Neither blocks. Follow `shutdown` with `awaitTermination`, and fall back to `shutdownNow` if it times out. Interrupts only stop tasks that respond to them.',
    },
    {
      q: 'A `scheduleAtFixedRate` task throws an exception on its second run. What happens?',
      options: [
        'The exception is logged and the schedule continues',
        'The scheduler thread dies and a new one replaces it',
        'No further runs happen, and nothing is logged unless you check the returned future',
        'The task is retried immediately',
      ],
      answer: 2,
      explain: 'The javadoc says subsequent executions are suppressed if any run throws. Wrap the body in try/catch for a schedule that must keep running.',
    },
    {
      q: 'A Kafka consumer submits work faster than the pool processes it. You want producers to slow down instead of dropping work or growing memory. Which rejection policy?',
      options: ['`DiscardOldestPolicy`', '`CallerRunsPolicy`', '`AbortPolicy` with an unbounded queue', '`DiscardPolicy`'],
      answer: 1,
      explain: 'When the bounded queue is full, the submitting thread runs the task itself, so it can’t submit more until it finishes. That is natural backpressure.',
    },
    {
      q: 'An 8-core service resizes images in memory (pure CPU work). Roughly how many threads should the pool have?',
      options: ['About 80', 'About 8', 'About 2', 'One per image'],
      answer: 1,
      explain: 'CPU-bound work can’t run faster than the cores allow; more threads only add context switching and memory. I/O-bound work is where you go higher.',
    },
    {
      q: 'Payment calls and slow PDF exports share one pool. A burst of exports leaves no threads for payments. Best fix?',
      options: [
        'Double the size of the shared pool',
        'Switch the shared pool to an unbounded queue',
        'Give the payment tasks a higher `Thread` priority',
        'Give each workload its own bounded pool (a bulkhead)',
      ],
      answer: 3,
      explain: 'Separate pools stop one slow dependency from exhausting threads for another. A bigger shared pool only moves the point at which exports win.',
    },
    {
      q: 'Why do production teams build `ThreadPoolExecutor` directly instead of calling `Executors.newFixedThreadPool`?',
      options: [
        'The factory methods are deprecated in Java 21',
        'To choose a bounded queue, a rejection policy and named threads, which the factory methods don’t expose',
        '`newFixedThreadPool` doesn’t reuse threads',
        'Direct construction makes tasks run faster',
      ],
      answer: 1,
      explain: 'The factory hard-codes an unbounded queue and default names. Making overload visible (rejections) beats hiding it in memory.',
    },
    {
      q: 'Why is an I/O-bound pool usually larger than the core count?',
      options: [
        'I/O threads run at a higher priority',
        'The JVM gives I/O threads extra cores',
        'Blocking calls finish faster with more threads',
        'Threads waiting on the network use no CPU, so more threads are needed to keep the cores busy',
      ],
      answer: 3,
      explain: 'A task that waits 90 ms for every 10 ms of CPU leaves the core idle 90% of the time; about cores × (1 + 90/10) threads fill that gap.',
    },
  ],
  'java-completablefuture': [
    {
      q: 'What does this print?',
      code: `var cf = CompletableFuture.completedFuture(3)
        .thenApply(x -> x * 2)
        .thenCombine(CompletableFuture.completedFuture(4), Integer::sum);
System.out.println(cf.join());`,
      options: ['`7`', '`24`', '`10`', '`14`'],
      answer: 2,
      explain: '3 × 2 = 6, then `thenCombine` sums it with 4.',
    },
    {
      q: 'What does this print?',
      code: `var cf = CompletableFuture
        .supplyAsync(() -> { if (true) throw new IllegalStateException("x"); return 1; })
        .thenApply(x -> x + 1)
        .exceptionally(ex -> -1)
        .thenApply(x -> x * 10);
System.out.println(cf.join());`,
      options: ['`-10`', '`-1`', '`20`', 'It throws `CompletionException`'],
      answer: 0,
      explain: 'The failure skips `x + 1`, `exceptionally` replaces it with -1, and the chain continues normally from there: -1 × 10.',
    },
    {
      q: 'What does this print?',
      code: `CompletableFuture.supplyAsync(() -> { throw new IllegalArgumentException("bad"); })
        .thenApply(x -> x)
        .exceptionally(ex -> {
            System.out.println(ex.getClass().getSimpleName());
            return null;
        })
        .join();`,
      options: ['`IllegalArgumentException`', '`CompletionException`', '`ExecutionException`', '`RuntimeException`'],
      answer: 1,
      explain: 'Exceptions that flow through dependent stages arrive wrapped in a `CompletionException`. Use `ex.getCause()` to get the `IllegalArgumentException`.',
    },
    {
      q: 'This runs in `main`. What does it print?',
      code: `var done = CompletableFuture.completedFuture("x");
done.thenApply(s -> Thread.currentThread().getName())
    .thenAccept(System.out::println);`,
      options: ['`ForkJoinPool.commonPool-worker-1`', 'Nothing; the callback never runs', '`main`', 'A random pool thread name'],
      answer: 2,
      explain: 'The source is already complete, so a non-`Async` callback runs immediately on the thread that attaches it.',
    },
    {
      q: '`pricing.quoteAsync(u)` returns `CompletableFuture<Quote>`. What is wrong with this line?',
      code: `CompletableFuture<User> user = loadUser(id);
CompletableFuture<Quote> q = user.thenApply(u -> pricing.quoteAsync(u));`,
      options: [
        'It compiles but blocks the caller until the quote arrives',
        'It doesn’t compile: `thenApply` gives `CompletableFuture<CompletableFuture<Quote>>`; use `thenCompose`',
        'It compiles but runs `quoteAsync` twice',
        '`thenApply` can’t take a method that returns a future, so it throws at runtime',
      ],
      answer: 1,
      explain: '`thenApply` wraps whatever the function returns. `thenCompose` flattens a function that already returns a future, like `flatMap`.',
    },
    {
      q: 'A batch job fetches 500 URLs like this. Parallel streams elsewhere in the app slow to a crawl while it runs. Why?',
      code: `List<CompletableFuture<String>> pages = urls.stream()
    .map(u -> CompletableFuture.supplyAsync(() -> httpGet(u)))
    .toList();`,
      options: [
        '`supplyAsync` creates 500 platform threads',
        'With no executor, every blocking `httpGet` runs on the small, JVM-wide common pool that parallel streams also use',
        '`toList()` blocks until every page is fetched',
        'The HTTP calls run one at a time on the caller’s thread',
      ],
      answer: 1,
      explain: 'The common pool has about cores − 1 threads. Blocking them starves everything else that shares it; pass a dedicated (or virtual-thread) executor.',
    },
    {
      q: 'Sometimes order emails are never sent, and nothing appears in the logs. What is the bug?',
      code: `void confirm(Order order) {
    CompletableFuture.runAsync(() -> mailer.send(order), mailPool)
        .thenRun(() -> log.info("sent {}", order.id()));
}`,
      options: [
        '`runAsync` ignores the executor argument',
        '`thenRun` runs before `send` finishes',
        'The lambda can’t capture `order`',
        'If `send` throws, `thenRun` is skipped and the exception stays inside a future nobody reads',
      ],
      answer: 3,
      explain: 'A failed stage skips dependent success stages. End the chain with `whenComplete` or `exceptionally` that logs the error.',
    },
    {
      q: 'Which thread runs the function passed to `thenApply` (not `thenApplyAsync`)?',
      options: [
        'Always a common-pool thread',
        'Always the thread that created the future',
        'The thread that completes the source future, or the calling thread if it is already complete',
        'A new thread created for each callback',
      ],
      answer: 2,
      explain: 'That makes non-`Async` callbacks cheap but unpredictable. Use the `Async` variant with an executor when it matters.',
    },
    {
      q: 'How many threads does `ForkJoinPool.commonPool()` have by default on an 8-core machine?',
      options: ['8', '7', '16', 'Unlimited; it grows on demand'],
      answer: 1,
      explain: 'Its parallelism is `availableProcessors() - 1`, because the calling thread is expected to help. It is shared by parallel streams and every `supplyAsync` without an executor.',
    },
    {
      q: '`CompletableFuture.allOf(a, b, c)` returns `CompletableFuture<Void>`. How do you get the three results?',
      options: [
        'Cast the `Void` result to a `List`',
        'Use `anyOf` instead, which returns all results',
        'Call `a.join()`, `b.join()`, `c.join()` inside a `thenApply` on the `allOf` future; they are all done there',
        'Call `allOf(...).get()`, which returns an array',
      ],
      answer: 2,
      explain: '`allOf` only signals completion. Inside its next stage every input is complete, so `join()` returns immediately.',
    },
    {
      q: 'You load a user, then call a pricing service that needs the user and returns a `CompletableFuture<Quote>`. Which method chains them?',
      options: ['`thenApply`', '`thenCombine`', '`thenCompose`', '`thenAccept`'],
      answer: 2,
      explain: 'The second step depends on the first and is itself async, which is exactly `thenCompose`.',
    },
    {
      q: 'You need a user and their loyalty points from two independent services, then merge them into one DTO. Which fits best?',
      options: [
        '`userCf.thenCompose(u -> pointsCf)`',
        '`userCf.thenCombine(pointsCf, Dto::new)`',
        '`userCf.join()` then `pointsCf.join()` on the request thread',
        '`CompletableFuture.anyOf(userCf, pointsCf)`',
      ],
      answer: 1,
      explain: '`thenCombine` waits for both and applies a two-argument function, without blocking a thread. `anyOf` gives only the first.',
    },
    {
      q: 'A recommendations call should give up after 300 ms and show an empty list instead of failing the page. Which API?',
      options: [
        '`orTimeout(300, MILLISECONDS)`',
        '`get(300, MILLISECONDS)` on the request thread',
        '`completeOnTimeout(List.of(), 300, MILLISECONDS)`',
        '`Thread.sleep(300)` then `getNow(List.of())`',
      ],
      answer: 2,
      explain: '`completeOnTimeout` supplies a default value. `orTimeout` would fail the future with `TimeoutException`, and `get` with a timeout blocks.',
    },
    {
      q: 'Why do many developers prefer `join()` over `get()` inside lambdas?',
      options: [
        '`join()` throws unchecked `CompletionException`; `get()` throws checked exceptions that lambdas can’t throw',
        '`join()` doesn’t block',
        '`get()` can’t be called on a completed future',
        '`join()` cancels the future if it fails',
      ],
      answer: 0,
      explain: 'Both block until done. `get()` forces you to handle `InterruptedException` and `ExecutionException` in places like `Function` bodies that don’t allow them.',
    },
    {
      q: 'A future with `orTimeout(1, SECONDS)` fails with `TimeoutException`. Why is the slow HTTP call still running?',
      options: [
        'The future is only a result holder; timing it out doesn’t interrupt the code that will complete it',
        '`orTimeout` waits for the call to finish before failing',
        'The HTTP client retries after a `TimeoutException`',
        'It isn’t; `orTimeout` interrupts the worker thread',
      ],
      answer: 0,
      explain: 'Even `cancel(true)` doesn’t interrupt the task for a `CompletableFuture`. Put a timeout on the client call itself.',
    },
  ],
  'java-chm': [
    {
      q: 'What does this print?',
      code: `var counts = new ConcurrentHashMap<String, Integer>();
for (String w : List.of("a", "b", "a", "c", "a")) {
    counts.merge(w, 1, Integer::sum);
}
System.out.println(counts.get("a") + " " + counts.getOrDefault("z", 0));`,
      options: ['`3 null`', '`1 0`', '`3 0`', '`5 0`'],
      answer: 2,
      explain: '`merge` inserts 1 for a new key and otherwise applies `Integer::sum`. `getOrDefault` returns 0 for the missing key.',
    },
    {
      q: 'What does this print?',
      code: `var m = new ConcurrentHashMap<String, String>();
try {
    m.put("k", null);
    System.out.println("stored");
} catch (NullPointerException e) {
    System.out.println("NPE");
}`,
      options: ['`stored`', 'It doesn’t compile', '`NPE`', '`IllegalArgumentException` is thrown'],
      answer: 2,
      explain: '`ConcurrentHashMap` rejects null keys and values at runtime with `NullPointerException`. The same call on `HashMap` would store it.',
    },
    {
      q: 'What does this print?',
      code: `var m = new ConcurrentHashMap<String, Integer>();
var calls = new AtomicInteger();
m.computeIfAbsent("k", k -> calls.incrementAndGet());
m.computeIfAbsent("k", k -> calls.incrementAndGet());
m.compute("k", (k, v) -> v + 10);
System.out.println(calls.get() + " " + m.get("k"));`,
      options: ['`2 12`', '`1 11`', '`2 11`', '`1 10`'],
      answer: 1,
      explain: 'The second `computeIfAbsent` finds the key and doesn’t call the function. `compute` then turns 1 into 11.',
    },
    {
      q: 'What does this print?',
      code: `var m = new ConcurrentHashMap<String, String>();
String v = m.computeIfAbsent("k", k -> null);
System.out.println(v + " " + m.containsKey("k"));`,
      options: ['`null true`', '`null false`', 'It throws `NullPointerException`', '`k true`'],
      answer: 1,
      explain: 'If the mapping function returns `null`, no mapping is recorded and `computeIfAbsent` returns `null`. Only `put` with a null value throws.',
    },
    {
      q: 'What does this print?',
      code: `var m = new ConcurrentHashMap<>(Map.of(1, "a", 2, "b", 3, "c"));
for (Integer k : m.keySet()) {
    if (k % 2 == 1) m.remove(k);
}
System.out.println(m);`,
      options: ['It throws `ConcurrentModificationException`', '`{2=b}`', '`{1=a, 2=b, 3=c}`', '`{2=b, 3=c}`'],
      answer: 1,
      explain: 'CHM iterators are weakly consistent and never throw `ConcurrentModificationException`, so removing during iteration is allowed.',
    },
    {
      q: 'Eight threads each run this 10,000 times for the same path. The final count is far below 80,000. Why?',
      code: `hits.put(path, hits.get(path) + 1);`,
      options: [
        '`get` and `put` are each atomic, but two threads can read the same value and both write value + 1',
        '`ConcurrentHashMap.put` drops writes under contention',
        'Integer boxing makes the values unequal',
        'The bin lock is released before `put` writes the value',
      ],
      answer: 0,
      explain: 'A sequence of thread-safe calls is not atomic. `hits.merge(path, 1, Integer::sum)` does the read-add-write as one step.',
    },
    {
      q: 'What is the bug?',
      code: `Session get(String id) {
    if (!sessions.containsKey(id)) {
        sessions.put(id, Session.create(id));
    }
    return sessions.get(id);
}`,
      options: [
        '`containsKey` takes a lock on the whole map',
        '`get` can return `null` because `put` is asynchronous',
        '`ConcurrentHashMap` doesn’t support `containsKey`',
        'Two threads can both see the id missing, so two sessions get created and one overwrites the other',
      ],
      answer: 3,
      explain: 'Check-then-act races even on a concurrent map. `sessions.computeIfAbsent(id, Session::create)` creates at most one per id.',
    },
    {
      q: 'Every price lookup goes through `cache.computeIfAbsent(sku, s -> pricingClient.fetch(s))`, where `fetch` is a 2-second HTTP call. Under load, some lookups of other, already-cached SKUs stall too. Why?',
      options: [
        'The mapping function runs while holding the bin lock, so other `computeIfAbsent` calls that land in the same bin wait for it',
        '`computeIfAbsent` locks the whole map while it runs',
        '`fetch` runs on the common pool and starves it',
        'Every `get` waits for all pending `computeIfAbsent` calls',
      ],
      answer: 0,
      explain: 'Keep mapping functions short. Store a `CompletableFuture` in the map and do the slow work outside the lock.',
    },
    {
      q: 'On JDK 21, what does `fib(20)` do with this memoized Fibonacci?',
      code: `static final Map<Integer, Long> memo = new ConcurrentHashMap<>();

static long fib(int n) {
    if (n < 2) return n;
    return memo.computeIfAbsent(n, k -> fib(k - 1) + fib(k - 2));
}`,
      options: [
        'Throws `IllegalStateException: Recursive update`',
        'Returns 6765',
        'Throws `ConcurrentModificationException`',
        'Runs forever',
      ],
      answer: 0,
      explain: 'The mapping function modifies the same map while its bin is reserved. CHM forbids that; compute the value outside `computeIfAbsent`, or use a plain `HashMap` on one thread.',
    },
    {
      q: 'What does `put` do when the target bin is empty?',
      options: [
        'Locks the segment that owns the bin',
        'Locks the whole table briefly',
        'Queues the insert for the next resize',
        'Inserts the node with a CAS on the table slot, taking no lock',
      ],
      answer: 3,
      explain: 'Only an occupied bin needs `synchronized` on its head node. Segments were the Java 7 design and are gone since Java 8.',
    },
    {
      q: 'Why does `ConcurrentHashMap` forbid `null` values?',
      options: [
        'Null values would break the hash function',
        'Null values can’t be stored in a `volatile` field',
        'Between `get` returning `null` and a `containsKey` check, another thread can change the map, so `null` must mean only “absent”',
        'It is a leftover from `Hashtable` with no real reason',
      ],
      answer: 2,
      explain: 'In a single-threaded `HashMap` you can disambiguate with `containsKey`. Concurrently you can’t, and CHM also uses `null` internally to mean “no value yet”.',
    },
    {
      q: 'How does CHM compute `size()` without a single hot counter?',
      options: [
        'It locks every bin and counts the nodes',
        'It reads one `AtomicLong` updated on every insert',
        'It sums a base count and an array of counter cells, so the result is an estimate while writers are active',
        'It returns the table capacity times the load factor',
      ],
      answer: 2,
      explain: 'The counting uses the same striping idea as `LongAdder`. Use `mappingCount()` for a `long`, and don’t base decisions on an exact size under load.',
    },
    {
      q: 'Many threads count events per user id. Which pattern is both atomic and cheap under contention?',
      options: [
        '`map.put(id, map.getOrDefault(id, 0L) + 1)`',
        '`synchronized (map) { map.put(id, map.get(id) + 1); }`',
        '`if (map.containsKey(id)) map.put(id, map.get(id) + 1)`',
        '`map.computeIfAbsent(id, k -> new LongAdder()).increment()`',
      ],
      answer: 3,
      explain: 'The adder is created once per key; after that increments are lock-free and spread across cells. `merge(id, 1L, Long::sum)` is also correct but locks the bin each time.',
    },
    {
      q: 'You need a thread-safe map sorted by key, with range queries like “all orders between two timestamps”. Which class?',
      options: ['`ConcurrentSkipListMap`', '`ConcurrentHashMap`', '`Collections.synchronizedMap(new HashMap<>())`', '`LinkedHashMap`'],
      answer: 0,
      explain: 'It is a lock-free skip list implementing `ConcurrentNavigableMap`, with `subMap`, `headMap` and `ceilingKey`. CHM has no ordering.',
    },
    {
      q: 'A developer wraps a two-key update in `synchronized (chm) { ... }` to make it atomic. Why doesn’t that work?',
      options: [
        '`synchronized` can’t be used on a collection',
        'CHM’s own methods never lock the map object, so other threads’ `put` calls run straight through',
        'It works, but only for `compute` calls',
        'CHM throws if you lock it',
      ],
      answer: 1,
      explain: 'Locking the map only excludes other code that also locks the map. CHM locks bin nodes internally. For multi-key atomicity use your own lock around every access, or one value object per key.',
    },
  ],
  'java-deadlocks': [
    {
      q: 'What does this print?',
      code: `class Inventory {
    synchronized void reserve() { System.out.print("reserve "); audit(); }
    synchronized void audit()   { System.out.println("audit"); }
}

new Inventory().reserve();`,
      options: ['`reserve ` and then it hangs', '`reserve audit`', 'It throws `IllegalMonitorStateException`', '`audit reserve`'],
      answer: 1,
      explain: 'Java monitors are reentrant: a thread that holds a lock can take it again. Each re-entry increments a hold count.',
    },
    {
      q: 'What does this print?',
      code: `var lock = new ReentrantLock();
var t = new Thread(lock::lock);   // locks and exits without unlocking
t.start();
t.join();
System.out.println(lock.tryLock() + " " + lock.isLocked());`,
      options: ['`true true`', '`true false`', '`false true`', 'It hangs forever'],
      answer: 2,
      explain: 'A `ReentrantLock` isn’t released when its owner dies, unlike a `synchronized` block. `tryLock` returns `false` without blocking. Always unlock in `finally`.',
    },
    {
      q: 'What does this print?',
      code: `var lock = new ReentrantLock();
lock.lock();
lock.lock();
lock.unlock();
System.out.println(lock.isLocked() + " " + lock.getHoldCount());`,
      options: ['`false 0`', '`true 2`', '`true 1`', 'It throws on the second `lock()`'],
      answer: 2,
      explain: 'Each `lock()` by the owner increments the hold count; the lock is free only after the same number of `unlock()` calls.',
    },
    {
      q: 'What does this print?',
      code: `var pool = Executors.newFixedThreadPool(1);
Future<Integer> outer = pool.submit(() -> pool.submit(() -> 42).get());
try {
    System.out.println(outer.get(1, TimeUnit.SECONDS));
} catch (TimeoutException e) {
    System.out.println("timeout");
}
pool.shutdownNow();`,
      options: ['`timeout`', '`42`', 'It throws `RejectedExecutionException`', 'It throws `ExecutionException`'],
      answer: 0,
      explain: 'The only worker runs `outer` and blocks waiting for the inner task, which sits in the queue with no free thread. That is a pool self-deadlock.',
    },
    {
      q: 'Two transfers run at the same time: `transfer(a, b, 10)` and `transfer(b, a, 5)`. What can happen?',
      code: `void transfer(Account from, Account to, long cents) {
    synchronized (from) {
        synchronized (to) {
            from.debit(cents);
            to.credit(cents);
        }
    }
}`,
      options: [
        'Deadlock: each thread holds one account and waits for the other',
        'Lost update on one of the balances',
        'A `ConcurrentModificationException`',
        'Nothing; nested `synchronized` blocks are always safe',
      ],
      answer: 0,
      explain: 'The locks are taken in argument order, so opposite transfers form a cycle. Lock the account with the smaller id first.',
    },
    {
      q: 'After one failed `save`, every thread that calls `update` hangs forever. Why?',
      code: `void update(Order o) {
    lock.lock();
    repository.save(o);   // can throw
    lock.unlock();
}`,
      options: [
        '`ReentrantLock` can only be locked once per thread',
        '`save` runs outside the lock',
        'If `save` throws, `unlock()` never runs, so the lock stays held',
        '`lock()` must be called inside the `try` block',
      ],
      answer: 2,
      explain: 'Always use `lock.lock(); try { ... } finally { lock.unlock(); }`. `synchronized` releases on exceptions automatically; explicit locks don’t.',
    },
    {
      q: 'This occasionally deadlocks in production. What is the risky part?',
      code: `synchronized void addItem(Item item) {
    items.add(item);
    for (CartListener l : listeners) {
        l.onItemAdded(this, item);   // listeners are written by other teams
    }
}`,
      options: [
        'Calling unknown code while holding the cart’s lock; a listener that takes other locks can complete a cycle',
        'Iterating `listeners` inside `synchronized` throws `ConcurrentModificationException`',
        '`items.add` is not atomic',
        'Passing `this` to a listener is never allowed',
      ],
      answer: 0,
      explain: 'You can’t know what locks “alien” code takes. Copy what you need, release the lock, then notify listeners.',
    },
    {
      q: 'In a `jstack` dump, how does a thread waiting to enter a `synchronized` block appear?',
      options: [
        '`WAITING (parking)` inside `LockSupport.park`',
        '`BLOCKED (on object monitor)` with a `- waiting to lock <0x...>` line',
        '`RUNNABLE` inside `Object.wait`',
        '`TIMED_WAITING (sleeping)`',
      ],
      answer: 1,
      explain: 'Monitor contention shows as `BLOCKED`. Threads waiting on a `ReentrantLock` show as `WAITING (parking)` instead; both appear in the deadlock report.',
    },
    {
      q: 'Two threads deadlock on two monitors in a running JVM. What does the JVM do?',
      options: [
        'It throws `DeadlockException` in one thread',
        'It interrupts the younger thread after a timeout',
        'It releases the locks when the garbage collector runs',
        'Nothing: both threads stay blocked until the process is restarted; a thread dump will report the cycle',
      ],
      answer: 3,
      explain: 'HotSpot detects monitor cycles only when you ask for a thread dump (or via `ThreadMXBean.findDeadlockedThreads`). It never breaks them.',
    },
    {
      q: 'A team rule says “always lock accounts in ascending id order”. Which of the four deadlock conditions does that break?',
      options: ['Mutual exclusion', 'No preemption', 'Hold and wait', 'Circular wait'],
      answer: 3,
      explain: 'Threads still hold one lock while waiting for another, but a global order makes a cycle impossible.',
    },
    {
      q: 'Thread A holds a monitor. Thread B is blocked on `synchronized` for it. Another thread calls `B.interrupt()`. What happens to B?',
      options: [
        'It throws `InterruptedException` and gives up',
        'It stays `BLOCKED` until the monitor is free; only its interrupt flag is set',
        'It gets the monitor immediately',
        'It terminates',
      ],
      answer: 1,
      explain: 'Monitor entry can’t be interrupted or timed out. `ReentrantLock.lockInterruptibly()` and `tryLock(timeout)` can.',
    },
    {
      q: 'You need to acquire two locks but give up and retry if the second isn’t free within 50 ms. Which tool?',
      options: [
        'Nested `synchronized` blocks',
        '`ReentrantLock.tryLock(50, MILLISECONDS)`',
        '`Object.wait(50)`',
        '`Thread.sleep(50)` between two `synchronized` blocks',
      ],
      answer: 1,
      explain: 'Only explicit locks support timed acquisition. On failure, release the first lock, back off with jitter, and retry.',
    },
    {
      q: 'Requests stopped completing an hour ago but the process is up. What is the first diagnostic to run?',
      options: [
        '`jmap -histo <pid>`',
        '`jstat -gcutil <pid>`',
        '`jstack <pid>` (or `jcmd <pid> Thread.print`) a few times, a few seconds apart',
        'Restart with `-verbose:class`',
      ],
      answer: 2,
      explain: 'Thread dumps show what every thread is blocked on and report lock cycles. Taking several shows whether anything is moving.',
    },
    {
      q: 'A background thread rarely gets a lock because busy request threads keep grabbing it first. Which change targets that directly?',
      options: [
        'Raise the background thread’s priority',
        'Use `new ReentrantLock(true)`, a fair lock',
        'Switch to `synchronized`',
        'Make the lock `volatile`',
      ],
      answer: 1,
      explain: 'A fair lock grants access in roughly FIFO order, curing starvation at some cost in throughput. Thread priorities are only hints to the OS.',
    },
    {
      q: 'Two threads use `tryLock` on locks A and B, release on failure and retry immediately. CPU is at 100% but no transfer completes. What is this?',
      options: ['Deadlock', 'Livelock', 'Starvation of one thread', 'A lost update'],
      answer: 1,
      explain: 'The threads are running, not blocked, but keep colliding in lockstep. A random back-off before retrying breaks the symmetry.',
    },
  ],
  'java-virtual-threads': [
    {
      q: 'What does this print?',
      code: `Thread v = Thread.ofVirtual().unstarted(() -> {});
System.out.println(v.isVirtual() + " " + v.isDaemon());`,
      options: ['`true false`', '`false false`', '`false true`', '`true true`'],
      answer: 3,
      explain: 'Virtual threads are always daemon threads; they don’t keep the JVM alive. Calling `setDaemon(false)` on one throws `IllegalArgumentException`.',
    },
    {
      q: 'What does this print?',
      code: `Thread.ofVirtual()
      .start(() -> System.out.println("[" + Thread.currentThread().getName() + "]"))
      .join();`,
      options: ['`[virtual-0]`', '`[]`', '`[ForkJoinPool-1-worker-1]`', '`[main]`'],
      answer: 1,
      explain: 'Virtual threads have an empty name unless you set one with `Thread.ofVirtual().name(...)`. The carrier’s name is not the virtual thread’s name.',
    },
    {
      q: 'What does this print?',
      code: `var done = new AtomicInteger();
try (var exec = Executors.newVirtualThreadPerTaskExecutor()) {
    for (int i = 0; i < 1000; i++) {
        exec.submit(() -> { Thread.sleep(10); return done.incrementAndGet(); });
    }
}
System.out.println(done.get());`,
      options: ['`0`', 'A number between 0 and 1000', '`1000`', 'It doesn’t compile: `sleep` throws a checked exception'],
      answer: 2,
      explain: '`close()` at the end of try-with-resources waits for all submitted tasks. The lambda returns a value, so it is a `Callable`, which may throw `InterruptedException`.',
    },
    {
      q: 'On JDK 21 with default settings on an 8-core machine, about how long does this take?',
      code: `try (var exec = Executors.newVirtualThreadPerTaskExecutor()) {
    for (int i = 0; i < 64; i++) {
        exec.submit(() -> {
            synchronized (new Object()) { Thread.sleep(200); }
            return null;
        });
    }
}`,
      options: ['About 1.6 seconds', 'About 200 ms', 'About 12.8 seconds', 'It deadlocks'],
      answer: 0,
      explain: 'Sleeping inside `synchronized` pins each virtual thread to its carrier, so only 8 run at a time: 64 / 8 × 200 ms. Without the `synchronized` block it takes about 200 ms.',
    },
    {
      q: 'On JDK 21, throughput collapses after moving this service to virtual threads. What is the likely cause?',
      code: `class TokenClient {
    private String token;

    synchronized String token() throws Exception {
        if (token == null || expired()) token = http.send(req, ofString()).body();
        return token;
    }
}`,
      options: [
        '`HttpClient.send` doesn’t work on virtual threads',
        '`synchronized` methods can’t be called from virtual threads',
        'The token field must be `volatile` for virtual threads',
        'Blocking network I/O inside a `synchronized` method pins the virtual thread to its carrier',
      ],
      answer: 3,
      explain: 'Pinned threads hold carriers while waiting, so a few slow calls stall the scheduler. Replace `synchronized` with a `ReentrantLock` (JDK 24 removes this limitation).',
    },
    {
      q: 'A team migrates to virtual threads with this executor. Throughput doesn’t improve at all. Why?',
      code: `ExecutorService exec = Executors.newFixedThreadPool(50, Thread.ofVirtual().factory());`,
      options: [
        'Virtual threads can’t be created by a `ThreadFactory`',
        'Fixed pools pin virtual threads to carriers',
        'A fixed pool still caps concurrency at 50 tasks; the rest wait in the queue',
        '50 is more than the number of carrier threads, so tasks are rejected',
      ],
      answer: 2,
      explain: 'Virtual threads are meant to be created per task, not pooled. Use `newVirtualThreadPerTaskExecutor()` and a `Semaphore` if you need a limit.',
    },
    {
      q: 'After switching to one virtual thread per request (about 200,000 concurrent), heap usage jumps by several GB. What is the likely cause?',
      code: `private static final ThreadLocal<byte[]> BUFFER =
    ThreadLocal.withInitial(() -> new byte[64 * 1024]);

void handle(Request r) {
    byte[] buf = BUFFER.get();
    ...
}`,
      options: [
        '`ThreadLocal` doesn’t work on virtual threads and leaks',
        'Each virtual thread gets its own 64 KB buffer; per-thread caches assume a few hundred pooled threads',
        'Virtual threads copy every `ThreadLocal` to each carrier',
        'Byte arrays are pinned in memory by virtual threads',
      ],
      answer: 1,
      explain: '200,000 × 64 KB is about 12 GB. Share immutable objects, pool buffers explicitly, or pass them in; don’t cache per thread.',
    },
    {
      q: 'What happens when a virtual thread calls a blocking socket read?',
      options: [
        'It unmounts: its stack frames are saved to the heap and the carrier thread runs another virtual thread',
        'The carrier thread blocks in the OS until data arrives',
        'The JVM creates a new OS thread for the read',
        'The read is converted into a callback on the common pool',
      ],
      answer: 0,
      explain: 'When the socket is ready, the virtual thread is scheduled again and remounts, possibly on a different carrier.',
    },
    {
      q: 'On JDK 21 with default settings, what runs virtual threads?',
      options: [
        'The common `ForkJoinPool` used by parallel streams',
        'One OS thread per virtual thread, created lazily',
        'A single scheduler thread',
        'A dedicated `ForkJoinPool` of carrier threads, sized to the number of available processors',
      ],
      answer: 3,
      explain: 'It is separate from `ForkJoinPool.commonPool()`. It can add carriers temporarily to compensate for operations that pin, such as `Object.wait()`.',
    },
    {
      q: 'On JDK 21, which of these lets a blocked virtual thread **unmount** from its carrier?',
      options: [
        'Sleeping inside a `synchronized` block',
        'Waiting in `ReentrantLock.lock()`',
        'Blocking inside a native (JNI) method',
        'Waiting in `Object.wait()` inside `synchronized`',
      ],
      answer: 1,
      explain: '`java.util.concurrent` locks park the virtual thread, which unmounts. Monitors and native frames pin it on JDK 21.',
    },
    {
      q: '10,000 virtual threads call a partner API that allows 20 concurrent requests. What limits them correctly?',
      options: [
        'A shared `Semaphore(20)` acquired around each call',
        'A fixed pool of 20 virtual threads',
        'Creating only 20 virtual threads at a time with `Thread.sleep` between batches',
        '`synchronized` on the HTTP client',
      ],
      answer: 0,
      explain: 'Limit the scarce resource, not the threads. Waiting on `acquire()` unmounts the virtual thread, so it costs almost nothing.',
    },
    {
      q: 'You need to hash 2 million files already loaded in memory (pure CPU). Which executor is the right choice?',
      options: [
        '`newVirtualThreadPerTaskExecutor()`',
        'A platform pool sized to the CPU count (or a parallel stream)',
        '`newCachedThreadPool()`',
        'One platform thread per file',
      ],
      answer: 1,
      explain: 'Virtual threads only help when threads wait. CPU-bound work is limited by cores, and extra threads only add scheduling overhead.',
    },
    {
      q: 'How do you find where virtual threads are being pinned on JDK 21?',
      options: [
        'Run with `-XX:+PrintGCDetails`',
        'Call `Thread.isPinned()` in a loop',
        'Use `jmap -histo` and look for `VirtualThread` objects',
        'Run with `-Djdk.tracePinnedThreads=full` (or record the JFR `jdk.VirtualThreadPinned` event)',
      ],
      answer: 3,
      explain: 'The flag prints a stack trace when a virtual thread blocks while pinned, pointing at the `synchronized` frame to fix.',
    },
    {
      q: 'Why do virtual threads raise throughput for a service that mostly waits on HTTP and database calls?',
      options: [
        'They make each HTTP call return faster',
        'Throughput ≈ concurrent requests ÷ latency, and cheap threads let far more requests wait concurrently',
        'They run on more CPU cores than platform threads',
        'They avoid garbage collection',
      ],
      answer: 1,
      explain: 'By Little’s law, at fixed latency you get more throughput only with more requests in flight. Virtual threads remove the thread count as the cap.',
    },
    {
      q: 'A service moves to virtual threads but still tops out at the same requests per second. Every request runs a SQL query through a 20-connection pool. Why?',
      options: [
        'The connection pool is now the bottleneck: only 20 queries can run at once however many threads wait',
        'JDBC drivers don’t support virtual threads',
        'Virtual threads are slower than platform threads for SQL',
        'The database rejects connections from virtual threads',
      ],
      answer: 0,
      explain: 'Virtual threads remove the thread limit, exposing the next one. Measure the database and size the pool for it; more threads won’t help.',
    },
  ],
}
