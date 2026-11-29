import { describe, it } from "node:test";
import { expect } from "./expect.js";
import {
  ADAPTIVE_BLUE,
  ADAPTIVE_COLOR_NAMES,
  ADAPTIVE_FOREGROUND,
  ADAPTIVE_GREEN,
  ADAPTIVE_PURPLE,
  ADAPTIVE_RED,
  AdaptiveColor,
  Color,
  COLOR_BLACK,
  COLOR_BLUE,
  COLOR_GREEN,
  COLOR_MAGENTA,
  COLOR_NAMES,
  COLOR_RED,
  COLOR_TRANSPARENT,
  COLOR_WHITE,
  parseColor,
} from "@wolfmcnally/color";
import { ForegroundColor } from "@wolfmcnally/color";

describe("Color Schema - Named Colors", () => {
  it("should parse static Color constants by name", () => {
    expect(parseColor(COLOR_RED)).toBe(Color.RED);
    expect(parseColor(COLOR_BLUE)).toBe(Color.BLUE);
    expect(parseColor(COLOR_GREEN)).toBe(Color.GREEN);
    expect(parseColor(COLOR_BLACK)).toBe(Color.BLACK);
    expect(parseColor(COLOR_WHITE)).toBe(Color.WHITE);
    expect(parseColor(COLOR_TRANSPARENT)).toBe(Color.TRANSPARENT);
  });

  it("should parse static AdaptiveColor constants by name", () => {
    expect(parseColor(ADAPTIVE_RED)).toBe(AdaptiveColor.RED);
    expect(parseColor(ADAPTIVE_FOREGROUND)).toBe(AdaptiveColor.FOREGROUND);
    expect(parseColor(ADAPTIVE_GREEN)).toBe(AdaptiveColor.GREEN);
    expect(parseColor(ADAPTIVE_PURPLE)).toBe(AdaptiveColor.PURPLE);
  });

  it("should reject unknown color names", () => {
    expect(() => parseColor("unknown-color")).toThrow(
      "Unknown color name: unknown-color",
    );
    expect(() => parseColor(COLOR_MAGENTA)).not.toThrow(); // This should work
    expect(() => parseColor("lime")).toThrow(); // This doesn't exist in our constants
  });

  it("should list all available color names", () => {
    expect(COLOR_NAMES).toContain(COLOR_RED);
    expect(COLOR_NAMES).toContain(COLOR_BLUE);
    expect(COLOR_NAMES).toContain(COLOR_TRANSPARENT);

    expect(ADAPTIVE_COLOR_NAMES).toContain(ADAPTIVE_RED);
    expect(ADAPTIVE_COLOR_NAMES).toContain(ADAPTIVE_BLUE);
    expect(ADAPTIVE_COLOR_NAMES).toContain(ADAPTIVE_FOREGROUND);
  });
});

