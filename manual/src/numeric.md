# Numeric Helpers

`@wolfmcnally/numeric` collects small numeric tools: Zod schemas for validating numbers, range mapping and interpolation, rounding, and formatting.

## Validating numbers

The schemas are ordinary Zod schemas, so they compose with the rest of your Zod code.

```ts
import { zMonth, zNumberBoolean, zPercentage } from "@wolfmcnally/numeric";

console.log(zMonth.safeParse(12).success); // true
console.log(zMonth.safeParse(13).success); // false
console.log(zPercentage.safeParse(150).success); // false
console.log(zNumberBoolean.parse(0)); // false
```

There are schemas for integers, positive and non-negative numbers, percentages, and the parts of a date and time (`zYear` through `zSecond`).

## Ranges and interpolation

A `Range` is a pair `[start, end]`. `lerp` finds the value a fraction of the way along a range, `lerpMap` maps a value from one range to another, and `interpMap` returns a reusable mapping function.

```ts
import { clamp, interpMap, lerp, lerpMap, linspace } from "@wolfmcnally/numeric";

console.log(lerp(0.25, [4, 12])); // 6
console.log(lerpMap(5, [0, 10], [100, 200])); // 150

const celsiusToFahrenheit = interpMap([0, 100], [32, 212]);
console.log(celsiusToFahrenheit(37)); // 98.6

console.log(clamp(1.5)); // 1
console.log(clamp(15, [0, 10])); // 10
console.log(linspace(5)); // [ 0, 0.25, 0.5, 0.75, 1 ]
```

`binarySearch` finds where a function crosses zero, given a range whose endpoints give results of opposite sign.

```ts
import { binarySearch } from "@wolfmcnally/numeric";

const root = binarySearch([0, 2], (x) => x * x - 2, 100);
console.log(root.toFixed(6)); // 1.414214
```

## Rounding and formatting

```ts
import { fixedNumber, isClose, quantize, toHex, toPercentFloat } from "@wolfmcnally/numeric";

console.log(fixedNumber(3.14159, 2)); // 3.14
console.log(fixedNumber(2, 2)); // 2
console.log(isClose(0.1 + 0.2, 0.3)); // true
console.log(quantize(7, 5)); // 5
console.log(toHex(255)); // ff
console.log(toPercentFloat(0.256)); // 25.6%
```

Some edge cases are deliberate rather than errors: for example, `quantize` with a zero bucket returns `NaN`, and `clamp` with reversed endpoints returns the second one. The package's `README.md` lists them.

## Reference

| Export | Purpose |
|---|---|
| `zInt`, `zPositiveInt`, `zNonNegativeInt`, `zPositiveNumber`, `zNonNegativeNumber`, `zPercentage`, `zNumberBoolean` | Number validation |
| `zYear`, `zMonth`, `zDay`, `zWeekday`, `zHour`, `zMinute`, `zSecond` | Date and time parts |
| `Range`, `rangeMin`, `rangeMax`, `rangesAreEqual`, `clamp` | Ranges |
| `lerp`, `interp`, `lerpMap`, `interpMap`, `Lerpable`, `Interpable` | Interpolation |
| `binarySearch`, `linspace` | Root finding and evenly spaced samples |
| `quantize`, `isClose`, `NUMERIC_EPSILON`, `fixedNumber`, `fixedFloat` | Rounding and comparison |
| `toHex`, `toHexFloat`, `toPercentFloat` | Formatting |
