import * as API from "@wolfmcnally/color";
import type { IColor, ColorObject } from "@wolfmcnally/color";
const object: ColorObject = { red: 0.2, green: 0.3, blue: 0.4, alpha: 0.5 };
const c = new API.Color(object);
const constructors: API.Color[] = [
  new API.Color(),
  new API.Color(0.5),
  new API.Color(1, 0, 0),
  new API.Color([1, 0, 0, 0.5]),
  new API.Color(new Float32Array([1, 0, 0])),
];
const hsl: API.Color = API.Color.fromHsl(1 / 3, 1, 0.5, 1);
const colors: IColor[] = [
  c,
  new API.AdaptiveColor(c, hsl),
  new API.ForegroundColor(c),
];
const adaptive: IColor = colors[1];
const getters: [
  number,
  number,
  number,
  number,
  number,
  boolean,
  boolean,
  API.Color,
  Float32Array,
  Float32Array,
] = [
  c.red,
  c.green,
  c.blue,
  c.alpha,
  c.luminance,
  c.isLightColor,
  c.isTransparent,
  c.textColor,
  c.typedArray,
  c.ckColor,
];
const methods = [
  c.equals(object),
  c.clamped(),
  c.toCSS(2),
  c.toHex(),
  c.toHexRGB(),
  c.toHexRGBA(),
  c.toJSON(),
  API.Color.fromJSON([1, 0, 0]),
  c.toString(),
  c.lerp(0.2, hsl),
  c.interp(hsl)(0.2),
  c.lighten(0.2),
  c.darken(0.2),
  c.withOpacity(0.2),
  c.light,
  c.dark,
  c.realize(API.ColorMode.LIGHT),
  API.Color.from8Bit(255, 0, 0),
];
const opts = [
  API.lerpOptionalColor(0.5, []),
  API.interpOptionalColor([c, hsl])(0.5),
  API.colorsEqual(c, hsl),
];
const fg = new API.ForegroundColor(adaptive);
const fgMethods = [
  fg.color,
  fg.light,
  fg.dark,
  fg.realize(API.ColorMode.DARK),
  fg.toJSON(),
];
const ac = new API.AdaptiveColor(c, hsl);
const acMethods = [
  ac.light,
  ac.dark,
  ac.realize(API.ColorMode.LIGHT),
  ac.equals(ac),
  ac.toJSON(),
  API.AdaptiveColor.forId("adaptive-blue"),
];
const schemas = [
  API.zBasicColor.parse([1, 0, 0]),
  API.zAdaptiveColor.parse({ light: "red", dark: "blue" }),
  API.zNamedBasicColor.parse("red"),
  API.zNamedAdaptiveColor.parse("adaptive-red"),
  API.zColor.parse("red"),
  API.zColorModePreference.parse(API.ColorModePreference.SYSTEM),
];
const functions = [API.parseColor("red")];
// @ts-expect-error fromHsl takes a number of turns, not an angle-like object.
API.Color.fromHsl({ normalized: { t: 0 } }, 1, 0.5);
// @ts-expect-error invalid color components
new API.Color("red");
// @ts-expect-error realization requires a ColorMode
fg.realize("other");
// @ts-expect-error adaptive color requires concrete Color instances
new API.AdaptiveColor("red", c);
void [
  constructors,
  hsl,
  getters,
  methods,
  opts,
  fgMethods,
  acMethods,
  schemas,
  functions,
];

const publicConstants = [
  API.zColor,
  API.zBasicColor,
  API.COLOR_BLACK,
  API.COLOR_WHITE,
  API.COLOR_GRAY,
  API.COLOR_RED,
  API.COLOR_GREEN,
  API.COLOR_BLUE,
  API.COLOR_YELLOW,
  API.COLOR_CYAN,
  API.COLOR_MAGENTA,
  API.COLOR_ORANGE,
  API.COLOR_PURPLE,
  API.COLOR_VIOLET,
  API.COLOR_TRANSPARENT,
  API.COLORS_BY_NAME,
  API.COLOR_NAMES,
  API.zNamedBasicColor,
  API.zColorModePreference,
  API.zAdaptiveColor,
  API.ADAPTIVE_FOREGROUND,
  API.ADAPTIVE_RED,
  API.ADAPTIVE_ORANGE,
  API.ADAPTIVE_YELLOW,
  API.ADAPTIVE_GREEN,
  API.ADAPTIVE_MINT,
  API.ADAPTIVE_TEAL,
  API.ADAPTIVE_CYAN,
  API.ADAPTIVE_BLUE,
  API.ADAPTIVE_INDIGO,
  API.ADAPTIVE_PURPLE,
  API.ADAPTIVE_PINK,
  API.ADAPTIVE_BROWN,
  API.ADAPTIVE_GRAY,
  API.ADAPTIVE_BLACK,
  API.ADAPTIVE_WHITE,
  API.ADAPTIVE_GRAY_2,
  API.ADAPTIVE_GRAY_3,
  API.ADAPTIVE_GRAY_4,
  API.ADAPTIVE_GRAY_5,
  API.ADAPTIVE_GRAY_6,
  API.ADAPTIVE_SECONDARY_FOREGROUND,
  API.ADAPTIVE_TERTIARY_FOREGROUND,
  API.ADAPTIVE_FILL,
  API.ADAPTIVE_SECONDARY_FILL,
  API.ADAPTIVE_TERTIARY_FILL,
  API.ADAPTIVE_QUATERNARY_FILL,
  API.ADAPTIVE_BACKGROUND,
  API.ADAPTIVE_SECONDARY_BACKGROUND,
  API.ADAPTIVE_TERTIARY_BACKGROUND,
  API.ADAPTIVE_GROUPED_BACKGROUND,
  API.ADAPTIVE_SECONDARY_GROUPED_BACKGROUND,
  API.ADAPTIVE_TERTIARY_GROUPED_BACKGROUND,
  API.ADAPTIVE_COLORS_BY_NAME,
  API.ADAPTIVE_COLOR_NAMES,
  API.zNamedAdaptiveColor,
];
void publicConstants;
