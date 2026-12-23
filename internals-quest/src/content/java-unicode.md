## The idea

Text has three layers, and most string bugs come from mixing them up:

| Layer | What it is | Java API |
|---|---|---|
| Bytes | what goes over the network or to disk | `byte[]`, `Charset` |
| Code points | Unicode's numbered characters, U+0000 to U+10FFFF | `int`, `codePoints()` |
| UTF-16 units | Java's `char`, 16 bits each | `char`, `length()`, `charAt()` |

A Java `String` is, conceptually, a sequence of UTF-16 `char`s. Most characters you meet fit in one `char`, but anything above U+FFFF (most emoji, some CJK, historic scripts) needs **two**, called a **surrogate pair**. So `length()` counts UTF-16 units, not characters. Converting to and from bytes always needs a **charset**, because the same text is different bytes in UTF-8, UTF-16 and ISO-8859-1.

## How it works inside

**Surrogate pairs.** UTF-16 encodes code points above U+FFFF as a high surrogate (U+D800–U+DBFF) followed by a low surrogate (U+DC00–U+DFFF):

```text
"a😀b"        code points: U+0061  U+1F600        U+0062     → codePoints().count() = 3
UTF-16 chars:              0061    D83D  DE00     0062       → length() = 4
UTF-8 bytes:               61      F0 9F 98 80    62         → 6 bytes
```

`charAt(1)` returns half an emoji. `codePointAt`, `codePoints()` and `offsetByCodePoints` understand pairs; `StringBuilder.reverse()` also keeps pairs together.

Even code points aren't "characters" as users see them. `👍🏽` is two code points (thumb + skin tone modifier), and `é` can be one code point (U+00E9) or two (`e` + combining U+0301). A user-visible character is a **grapheme cluster**; on JDK 21 the regex `\X` and `BreakIterator.getCharacterInstance()` find them.

**Compact strings (JDK 9, JEP 254).** Internally a String isn't a `char[]` any more. It stores a `byte[]` and a `coder` flag. If every char is ≤ U+00FF (Latin-1), it uses one byte per char; otherwise two bytes per char for the whole string. `"héllo"` is 5 bytes, but adding one `€` (U+20AC) doubles the storage. This is invisible to your code and saves a lot of heap in typical apps.

**Default charset.** Methods that convert without naming a charset (`getBytes()`, `new String(bytes)`, `new FileReader(f)`) use `Charset.defaultCharset()`. Before JDK 18 that came from the OS locale, so the same code produced different bytes on a Mac laptop and a Linux container with `LANG=C`. Since JDK 18 (JEP 400) the default is UTF-8 everywhere. The OS encoding is still visible as `native.encoding`, and `System.out` uses `stdout.encoding`, which still follows the terminal. The `java.nio.file.Files` methods have always defaulted to UTF-8.

Encoding is lossy when the target charset can't represent a character: `getBytes(US_ASCII)` silently writes `?` (63). Decoding invalid bytes as UTF-8 silently produces U+FFFD. To fail loudly, use a `CharsetEncoder`/`CharsetDecoder` with `CodingErrorAction.REPORT`.

## Code you will write

```java
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;

class TextRules {
    private static final Pattern GRAPHEME = Pattern.compile("\\X");

    // Truncate without splitting a surrogate pair.
    static String truncateCodePoints(String s, int maxCodePoints) {
        if (s.codePointCount(0, s.length()) <= maxCodePoints) return s;
        return s.substring(0, s.offsetByCodePoints(0, maxCodePoints));
    }

    // What a user would call "characters".
    static long visibleLength(String s) {
        return GRAPHEME.matcher(s).results().count();
    }

    // Canonical form for usernames or lookup keys.
    static String normaliseKey(String input) {
        return Normalizer.normalize(input.strip(), Normalizer.Form.NFC).toLowerCase(Locale.ROOT);
    }

    // Always name the charset at a byte boundary.
    static byte[] toWire(String body) {
        return body.getBytes(StandardCharsets.UTF_8);
    }

    static String fromLegacyPartner(byte[] payload) {
        return new String(payload, StandardCharsets.ISO_8859_1);
    }
}
```

## Coming from Rails

- Ruby strings carry their encoding (`"é".encoding # => UTF-8`) and `length` counts code points, so `"😀".length` is 1 in Ruby but 2 in Java. `"😀".bytesize` is 4 in both views.
- Ruby's `force_encoding` relabels bytes; Java has no relabelling, only decoding: `new String(bytes, charset)`.
- `String#grapheme_clusters` and `unicode_normalize(:nfc)` map to Java's `\X` / `BreakIterator` and `Normalizer.normalize(s, Form.NFC)`.
- Ruby's `upcase`/`downcase` are locale-independent by default. Java's no-arg `toUpperCase()`/`toLowerCase()` use the default locale, so pass `Locale.ROOT` for identifiers.
- Rails configures UTF-8 for you end to end. In Java, name the charset at every byte boundary (HTTP bodies, files, message queues) and it'll behave the same everywhere.

## Gotchas

- **`substring` can split an emoji**, leaving a lone surrogate that encodes as `?`. Cut with `offsetByCodePoints`.
- **Turkish `I`.** `"TITLE".toLowerCase()` gives `tıtle` in a Turkish locale. Use `Locale.ROOT`.
- **Case changes length.** `"straße".toUpperCase()` is `STRASSE`, one char longer. Don't reuse indices across a case change.
- **Equal-looking strings differ.** Precomposed `é` and `e` + combining accent aren't `equals`. Normalise to NFC before comparing or indexing.
- **Silent replacement.** Unmappable chars become `?` and invalid bytes become U+FFFD with no exception. Use a decoder with `CodingErrorAction.REPORT` when data loss must fail.
- **Byte limits vs char limits.** A database column limited in bytes can overflow on a string that fits in `length()`. Measure with `getBytes(UTF_8).length`.

## Interview questions

- **Why can `"😀".length()` be 2?** `length()` counts UTF-16 code units, and code points above U+FFFF are stored as a surrogate pair. Use `codePointCount` for code points.
- **What are compact strings?** Since JDK 9, a String stores a `byte[]` plus a coder: Latin-1 text uses one byte per char, anything else two. It cuts heap use without changing the API.
- **What changed about the default charset in JDK 18?** It became UTF-8 on every platform instead of following the OS locale, so `getBytes()` and `FileReader` behave the same everywhere.
- **How do you count user-visible characters?** Count grapheme clusters with `BreakIterator.getCharacterInstance()` or the `\X` regex; neither chars nor code points match what users see.

## Try it

In `jshell`:

```java
String s = "a😀b";
s.length()                                        // 4
s.codePoints().count()                            // 3
s.getBytes(java.nio.charset.StandardCharsets.UTF_8).length   // 6
s.substring(0, 2)                                 // half an emoji
"straße".toUpperCase()                       // STRASSE
"TITLE".toLowerCase(Locale.forLanguageTag("tr"))  // tıtle
java.nio.charset.Charset.defaultCharset()         // UTF-8
System.getProperty("native.encoding")
```

Then exit and run `LANG=C jshell`, and check the last two lines again. The default charset stays UTF-8 while `native.encoding` changes: JEP 400 in action.
