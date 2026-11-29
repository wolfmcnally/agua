import type { Color } from "./Color.js";
import type { ColorMode } from "./ColorMode.js";

export interface IColor {
  light: Color;
  dark: Color;

  realize(mode: ColorMode): Color;
  lerp(t: number, end: IColor): IColor;
  toJSON(): unknown;
}