describe("Color Schema - Hex Colors", () => {
  it("should parse short hex colors (#RGB)", () => {
    const red = parseColor("#f00") as Color;
    expect(red).toBeInstanceOf(Color);
    expect(red.red).toBeCloseTo(1);
    expect(red.green).toBeCloseTo(0);
    expect(red.blue).toBeCloseTo(0);
    expect(red.alpha).toBeCloseTo(1);

    const white = parseColor("#fff") as Color;
    expect(white.red).toBeCloseTo(1);
    expect(white.green).toBeCloseTo(1);
    expect(white.blue).toBeCloseTo(1);
  });

  it("should parse standard hex colors (#RRGGBB)", () => {
    const red = parseColor("#ff0000") as Color;
    expect(red).toBeInstanceOf(Color);
    expect(red.red).toBeCloseTo(1);
    expect(red.green).toBeCloseTo(0);
    expect(red.blue).toBeCloseTo(0);

    const gray = parseColor("#808080") as Color;
    expect(gray.red).toBeCloseTo(0.5, 2);
    expect(gray.green).toBeCloseTo(0.5, 2);
    expect(gray.blue).toBeCloseTo(0.5, 2);
  });

  it("should parse hex colors with alpha (#RRGGBBAA)", () => {
    const semiTransparentRed = parseColor("#ff000080") as Color;
    expect(semiTransparentRed).toBeInstanceOf(Color);
    expect(semiTransparentRed.red).toBeCloseTo(1);
    expect(semiTransparentRed.green).toBeCloseTo(0);
    expect(semiTransparentRed.blue).toBeCloseTo(0);
    expect(semiTransparentRed.alpha).toBeCloseTo(0.5, 2);
  });

  it("should parse hex colors without # prefix", () => {
    const red = parseColor("ff0000") as Color;
    expect(red).toBeInstanceOf(Color);
    expect(red.red).toBeCloseTo(1);
    expect(red.green).toBeCloseTo(0);
    expect(red.blue).toBeCloseTo(0);
  });

  it("should reject invalid hex colors", () => {
    expect(() => parseColor("#gg0000")).toThrow();
    expect(() => parseColor("#ff00")).toThrow(); // Wrong length
    expect(() => parseColor("#ff00000")).toThrow(); // Wrong length
  });
});

describe("Color Schema - RGB/RGBA Colors", () => {
  it("should parse rgb() colors", () => {
    const red = parseColor("rgb(255, 0, 0)") as Color;
    expect(red).toBeInstanceOf(Color);
    expect(red.red).toBeCloseTo(1);
    expect(red.green).toBeCloseTo(0);
    expect(red.blue).toBeCloseTo(0);
    expect(red.alpha).toBeCloseTo(1);
  });

  it("should parse rgba() colors", () => {
    const semiTransparentRed = parseColor("rgba(255, 0, 0, 0.5)") as Color;
    expect(semiTransparentRed).toBeInstanceOf(Color);
    expect(semiTransparentRed.red).toBeCloseTo(1);
    expect(semiTransparentRed.green).toBeCloseTo(0);
    expect(semiTransparentRed.blue).toBeCloseTo(0);
    expect(semiTransparentRed.alpha).toBeCloseTo(0.5);
  });

  it("should handle rgb() with extra whitespace", () => {
    const red = parseColor("rgb( 255 , 0 , 0 )") as Color;
    expect(red).toBeInstanceOf(Color);
    expect(red.red).toBeCloseTo(1);
  });

  it("should reject invalid rgb/rgba formats", () => {
    expect(() => parseColor("rgb(255, 0)")).toThrow(); // Missing component
    expect(() => parseColor("rgb(255, 0, 0, 0, 0)")).toThrow(); // Too many components
    expect(() => parseColor("rgb(not, a, number)")).toThrow(); // Invalid numbers
  });
});

describe("Color Schema - HSL/HSLA Colors", () => {
  it("should parse hsl() colors", () => {
    // Red: hue 0, full saturation, 50% lightness
    const red = parseColor("hsl(0, 100%, 50%)") as Color;
    expect(red).toBeInstanceOf(Color);
    expect(red.red).toBeCloseTo(1, 1);
    expect(red.green).toBeCloseTo(0, 1);
    expect(red.blue).toBeCloseTo(0, 1);

    // Blue: hue 240, full saturation, 50% lightness
    const blue = parseColor("hsl(240, 100%, 50%)") as Color;
    expect(blue.red).toBeCloseTo(0, 1);
    expect(blue.green).toBeCloseTo(0, 1);
    expect(blue.blue).toBeCloseTo(1, 1);
  });

  it("should parse hsla() colors", () => {
    const semiTransparentRed = parseColor("hsla(0, 100%, 50%, 0.5)") as Color;
    expect(semiTransparentRed).toBeInstanceOf(Color);
    expect(semiTransparentRed.red).toBeCloseTo(1, 1);
    expect(semiTransparentRed.alpha).toBeCloseTo(0.5);
  });

  it("should handle hsl() with extra whitespace", () => {
    const red = parseColor("hsl( 0 , 100% , 50% )") as Color;
    expect(red).toBeInstanceOf(Color);
    expect(red.red).toBeCloseTo(1, 1);
  });

  it("should handle various hue values", () => {
    // Test hue wrapping (360 degrees = 0 degrees)
    const red1 = parseColor("hsl(0, 100%, 50%)") as Color;
    const red2 = parseColor("hsl(360, 100%, 50%)") as Color;
    expect(red1.red).toBeCloseTo(red2.red, 1);
    expect(red1.green).toBeCloseTo(red2.green, 1);
    expect(red1.blue).toBeCloseTo(red2.blue, 1);
  });
});

