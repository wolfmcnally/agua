# Color

💦 Agua · by Wolf McNally · [Handbook](https://wolfmcnally.github.io/agua/color.html) · [View on GitHub](https://github.com/wolfmcnally/agua)

Interface code that supports light and dark modes needs colors that change with the mode, text colored for contrast with whatever background it lands on, and a single way to parse, serialize and interpolate colors. Color provides RGBA values, adaptive colors with light and dark forms, foreground colors that pick black or white text by contrast, and one parser and serializer for all of them.

```sh
npm install @wolfmcnally/color @wolfmcnally/numeric
```

```ts
import {
  Color,
  ColorMode,
  AdaptiveColor,
  ForegroundColor,
  parseColor,
} from "@wolfmcnally/color";

const blue = Color.fromHsl(2 / 3, 1, 0.5); // hue in turns
const background = AdaptiveColor.BLUE.realize(ColorMode.DARK);
const text = new ForegroundColor(background).realize(ColorMode.DARK);
const translucent = parseColor("rgba(0, 0, 255, 0.5)");
```

`Color` is built from grayscale, RGB, an object, a tuple or a Float32Array, or with `from8Bit` and `fromHsl`. It offers component access, light/dark realization, named static colors, equality, clamping, CSS, hex, JSON and debug formats, interpolation, lightening, darkening and opacity, linear-light luminance, text-contrast selection, and typed and CanvasKit arrays. When one endpoint is absent, `lerpOptionalColor` returns the defined endpoint; `interpOptionalColor` instead interpolates to/from transparent. `Color.fromJSON` accepts numeric arrays, while `toJSON` chooses a close known name or hex; use `parseColor` for that serialized representation. Arithmetic is unclamped unless `clamped()` is requested.

`AdaptiveColor` provides light/dark semantic constants, realization and equality, catalog lookup, named serialization and schemas. Unrealized adaptive/foreground interpolation throws. `ForegroundColor` caches a black or white contrast choice for each realized mode and serializes with an `fg-` prefix. `ColorMode`, `ColorModePreference`, `zColorModePreference` and `IColor` are exported alongside the classes.

The package entry point also exports the basic and adaptive named constants and catalogs (`COLOR_*`, `ADAPTIVE_*`, `COLORS_BY_NAME`, `ADAPTIVE_COLORS_BY_NAME`, name arrays), `colorsEqual`, all classes/interfaces, `parseColor`, `zColor`, `zBasicColor`, `zNamedBasicColor`, `zAdaptiveColor`, `zNamedAdaptiveColor` and preference validation.

`parseColor` accepts arrays, three-, six- and eight-digit hex with an optional prefix, comma-separated RGB/RGBA and HSL/HSLA, basic and adaptive names, light/dark objects and nested foreground forms. The inputs `not-a-color`, `#invalidhex`, `rgb()` and `hsl()` get a generic error message. Numeric parsing is permissive. Inherited object names do not resolve as colors, and negative HSL degrees wrap into the correct sector. Colors are stored as RGBA components; no other color space is modeled.

Runtime imports use `@wolfmcnally/numeric` (a peer dependency) and Zod 4.1.5. `fromHsl` takes its hue as a plain number of turns: any finite number is wrapped modulo 1 (2 → 0, 1.25 → 0.25, −0.25 → 0.75), a value already in [0, 1) is used unchanged, and NaN or an infinity throws a `RangeError`. There is no DOM dependency.

The package is an ES module with TypeScript declarations, tested on Node 24 with TypeScript's `NodeNext` module resolution. Version 0.2.0 is a preview: the API may change before 1.0.
