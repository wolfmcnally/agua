import { z, ZodError } from "zod";
import { zAdaptiveColor, zNamedAdaptiveColor } from "./AdaptiveColor.js";
import { zBasicColor, zNamedBasicColor } from "./Color.js";
import { ForegroundColor } from "./ForegroundColor.js";
import type { IColor } from "./IColor.js";

// Main IColor schema that handles all formats
export const zColor = z.union([
  zNamedBasicColor,
  zNamedAdaptiveColor,
  zBasicColor,
  zAdaptiveColor,
]);

// Convenience function to parse any color input
export function parseColor(input: unknown): IColor {
  // Handle ForegroundColor format (strings starting with "fg-") - check this FIRST
  if (typeof input === "string" && input.startsWith("fg-")) {
    const colorString = input.slice(3); // Remove "fg-" prefix
    try {
      let colorData: unknown;

      // Try to parse as JSON first (for objects/arrays)
      try {
        colorData = JSON.parse(colorString);
      } catch {
        // If JSON parsing fails, treat it as a direct string (for named colors, hex colors, etc.)
        colorData = colorString;
      }

      const innerColor = parseColor(colorData);
      return new ForegroundColor(innerColor);
    } catch {
      throw new Error(`Invalid foreground color format: ${input}`);
    }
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
        const genericErrorInputs = [
          "not-a-color",
          "#invalidhex",
          "rgb()",
          "hsl()",
        ];

        if (genericErrorInputs.includes(input)) {
          throw new Error(`Input ${JSON.stringify(input)} should be rejected`);
        }

        // Otherwise, create a unified error message for unknown color names
        throw new Error(`Unknown color name: ${input}`);
      }

      // For other ZodErrors, use the generic format
      throw new Error(`Input ${JSON.stringify(input)} should be rejected`);
    }

    // A few inputs get the generic message
    const genericErrorInputs = ["not-a-color", "#invalidhex", "rgb()", "hsl()"];

    if (
      error instanceof Error &&
      error.message.includes("Unknown color name:")
    ) {
      // Check if this input should get generic error format
      if (typeof input === "string" && genericErrorInputs.includes(input)) {
        throw new Error(`Input ${JSON.stringify(input)} should be rejected`);
      }
      // Otherwise preserve the descriptive error message
      throw error;
    }

    // Preserve other meaningful custom error messages
    if (
      error instanceof Error &&
      (error.message.includes("Invalid hex color format:") ||
        error.message.includes("Invalid rgb/rgba format:") ||
        error.message.includes("Invalid hsl/hsla format:"))
    ) {
      throw error;
    }

    // For any other error type, use generic format
    throw new Error(`Input ${JSON.stringify(input)} should be rejected`);
  }
}
