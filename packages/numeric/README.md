# Numeric

💦 Agua · by Wolf McNally · [Handbook](https://wolfmcnally.github.io/agua/numeric.html) · [View on GitHub](https://github.com/wolfmcnally/agua)

Small numeric jobs (validating a number from untrusted input, mapping a value from one range to another, rounding for display) tend to be rewritten slightly differently in each package that needs them. Numeric provides one tested set: Zod schemas for number validation, range helpers, interpolation, bracketed bisection root finding, quantization, precision formatting, evenly spaced samples, and hexadecimal and percentage conversions.

```sh
npm install @wolfmcnally/numeric
```

```typescript
import { lerp, linspace, zNumberBoolean } from "@wolfmcnally/numeric";

lerp(0.25, [4, 12]); // 6
linspace(3); // [0, 0.5, 1]
zNumberBoolean.parse(1); // true
```

The public entry exports 14 Zod schemas, 17 functions, `NUMERIC_EPSILON`, and the erased `Range`, `Lerpable`, and `Interpable` types. `Range` is a mutable pair of numbers; interpolation interfaces use polymorphic `this`. Zod 4.1.5 is the only runtime dependency.

`linspace(1)` returns `[0]`, and an invalid numeric boolean produces an ordinary Zod validation error. These edge cases are deliberate:

| Operation      | Behavior                                                                                            |
| -------------- | --------------------------------------------------------------------------------------------------- |
| `binarySearch` | Requires bracketed endpoint signs; reversed ranges return the midpoint without iteration.           |
| `lerpMap`      | Degenerate input ranges use ordinary division, including NaN or infinity.                           |
| `interpMap`    | Equal ranges return the input unchanged.                                                            |
| `clamp`        | Reversed endpoints return the second endpoint.                                                      |
| `fixedNumber`  | Values within the default epsilon of zero become `"0"`, even with explicit precision.               |
| `isClose`      | Comparing infinity with itself is false.                                                            |
| `quantize`     | A zero bucket yields NaN.                                                                           |
| `toHexFloat`   | NaN is rejected by the integer-conversion error.                                                    |
| `linspace`     | Zero and negative counts return an empty array; fractional counts use Array.from length truncation. |

The package is an ES module with TypeScript declarations, tested on Node 24 with TypeScript's `NodeNext` module resolution. Version 0.2.1 is a preview: the API may change before 1.0.