describe("Color Schema - JSON Formats", () => {
  it("should parse Color JSON format (array of 3-4 numbers)", () => {
    const red = parseColor([1, 0, 0]) as Color;
    expect(red).toBeInstanceOf(Color);
    expect(red.red).toBe(1);
    expect(red.green).toBe(0);
    expect(red.blue).toBe(0);
    expect(red.alpha).toBe(1); // Default alpha

    const semiTransparentRed = parseColor([1, 0, 0, 0.5]) as Color;
    expect(semiTransparentRed.alpha).toBe(0.5);
  });

  it("should parse AdaptiveColor JSON format", () => {
    const adaptiveRed = parseColor({
      light: [1, 0, 0, 1],
      dark: [0.8, 0, 0, 1],
    }) as AdaptiveColor;

    expect(adaptiveRed).toBeInstanceOf(AdaptiveColor);
    expect(adaptiveRed.light.red).toBe(1);
    expect(adaptiveRed.dark.red).toBe(0.8);
  });

  it("should reject invalid JSON formats", () => {
    expect(() => parseColor([1, 0])).toThrow(); // Too few components
    expect(() => parseColor([1, 0, 0, 0, 0])).toThrow(); // Too many components
    expect(() => parseColor(["red", 0, 0])).toThrow(); // Invalid number
  });
});

describe("Color Schema - Mixed Format Tests", () => {
  it("should handle all supported formats through the main schema", () => {
    const inputs: [unknown, string][] = [
      ["red", "named color"],
      [ADAPTIVE_BLUE, "adaptive named color"],
      ["#ff0000", "hex color"],
      ["rgb(255, 0, 0)", "rgb color"],
      ["hsl(0, 100%, 50%)", "hsl color"],
      [[1, 0, 0], "Color JSON"],
      [{ light: [1, 0, 0], dark: [0.8, 0, 0] }, "AdaptiveColor JSON"],
    ];

    inputs.forEach(([input, description]) => {
      expect(() => parseColor(input)).not.toThrow(
        `${description} should parse successfully`,
      );
      const result = parseColor(input);
      expect(result).toBeDefined();
      expect(typeof result.realize).toBe("function"); // Should implement IColor
    });
  });

  it("should maintain color equality for equivalent formats", () => {
    // These should all represent the same red color
    const redNamed = parseColor("red") as Color;
    const redHex = parseColor("#ff0000") as Color;
    const redRgb = parseColor("rgb(255, 0, 0)") as Color;
    const redHsl = parseColor("hsl(0, 100%, 50%)") as Color;
    const redJson = parseColor([1, 0, 0]) as Color;

    // They should be equivalent (within floating point precision)
    expect(redHex.red).toBeCloseTo(redRgb.red, 2);
    expect(redHex.green).toBeCloseTo(redRgb.green, 2);
    expect(redHex.blue).toBeCloseTo(redRgb.blue, 2);

    expect(redHsl.red).toBeCloseTo(redRgb.red, 1);
    expect(redHsl.green).toBeCloseTo(redRgb.green, 1);
    expect(redHsl.blue).toBeCloseTo(redRgb.blue, 1);

    expect(redJson.red).toBe(redRgb.red);
    expect(redJson.green).toBe(redRgb.green);
    expect(redJson.blue).toBe(redRgb.blue);

    // The named color should be exactly the same object
    expect(redNamed).toBe(Color.RED);
  });

  it("should reject completely invalid inputs", () => {
    const invalidInputs = [
      null,
      undefined,
      42,
      true,
      "not-a-color",
      "#invalidhex",
      "rgb()",
      "hsl()",
      [],
      {},
      { not: "valid" },
    ];

    invalidInputs.forEach((input) => {
      expect(() => parseColor(input)).toThrow(
        `Input ${JSON.stringify(input)} should be rejected`,
      );
    });
  });
});

