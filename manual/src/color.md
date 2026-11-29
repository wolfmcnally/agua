# Colors

`@wolfmcnally/color` gives you a color value that you can construct, parse, serialize, compare and interpolate, and that works in light and dark modes.

## Plain colors

`Color` holds red, green, blue and alpha components from 0 to 1. Build one from components, from 8-bit values, or from hue, saturation and lightness. Hue is measured in turns: 0 is red, 1/3 green, 2/3 blue, and any finite number wraps into that circle.

```ts
import { Color } from "@wolfmcnally/color";

const orange = Color.from8Bit(255, 128, 0);
console.log(orange.toHex()); // #ff8000

const blue = Color.fromHsl(2 / 3, 1, 0.5);
console.log(blue.toHex()); // #0000ff
console.log(Color.fromHsl(-1 / 3, 1, 0.5).toHex()); // #0000ff

console.log(new Color(0.1, 0.2, 0.3).toHex()); // #1a334d
console.log(blue.toCSS()); // rgb(0%, 0%, 100%)
console.log(blue.withOpacity(0.5).toCSS()); // rgba(0%, 0%, 100%, 0.5)
```

`fromHsl` throws a `RangeError` for `NaN` or an infinite hue. Component arithmetic is not clamped; call `clamped()` when you need values kept within 0 to 1.

## Mixing and contrast

`lerp` mixes two colors, and `lighten` and `darken` move a color toward white or black. `textColor` picks black or white, whichever contrasts more with the color.

```ts
import { Color } from "@wolfmcnally/color";

console.log(Color.RED.lerp(0.5, Color.BLUE).toHex()); // #800080
console.log(Color.WHITE.darken(0.5).toHex()); // #808080
console.log(Color.BLUE.luminance.toFixed(4)); // 0.0722
console.log(Color.BLUE.textColor.toHex()); // #ffffff
console.log(Color.YELLOW.textColor.toHex()); // #000000
```

When one end of a range may be missing, `lerpOptionalColor` returns the end that is present, while `interpOptionalColor` fades to or from transparent.

## Light and dark modes

An `AdaptiveColor` pairs a light form with a dark form. `realize` picks one for a `ColorMode`. The package includes semantic adaptive colors such as `AdaptiveColor.BACKGROUND`, `FOREGROUND`, `FILL` and named hues such as `BLUE`. You can also make your own.

```ts
import { AdaptiveColor, Color, ColorMode } from "@wolfmcnally/color";

const background = AdaptiveColor.BACKGROUND;
console.log(background.realize(ColorMode.LIGHT).toHex()); // #ffffff
console.log(background.realize(ColorMode.DARK).toHex()); // #000000

const brand = new AdaptiveColor(Color.from8Bit(0, 90, 200), Color.from8Bit(110, 170, 255));
console.log(brand.realize(ColorMode.DARK).toHex()); // #6eaaff
console.log(JSON.stringify(brand)); // {"light":"#005ac8","dark":"#6eaaff"}
```

A `ForegroundColor` wraps another color and, in each mode, realizes to black or white text chosen for contrast with that color's realized form.

```ts
import { AdaptiveColor, ColorMode, ForegroundColor } from "@wolfmcnally/color";

const text = new ForegroundColor(AdaptiveColor.BACKGROUND);
console.log(text.realize(ColorMode.LIGHT).toHex()); // #000000
console.log(text.realize(ColorMode.DARK).toHex()); // #ffffff
```

Mixing colors that have not been realized throws, so realize adaptive and foreground colors for a mode before you interpolate them.

## Reading and writing colors

`parseColor` reads every serialized form the package writes, plus common CSS-like strings. It returns a `Color`, `AdaptiveColor` or `ForegroundColor`, all of which implement `IColor`. `toJSON` writes a known name when one is close, and hex otherwise.

```ts
import { parseColor } from "@wolfmcnally/color";

for (const input of [
  "#ff8800",
  "rgba(0, 0, 255, 0.5)",
  "hsl(120, 100%, 50%)",
  "adaptive-blue",
  "fg-adaptive-background",
  { light: "#ffffff", dark: "#000000" },
]) {
  const color = parseColor(input);
  console.log(color.constructor.name, JSON.stringify(color));
}
// Color "#ff8800"
// Color "#0000ff80"
// Color "green"
// AdaptiveColor "adaptive-blue"
// ForegroundColor "fg-adaptive-background"
// AdaptiveColor "adaptive-background"
```

For Zod schemas, use `zColor` for any form, or the narrower `zBasicColor` and `zAdaptiveColor`. Note that `Color.fromJSON` accepts only numeric arrays; use `parseColor` to read what `toJSON` writes.

## Reference

| Export | Purpose |
|---|---|
| `Color` | RGBA value: construction, components, formats (`toHex`, `toCSS`, `toJSON`), mixing, opacity, luminance, `textColor`, `typedArray`, `ckColor` |
| `AdaptiveColor` | Light/dark pair with semantic constants, `realize`, `forId` lookup |
| `ForegroundColor` | Black or white text, chosen per mode for contrast with a wrapped color |
| `ColorMode`, `ColorModePreference`, `zColorModePreference` | Mode enums; the preference adds `system` |
| `IColor`, `colorsEqual` | The shared interface, and equality across color kinds |
| `parseColor`, `zColor`, `zBasicColor`, `zNamedBasicColor`, `zAdaptiveColor`, `zNamedAdaptiveColor` | Parsing and schemas |
| `lerpOptionalColor`, `interpOptionalColor` | Interpolation when an endpoint may be missing |
| `COLOR_*`, `ADAPTIVE_*`, `COLORS_BY_NAME`, `ADAPTIVE_COLORS_BY_NAME`, `COLOR_NAMES` | Color names and catalogs |
