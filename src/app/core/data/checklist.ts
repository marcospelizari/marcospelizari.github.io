import { Level } from '../models/topic.model';

/** A Section the checklist points to; the spec checks that it exists and that the label is its subtitle. */
export interface ChecklistLink {
  slug: string;
  level: Level;
  section: string;
  label: string;
}

/** One step of the review routine: what to ask of the code, and where it is taught. */
export interface ChecklistStep {
  title: string;
  icon: string;
  /** Questions to ask of the code; rich text (`code`, **bold**). */
  checks: string[];
  links: ChecklistLink[];
}

const java = (level: Level, section: string, label: string): ChecklistLink => ({ slug: 'fundamentos-java', level, section, label });

/** The routine for any code under review, in the order to walk it. */
export const CHECKLIST: ChecklistStep[] = [
  {
    title: 'Equality',
    icon: 'drag_handle',
    checks: [
      '`==` between objects: `Long`, `Integer`, `String`, any class? It compares references; values need `equals` or `Objects.equals`.',
      'A class used as a map key or in a set: does it override `equals` **and** `hashCode`, using the same fields?',
    ],
    links: [
      java('essencial', 'primitive-types-and-wrappers', 'Primitive Types and Wrappers'),
      java('essencial', 'strings-and-immutability', 'Strings and Immutability'),
      java('essencial', 'equals-and-hashcode', 'equals() and hashCode()'),
    ],
  },
  {
    title: 'Null',
    icon: 'block',
    checks: [
      'For every value used: can it be null here? `map.get`, a method that returns `null`, a field never set, a parameter.',
      'A wrapper (`Integer`, `Long`, `Boolean`) assigned to a primitive or used in arithmetic: unboxing `null` throws.',
      'A method called on a value that may be null: put the literal first, `"PAID".equals(status)`.',
      '`Optional.of` on a value that can be null, or `get()` without a check.',
    ],
    links: [
      java('essencial', 'optional', 'Optional'),
      java('essencial', 'basic-collections', 'Basic Collections'),
    ],
  },
  {
    title: 'Return values and errors',
    icon: 'error',
    checks: [
      'Returns `null` for "not found"? Prefer `Optional` for one value and an empty collection for many.',
      '`catch (Exception e)`, an empty catch, or only `printStackTrace`: which failure disappears, and who will never know?',
      '`InterruptedException` caught: is the interrupt flag restored?',
      'Every stream, reader, connection and executor closed? Look for try-with-resources.',
    ],
    links: [
      java('essencial', 'exception-handling', 'Exception Handling'),
      java('essencial', 'checked-vs-unchecked-exceptions', 'Checked vs Unchecked Exceptions'),
      { slug: 'boas-praticas', level: 'essencial', section: 'logging-and-error-handling', label: 'Logging and Error Handling' },
    ],
  },
  {
    title: 'Mutability and encapsulation',
    icon: 'lock_open',
    checks: [
      'A collection received from the caller stored as is, or the internal collection returned? Anyone can change it from outside; copy with `List.copyOf`.',
      'A `static` field that changes: one value shared by every instance and every thread.',
      'Could the class be immutable: `final` fields, no setters, a record?',
    ],
    links: [
      java('essencial', 'basic-collections', 'Basic Collections'),
      java('essencial', 'the-static-keyword', 'The static Keyword'),
      { slug: 'orientacao-objetos', level: 'essencial', section: 'immutability-and-records', label: 'Immutability and Records' },
    ],
  },
  {
    title: 'Collections and complexity',
    icon: 'data_array',
    checks: [
      'A list changed while a for-each loop walks it: `ConcurrentModificationException`. Use `removeIf` or an iterator.',
      'A loop inside a loop, or `list.contains` inside a loop: O(n²) where a `HashMap` or `HashSet` makes it O(n).',
      'Does the collection fit how it is used: lookups by key, order, duplicates?',
    ],
    links: [
      java('essencial', 'basic-collections', 'Basic Collections'),
      { slug: 'data-structures', level: 'essencial', section: 'big-o-notation', label: 'Big-O Notation' },
      { slug: 'data-structures', level: 'intermediario', section: 'choosing-the-right-collection', label: 'Choosing the Right Collection' },
    ],
  },
  {
    title: 'Numbers, money and control flow',
    icon: 'calculate',
    checks: [
      'Money in `double` or `float`? Rounding errors; use `BigDecimal` and round explicitly.',
      'A classic `switch` with a `case` that has no `break`: it falls through into the next one.',
      'Dates and times: `java.time` types, and an explicit zone where the moment matters.',
    ],
    links: [
      java('essencial', 'operators-and-expressions', 'Operators and Expressions'),
      java('essencial', 'control-flow', 'Control Flow'),
      java('essencial', 'dates-with-java-time', 'Dates with java.time'),
    ],
  },
  {
    title: 'Concurrency',
    icon: 'sync_alt',
    checks: [
      'First: is this object used by several threads? Spring beans, `static` fields, scheduled jobs, parallel streams and async calls all mean yes.',
      'Check-then-act (`containsKey` then `put`): two threads both pass the check. Use `computeIfAbsent` or `merge`.',
      '`count++`, a `HashMap` or an `ArrayList` written by several threads. `volatile` gives visibility, not atomicity.',
      'Blocking I/O in `supplyAsync` without an executor, or in a `parallelStream`: it holds the shared common pool.',
      'Virtual threads in a fixed pool, or with no limit on the database or API they call: limit the resource with a `Semaphore`, not the threads.',
    ],
    links: [
      java('intermediario', 'concurrency-and-immutability', 'Concurrency and Immutability'),
      java('intermediario', 'executors-and-completablefuture', 'Executors and CompletableFuture'),
      java('intermediario', 'streams-performance-and-pitfalls', 'Streams: Performance and Pitfalls'),
      java('avancado', 'virtual-threads-java-21', 'Virtual Threads (Java 21)'),
    ],
  },
  {
    title: 'Memory and the JVM',
    icon: 'memory',
    checks: [
      'A cache or `static` map with no size limit and no expiry: it only grows, until `OutOfMemoryError`.',
      '`System.gc()` anywhere: a forced full pause.',
      'Heap dumps or other heavy diagnostics triggered from running code, at peak.',
    ],
    links: [
      java('avancado', 'jvm-memory-heap-stack-and-metaspace', 'JVM Memory: Heap, Stack and Metaspace'),
      java('avancado', 'garbage-collection-and-tuning', 'Garbage Collection and Tuning'),
      java('avancado', 'jvm-diagnostics', 'JVM Diagnostics'),
    ],
  },
  {
    title: 'Design',
    icon: 'architecture',
    checks: [
      'Does each class and method do one thing, and do the names say what?',
      'Are dependencies passed in through the constructor, so the class can be tested without the real database or API?',
      'Magic numbers, duplicated logic, strings where an enum belongs.',
    ],
    links: [
      { slug: 'boas-praticas', level: 'essencial', section: 'design-principles-srp-dry-kiss-and-yagni', label: 'Design Principles: SRP, DRY, KISS and YAGNI' },
      { slug: 'boas-praticas', level: 'essencial', section: 'meaningful-names', label: 'Meaningful Names' },
      { slug: 'boas-praticas', level: 'essencial', section: 'reviewing-a-pull-request', label: 'Reviewing a Pull Request' },
    ],
  },
];