describe("Color Schema - HSL Support in AdaptiveColor", () => {
  it("should parse AdaptiveColor with HSL strings for light and dark", () => {
    const testData = {
      light: "hsl(0, 100%, 50%)", // Pure red
      dark: "hsl(0, 100%, 30%)", // Darker red
    };

    const result = parseColor(testData);
    expect(result).toBeInstanceOf(AdaptiveColor);

    const adaptiveColor = result as AdaptiveColor;

    // Check light color (should be pure red)
    expect(adaptiveColor.light).toBeInstanceOf(Color);
    expect(adaptiveColor.light.red).toBeCloseTo(1, 1);
    expect(adaptiveColor.light.green).toBeCloseTo(0, 1);
    expect(adaptiveColor.light.blue).toBeCloseTo(0, 1);

    // Check dark color (should be darker red)
    expect(adaptiveColor.dark).toBeInstanceOf(Color);
    expect(adaptiveColor.dark.red).toBeCloseTo(0.6, 1); // 30% lightness
    expect(adaptiveColor.dark.green).toBeCloseTo(0, 1);
    expect(adaptiveColor.dark.blue).toBeCloseTo(0, 1);
  });

  it("should parse AdaptiveColor with mixed formats", () => {
    const testData = {
      light: "#0080ff", // Hex format
      dark: "hsl(210, 100%, 30%)", // HSL format
    };

    const result = parseColor(testData);
    expect(result).toBeInstanceOf(AdaptiveColor);

    const adaptiveColor = result as AdaptiveColor;
    expect(adaptiveColor.light).toBeInstanceOf(Color);
    expect(adaptiveColor.dark).toBeInstanceOf(Color);
  });

  it("should parse AdaptiveColor with HSLA (with alpha)", () => {
    const testData = {
      light: "hsla(120, 100%, 50%, 0.8)", // Semi-transparent green
      dark: "hsla(120, 100%, 25%, 0.9)", // Dark semi-transparent green
    };

    const result = parseColor(testData);
    expect(result).toBeInstanceOf(AdaptiveColor);

    const adaptiveColor = result as AdaptiveColor;

    // Check alpha values
    expect(adaptiveColor.light.alpha).toBeCloseTo(0.8, 1);
    expect(adaptiveColor.dark.alpha).toBeCloseTo(0.9, 1);
  });
});

