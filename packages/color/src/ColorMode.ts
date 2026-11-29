import { z } from "zod";

export enum ColorMode {
  LIGHT = "light",
  DARK = "dark",
}

export enum ColorModePreference {
  LIGHT = "light",
  DARK = "dark",
  SYSTEM = "system",
}

/** Zod schema for validating ColorModePreference values */
export const zColorModePreference = z.enum(ColorModePreference);
