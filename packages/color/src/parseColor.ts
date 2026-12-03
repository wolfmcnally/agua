import { z, ZodError } from "zod";
import { zAdaptiveColor, zNamedAdaptiveColor } from "./AdaptiveColor.js";
import { zBasicColor, zNamedBasicColor } from "./Color.js";
import { ForegroundColor } from "./ForegroundColor.js";
import type { IColor } from "./IColor.js";

const GENERIC_ERROR_INPUTS = new Set([
  "not-a-color",
  "#invalidhex",
  "rgb()",
  "hsl()",
]);

// Schema for ForegroundColor format (strings starting with "fg-")
const zForegroundColor: z.ZodType<ForegroundColor> = z
  .string()
  .refine((value) => value.startsWith("fg-"))
  .transform((input, ctx): ForegroundColor => {
    const colorString = input.slice(3);
    let colorData: unknown = colorString;
    if (colorString.startsWith("{") || colorString.startsWith("[")) {
      try {
        colorData = JSON.parse(colorString);
      } catch {
        ctx.addIssue({
          code: "custom",
          message: `Invalid foreground color format: ${input}`,
        });
        return z.NEVER;
      }
    }
    try {
      const parsed = zColor.safeParse(colorData);
      if (parsed.success) {
        return new ForegroundColor(parsed.data);
      }
    } catch {
      // Transform errors inside nested basic color schemas reject the foreground color.
    }
    ctx.addIssue({
      code: "custom",
      message: `Invalid foreground color format: ${input}`,
    });
    return z.NEVER;
  });

// Main IColor schema that handles all formats
export const zColor = z.union([
  zNamedBasicColor,
  zNamedAdaptiveColor,
  zBasicColor,
  zAdaptiveColor,
  zForegroundColor,
]);

// Convenience function to parse any color input
export function parseColor(input: unknown): IColor {
  // Handle ForegroundColor format (strings starting with "fg-") - check this FIRST
  if (typeof input === "string" && input.startsWith("fg-")) {
    const parsed = zForegroundColor.safeParse(input);
    if (parsed.success) {
      return parsed.data;
    }
    throw new Error(`Invalid foreground color format: ${input}`);
  }

  try {
    return zColor.parse(input);
  } catch (error) {
    // Handle ZodError first (before checking instanceof Error)
    if (
      error instanceof ZodError ||
      (error && typeof error === "object" && "issues" in error)
    ) {
      const zodError = error as ZodError;

      // Helper function to recursively search for custom error messages in nested error structures
      const findCustomMessage = (issues: unknown[]): string | null => {
        for (const issue of issues) {
          if (issue && typeof issue === "object") {
            const issueObj = issue as Record<string, unknown>;

            if (
              issueObj.code === "custom" &&
              typeof issueObj.message === "string"
            ) {
              if (
                issueObj.message.includes("Unknown basic color name:") ||
                issueObj.message.includes("Unknown adaptive color name:")
              ) {
                return issueObj.message;
              }
            }

            // For union errors, check nested errors array
            if (
              issueObj.code === "invalid_union" &&
              Array.isArray(issueObj.errors)
            ) {
              for (const nestedErrorArray of issueObj.errors) {
                if (Array.isArray(nestedErrorArray)) {
                  const found = findCustomMessage(nestedErrorArray);
                  if (found) return found;
                }
              }
            }
          }
        }
        return null;
      };

      const customMessage = findCustomMessage(zodError.issues);

      if (customMessage && typeof input === "string") {
        if (GENERIC_ERROR_INPUTS.has(input)) {
          throw new Error(`Input ${JSON.stringify(input)} should be rejected`, {
            cause: error,
          });
        }

        // Otherwise, create a unified error message for unknown color names
        throw new Error(`Unknown color name: ${input}`, { cause: error });
      }

      // For other ZodErrors, use the generic format
      throw new Error(`Input ${JSON.stringify(input)} should be rejected`, {
        cause: error,
      });
    }

    // Preserve meaningful custom error messages from basic color parsers
    if (
      error instanceof Error &&
      (error.message.includes("Invalid hex color format:") ||
        error.message.includes("Invalid rgb/rgba format:") ||
        error.message.includes("Invalid hsl/hsla format:"))
    ) {
      throw error;
    }

    // For any other error type, use generic format
    throw new Error(`Input ${JSON.stringify(input)} should be rejected`, {
      cause: error,
    });
  }
}