describe("Color Schema - ForegroundColor Support", () => {
  it("should parse ForegroundColor format (fg- prefix)", () => {
    // Test with a basic color
    const fgRed = parseColor("fg-red");
    expect(fgRed).toBeInstanceOf(ForegroundColor);

    const fgRedColor = fgRed as ForegroundColor;
    expect(fgRedColor.color).toBe(Color.RED);

    // Test with a hex color
    const fgHex = parseColor("fg-#ff0000");
    expect(fgHex).toBeInstanceOf(ForegroundColor);

    // Test with an adaptive color
    const fgAdaptive = parseColor("fg-adaptive-red");
    expect(fgAdaptive).toBeInstanceOf(ForegroundColor);

    const fgAdaptiveColor = fgAdaptive as ForegroundColor;
    expect(fgAdaptiveColor.color).toBe(AdaptiveColor.RED);
  });

  it("should round-trip with ForegroundColor.toJSON()", () => {
    // Create a ForegroundColor with a basic color
    const originalFg = new ForegroundColor(Color.BLUE);
    const json = originalFg.toJSON();
    const parsed = parseColor(json);

    expect(parsed).toBeInstanceOf(ForegroundColor);
    const parsedFg = parsed as ForegroundColor;
    expect(parsedFg.color).toBe(Color.BLUE);

    // Create a ForegroundColor with an adaptive color
    const originalFgAdaptive = new ForegroundColor(AdaptiveColor.GREEN);
    const jsonAdaptive = originalFgAdaptive.toJSON();
    const parsedAdaptive = parseColor(jsonAdaptive);

    expect(parsedAdaptive).toBeInstanceOf(ForegroundColor);
    const parsedFgAdaptive = parsedAdaptive as ForegroundColor;
    expect(parsedFgAdaptive.color).toBe(AdaptiveColor.GREEN);

    // Test double round-trip
    const doubleRoundTrip = parseColor(parsedFg.toJSON());
    expect(doubleRoundTrip).toBeInstanceOf(ForegroundColor);
    const doubleRoundTripFg = doubleRoundTrip as ForegroundColor;
    expect(doubleRoundTripFg.color).toBe(Color.BLUE);
  });

  it("should handle ForegroundColor with custom Color instances", () => {
    // Create a custom color and foreground color
    const customColor = new Color(0.5, 0.3, 0.8, 0.9);
    const fg = new ForegroundColor(customColor);

    // Test round-trip
    const json = fg.toJSON();
    const parsed = parseColor(json);

    expect(parsed).toBeInstanceOf(ForegroundColor);
    const parsedFg = parsed as ForegroundColor;

    // Check that the underlying color is the same by comparing the JSON representations
    expect(parsedFg.color.toJSON()).toEqual(customColor.toJSON());

    // Also test that the ForegroundColor behaves the same way
    expect(parsedFg.light.red).toBeCloseTo(fg.light.red, 5);
    expect(parsedFg.light.green).toBeCloseTo(fg.light.green, 5);
    expect(parsedFg.light.blue).toBeCloseTo(fg.light.blue, 5);
    expect(parsedFg.light.alpha).toBeCloseTo(fg.light.alpha, 5);

    expect(parsedFg.dark.red).toBeCloseTo(fg.dark.red, 5);
    expect(parsedFg.dark.green).toBeCloseTo(fg.dark.green, 5);
    expect(parsedFg.dark.blue).toBeCloseTo(fg.dark.blue, 5);
    expect(parsedFg.dark.alpha).toBeCloseTo(fg.dark.alpha, 5);
  });

  it("should reject invalid fg- prefixed strings", () => {
    expect(() => parseColor("fg-invalid-color")).toThrow(
      "Invalid foreground color format: fg-invalid-color",
    );
    expect(() => parseColor("fg-{")).toThrow(
      "Invalid foreground color format: fg-{",
    );
    expect(() => parseColor("fg-not-a-valid-color")).toThrow();
  });

  it("should generate correct formats without extra quotes", () => {
    // Test basic color generates fg-colorname format
    const fgRed = new ForegroundColor(Color.RED);
    expect(fgRed.toJSON()).toBe("fg-red");

    // Test adaptive color generates fg-adaptive-colorname format
    const fgAdaptive = new ForegroundColor(AdaptiveColor.BLUE);
    expect(fgAdaptive.toJSON()).toBe("fg-adaptive-blue");

    // Test custom color generates fg-#hexcolor format (Color.toJSON() converts to hex)
    const customColor = new Color(0.5, 0.3, 0.8);
    const fgCustom = new ForegroundColor(customColor);
    expect(fgCustom.toJSON()).toBe("fg-#804dcc");

    // Test with a unique hex color that doesn't match any named color
    const hexColor = parseColor("#123456") as Color; // Random color that has no name
    const fgHex = new ForegroundColor(hexColor);
    expect(fgHex.toJSON()).toBe("fg-#123456");
  });
});
