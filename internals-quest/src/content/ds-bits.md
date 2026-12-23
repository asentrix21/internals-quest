## The idea

An `int` in Java is 32 bits in **two's complement**: the top bit is the sign, and `-x` equals `~x + 1`. Bit tricks treat that int as a row of 32 switches you can test, set and flip in O(1).

| Operator | Meaning | Example (4-bit view) |
|---|---|---|
| `a & b` | 1 where both are 1 | `1100 & 1010 = 1000` |
| `a \| b` | 1 where either is 1 | `1100 \| 1010 = 1110` |
| `a ^ b` | 1 where they differ | `1100 ^ 1010 = 0110` |
| `~a` | flip every bit | `~1100 = 0011` |
| `a << k` | shift left, fill with 0 (multiply by 2^k) | `0011 << 1 = 0110` |
| `a >> k` | shift right, copy the sign bit in | `-8 >> 1 = -4` |
| `a >>> k` | shift right, fill with 0 | `-8 >>> 28 = 15` |

The difference between `>>` and `>>>` only shows up for negative numbers. `>>` is **arithmetic** (keeps the sign, so it divides by two rounding down). `>>>` is **logical** (treats the int as unsigned). If you loop `while (n != 0) n >>= 1;` on a negative n, the sign bit keeps refilling and the loop never ends. Use `>>>`.

A few identities do most of the work:

- `x & (x - 1)` clears the **lowest set bit**. `12 (1100)` becomes `8 (1000)`.
- `x & -x` isolates the lowest set bit. `12` gives `4 (0100)`.
- `x ^ x = 0` and `x ^ 0 = x`, and XOR is order-independent. XOR a list together and every value that appears twice cancels out.
- `(x >> i) & 1` reads bit i; `x | (1 << i)` sets it; `x & ~(1 << i)` clears it; `x ^ (1 << i)` toggles it.
- `(x & 1) == 0` tests for even, and works for negatives too (unlike `x % 2 == 1`).

A **bitmask** is an int used as a set of up to 32 small items: bit i set means "item i is in". The numbers 0 to 2^n - 1 are exactly the subsets of n items, which gives you a loop that enumerates every subset.

Java has library help: `Integer.bitCount(x)` (popcount), `Integer.numberOfTrailingZeros(x)`, `Integer.highestOneBit(x)`, `Integer.reverse(x)` and `Integer.toBinaryString(x)` for debugging.

## Spot it in a problem

- "Every element appears twice except one": XOR everything.
- "Count the 1 bits", "power of two", "Hamming distance": `x & (x - 1)` or `Integer.bitCount`.
- "Without using + or -": add with XOR (sum without carry) and AND shifted left (the carry).
- "O(1) extra space" plus a range like 0..n: XOR or arithmetic can find what is missing.
- n is at most about 20 and you need every subset: loop over masks `0 .. (1 << n) - 1`.
- "Treat as unsigned": reach for `>>>` and `Integer.toUnsignedString`.

## The template

```java
// Count set bits by clearing the lowest one each round: O(number of 1 bits).
static int popcount(int x) {
    int count = 0;
    while (x != 0) {
        x &= x - 1;      // drop the lowest set bit
        count++;
    }
    return count;
}

// Enumerate every subset of items[0..n-1] with a mask.
static List<List<Integer>> subsets(int[] items) {
    int n = items.length;
    List<List<Integer>> all = new ArrayList<>();
    for (int mask = 0; mask < (1 << n); mask++) {
        List<Integer> subset = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            if ((mask & (1 << i)) != 0) subset.add(items[i]);   // is bit i set?
        }
        all.add(subset);
    }
    return all;
}
```

## Worked example

**Counting Bits**: given n, return an array `ans` of length n + 1 where `ans[i]` is the number of 1 bits in i.

1. Calling `popcount(i)` for each i works, at O(n log n) total. The interviewer wants O(n).
2. Look for a smaller number you have already solved. `i & (i - 1)` is i with its lowest set bit removed, so it has exactly one fewer 1 bit.
3. It is also strictly smaller than i, so `ans[i & (i - 1)]` is already filled in when you reach i.
4. Recurrence: `ans[i] = ans[i & (i - 1)] + 1`, with `ans[0] = 0`.
5. An equally good alternative: `ans[i] = ans[i >> 1] + (i & 1)`. Shifting right drops the last bit; add it back if it was 1.

```java
class Solution {
    public int[] countBits(int n) {
        int[] ans = new int[n + 1];          // ans[0] = 0
        for (int i = 1; i <= n; i++) {
            ans[i] = ans[i & (i - 1)] + 1;   // one more bit than i without its lowest bit
        }
        return ans;
    }
}
```

For n = 5 this gives `[0, 1, 1, 2, 1, 2]`.

## Complexity

| Code | Time | Space | Why |
|---|---|---|---|
| `popcount` with `x & (x - 1)` | O(k), k = set bits, at most 32 | O(1) | one iteration per 1 bit |
| `popcount` by shifting `>>> 1` | O(32) | O(1) | one iteration per bit position |
| Subset masks | O(n · 2^n) | O(n · 2^n) output | 2^n masks, n bits checked each |
| `countBits` | O(n) | O(1) besides the output | one array lookup per i |

On fixed-width ints, "O(32)" is O(1). Say so, but also say what it would be for arbitrary width.

## Common mistakes

- **Using `>>` on a possibly negative number** in a loop that waits for zero. It never reaches zero; use `>>>`.
- **Operator precedence.** `x & 1 == 0` parses as `x & (1 == 0)` and does not compile. Write `(x & 1) == 0`.
- **Shifting an int by 32 or more.** Java masks the shift count to 5 bits, so `1 << 32` is `1`, not `0`. For 64 bits use `1L << i`.
- **Testing a bit with `== 1`.** `(mask & (1 << i)) == 1` is false for every i above 0. Compare with `!= 0`.
- **Odd check with `x % 2 == 1`**: false for negative odd numbers because `-3 % 2` is `-1`.
- **Assuming `>>` divides like `/`.** `-3 >> 1` is `-2` (rounds down), but `-3 / 2` is `-1` (rounds toward zero).

## Interview tips

- Write the numbers in binary on the whiteboard. Four-bit examples make every trick obvious.
- Say why the trick works ("`x - 1` flips the lowest 1 bit and every 0 below it"), not only that it does.
- Offer the readable version first (`Integer.bitCount`), then the manual one if asked.
- Mention the 32-bit assumption and how the answer changes for `long` (`1L <<`, `Long.bitCount`).
- For subsets, note the cap: masks work for n up to about 20 to 25 before 2^n gets too large.

## Practise it

All in the "Bit manipulation" set; find them in the Problems tab. Easiest first:

- **Single Number**: XOR every element; the pairs cancel.
- **Number of 1 Bits**: loop with `n &= n - 1`; the input is unsigned, so never rely on `n > 0`.
- **Counting Bits**: the worked example; reuse the answer for `i & (i - 1)`.
- **Missing Number**: XOR every index and every value; what is left is the missing one.
- **Reverse Bits**: shift the result left, OR in `n & 1`, shift n with `>>>`, 32 times.
- **Reverse Integer**: digit arithmetic rather than bits; the twist is detecting overflow before it happens.
- **Sum of Two Integers**: `a ^ b` is the sum without carry, `(a & b) << 1` is the carry; repeat until the carry is zero.
