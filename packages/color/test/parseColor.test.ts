import assert from "node:assert/strict";
import { describe, it } from "node:test";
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
  ForegroundColor,
  parseColor,
} from "@wolfmcnally/color";

function assertClose(actual: number, expected: number, eps = 1e-6): void {
  assert.ok(
    Math.abs(actual - expected) <= eps,
    `${actual} is not within ${eps} of ${expected}`,
  );
}

describe("Color Schema - Named Colors", () => {
  it("should parse static Color constants by name", () => {
    assert.equal(parseColor(COLOR_RED), Color.RED);
    assert.equal(parseColor(COLOR_BLUE), Color.BLUE);
    assert.equal(parseColor(COLOR_GREEN), Color.GREEN);
    assert.equal(parseColor(COLOR_BLACK), Color.BLACK);
    assert.equal(parseColor(COLOR_WHITE), Color.WHITE);
    assert.equal(parseColor(COLOR_TRANSPARENT), Color.TRANSPARENT);
  });

  it("should parse static AdaptiveColor constants by name", () => {
    assert.equal(parseColor(ADAPTIVE_RED), AdaptiveColor.RED);
    assert.equal(parseColor(ADAPTIVE_FOREGROUND), AdaptiveColor.FOREGROUND);
    assert.equal(parseColor(ADAPTIVE_GREEN), AdaptiveColor.GREEN);
    assert.equal(parseColor(ADAPTIVE_PURPLE), AdaptiveColor.PURPLE);
  });

  it("should reject unknown color names", () => {
    assert.throws(
      () => parseColor("unknown-color"),
      /Unknown color name: unknown-color/,
    );
    assert.equal(parseColor(COLOR_MAGENTA), Color.MAGENTA);
    assert.throws(() => parseColor("lime"), /Unknown color name: lime/);
  });

  it("should list all available color names", () => {
    assert.ok(COLOR_NAMES.includes(COLOR_RED));
    assert.ok(COLOR_NAMES.includes(COLOR_BLUE));
    assert.ok(COLOR_NAMES.includes(COLOR_TRANSPARENT));

    assert.ok(ADAPTIVE_COLOR_NAMES.includes(ADAPTIVE_RED));
    assert.ok(ADAPTIVE_COLOR_NAMES.includes(ADAPTIVE_BLUE));
    assert.ok(ADAPTIVE_COLOR_NAMES.includes(ADAPTIVE_FOREGROUND));
  });
});

describe("Color Schema - Hex Colors", () => {
  it("should parse short hex colors (#RGB)", () => {
    const red = parseColor("#f00") as Color;
    assert.ok(red instanceof Color);
    assert.ok(red.equals(Color.RED));

    const white = parseColor("#fff") as Color;
    assert.ok(white.equals(Color.WHITE));
  });

  it("should parse standard hex colors (#RRGGBB)", () => {
    const red = parseColor("#ff0000") as Color;
    assert.ok(red instanceof Color);
    assert.ok(red.equals(Color.RED));

    const gray = parseColor("#808080") as Color;
    assert.equal(gray.red, 128 / 255);
    assert.equal(gray.green, 128 / 255);
    assert.equal(gray.blue, 128 / 255);
  });

  it("should parse hex colors with alpha (#RRGGBBAA)", () => {
    const semiTransparentRed = parseColor("#ff000080") as Color;
    assert.ok(semiTransparentRed instanceof Color);
    assert.equal(semiTransparentRed.red, 1);
    assert.equal(semiTransparentRed.green, 0);
    assert.equal(semiTransparentRed.blue, 0);
    assert.equal(semiTransparentRed.alpha, 128 / 255);
  });

  it("should parse hex colors without # prefix", () => {
    const red = parseColor("ff0000") as Color;
    assert.ok(red instanceof Color);
    assert.ok(red.equals(Color.RED));
  });

  it("should reject invalid hex colors", () => {
    assert.throws(() => parseColor("#gg0000"));
    assert.throws(() => parseColor("#ff00"));
    assert.throws(() => parseColor("#ff00000"));
  });
});

describe("Color Schema - RGB/RGBA Colors", () => {
  it("should parse rgb() colors", () => {
    const red = parseColor("rgb(255, 0, 0)") as Color;
    assert.ok(red instanceof Color);
    assert.ok(red.equals(Color.RED));
  });

  it("should parse rgba() colors", () => {
    const semiTransparentRed = parseColor("rgba(255, 0, 0, 0.5)") as Color;
    assert.ok(semiTransparentRed instanceof Color);
    assert.ok(semiTransparentRed.equals(new Color(1, 0, 0, 0.5)));
  });

  it("should handle rgb() with extra whitespace", () => {
    const red = parseColor("rgb( 255 , 0 , 0 )") as Color;
    assert.ok(red instanceof Color);
    assert.ok(red.equals(Color.RED));
  });

  it("should reject invalid rgb/rgba formats", () => {
    assert.throws(() => parseColor("rgb(255, 0)"));
    assert.throws(() => parseColor("rgb(255, 0, 0, 0, 0)"));
    assert.throws(() => parseColor("rgb(not, a, number)"));
  });
});

describe("Color Schema - HSL/HSLA Colors", () => {
  it("should parse hsl() colors", () => {
    const red = parseColor("hsl(0, 100%, 50%)") as Color;
    assert.ok(red instanceof Color);
    assertClose(red.red, 1);
    assertClose(red.green, 0);
    assertClose(red.blue, 0);

    const blue = parseColor("hsl(240, 100%, 50%)") as Color;
    assertClose(blue.red, 0);
    assertClose(blue.green, 0);
    assertClose(blue.blue, 1);
  });

  it("should parse hsla() colors", () => {
    const semiTransparentRed = parseColor("hsla(0, 100%, 50%, 0.5)") as Color;
    assert.ok(semiTransparentRed instanceof Color);
    assertClose(semiTransparentRed.red, 1);
    assertClose(semiTransparentRed.green, 0);
    assertClose(semiTransparentRed.blue, 0);
    assert.equal(semiTransparentRed.alpha, 0.5);
  });

  it("should handle hsl() with extra whitespace", () => {
    const red = parseColor("hsl( 0 , 100% , 50% )") as Color;
    assert.ok(red instanceof Color);
    assertClose(red.red, 1);
  });

  it("should handle various hue values", () => {
    const red1 = parseColor("hsl(0, 100%, 50%)") as Color;
    const red2 = parseColor("hsl(360, 100%, 50%)") as Color;
    assertClose(red1.red, red2.red);
    assertClose(red1.green, red2.green);
    assertClose(red1.blue, red2.blue);
  });
});

describe("Color Schema - JSON Formats", () => {
  it("should parse Color JSON format (array of 3-4 numbers)", () => {
    const red = parseColor([1, 0, 0]) as Color;
    assert.ok(red instanceof Color);
    assert.ok(red.equals(Color.RED));

    const semiTransparentRed = parseColor([1, 0, 0, 0.5]) as Color;
    assert.equal(semiTransparentRed.alpha, 0.5);
  });

  it("should parse AdaptiveColor JSON format", () => {
    const adaptiveRed = parseColor({
      light: [1, 0, 0, 1],
      dark: [0.8, 0, 0, 1],
    }) as AdaptiveColor;

    assert.ok(adaptiveRed instanceof AdaptiveColor);
    assert.equal(adaptiveRed.light.red, 1);
    assert.equal(adaptiveRed.dark.red, 0.8);
  });

  it("should reject invalid JSON formats", () => {
    assert.throws(() => parseColor([1, 0]));
    assert.throws(() => parseColor([1, 0, 0, 0, 0]));
    assert.throws(() => parseColor(["red", 0, 0]));
  });
});

describe("Color Schema - Mixed Format Tests", () => {
  it("should maintain color equality for equivalent formats", () => {
    const redNamed = parseColor("red") as Color;
    const redHex = parseColor("#ff0000") as Color;
    const redRgb = parseColor("rgb(255, 0, 0)") as Color;
    const redHsl = parseColor("hsl(0, 100%, 50%)") as Color;
    const redJson = parseColor([1, 0, 0]) as Color;

    assert.ok(redHex.equals(redRgb));
    assert.ok(redHsl.equals(redRgb));
    assert.ok(redJson.equals(redRgb));
    assert.equal(redNamed, Color.RED);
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

    for (const input of invalidInputs) {
      assert.throws(() => parseColor(input), {
        message: `Input ${JSON.stringify(input)} should be rejected`,
      });
    }
  });
});

describe("Color Schema - HSL Support in AdaptiveColor", () => {
  it("should parse AdaptiveColor with HSL strings for light and dark", () => {
    const adaptiveColor = parseColor({
      light: "hsl(0, 100%, 50%)",
      dark: "hsl(0, 100%, 30%)",
    }) as AdaptiveColor;
    assert.ok(adaptiveColor instanceof AdaptiveColor);

    assertClose(adaptiveColor.light.red, 1);
    assertClose(adaptiveColor.light.green, 0);
    assertClose(adaptiveColor.light.blue, 0);

    assertClose(adaptiveColor.dark.red, 0.6);
    assertClose(adaptiveColor.dark.green, 0);
    assertClose(adaptiveColor.dark.blue, 0);
  });

  it("should parse AdaptiveColor with mixed formats", () => {
    const adaptiveColor = parseColor({
      light: "#0080ff",
      dark: "hsl(210, 100%, 30%)",
    }) as AdaptiveColor;
    assert.ok(adaptiveColor instanceof AdaptiveColor);

    assert.equal(adaptiveColor.light.red, 0);
    assert.equal(adaptiveColor.light.green, 128 / 255);
    assert.equal(adaptiveColor.light.blue, 1);

    assertClose(adaptiveColor.dark.red, 0);
    assertClose(adaptiveColor.dark.green, 0.3);
    assertClose(adaptiveColor.dark.blue, 0.6);
  });

  it("should parse AdaptiveColor with HSLA (with alpha)", () => {
    const adaptiveColor = parseColor({
      light: "hsla(120, 100%, 50%, 0.8)",
      dark: "hsla(120, 100%, 25%, 0.9)",
    }) as AdaptiveColor;
    assert.ok(adaptiveColor instanceof AdaptiveColor);

    assertClose(adaptiveColor.light.green, 1);
    assert.equal(adaptiveColor.light.alpha, 0.8);
    assertClose(adaptiveColor.dark.green, 0.5);
    assert.equal(adaptiveColor.dark.alpha, 0.9);
  });
});

describe("Color Schema - ForegroundColor Support", () => {
  it("should parse ForegroundColor format (fg- prefix)", () => {
    const fgRed = parseColor("fg-red") as ForegroundColor;
    assert.ok(fgRed instanceof ForegroundColor);
    assert.equal(fgRed.color, Color.RED);

    const fgHex = parseColor("fg-#ff0000") as ForegroundColor;
    assert.ok(fgHex instanceof ForegroundColor);
    assert.ok((fgHex.color as Color).equals(Color.RED));

    const fgAdaptive = parseColor("fg-adaptive-red") as ForegroundColor;
    assert.ok(fgAdaptive instanceof ForegroundColor);
    assert.equal(fgAdaptive.color, AdaptiveColor.RED);
  });

  it("should round-trip with ForegroundColor.toJSON()", () => {
    const originalFg = new ForegroundColor(Color.BLUE);
    const parsedFg = parseColor(originalFg.toJSON()) as ForegroundColor;
    assert.ok(parsedFg instanceof ForegroundColor);
    assert.equal(parsedFg.color, Color.BLUE);

    const originalFgAdaptive = new ForegroundColor(AdaptiveColor.GREEN);
    const parsedFgAdaptive = parseColor(
      originalFgAdaptive.toJSON(),
    ) as ForegroundColor;
    assert.ok(parsedFgAdaptive instanceof ForegroundColor);
    assert.equal(parsedFgAdaptive.color, AdaptiveColor.GREEN);

    const doubleRoundTripFg = parseColor(parsedFg.toJSON()) as ForegroundColor;
    assert.ok(doubleRoundTripFg instanceof ForegroundColor);
    assert.equal(doubleRoundTripFg.color, Color.BLUE);
  });

  it("should handle ForegroundColor with custom Color instances", () => {
    const customColor = new Color(0.5, 0.3, 0.8, 0.9);
    const fg = new ForegroundColor(customColor);
    const parsedFg = parseColor(fg.toJSON()) as ForegroundColor;

    assert.ok(parsedFg instanceof ForegroundColor);
    assert.deepEqual(parsedFg.color.toJSON(), customColor.toJSON());
    assert.ok(parsedFg.light.equals(fg.light));
    assert.ok(parsedFg.dark.equals(fg.dark));
  });

  it("should reject invalid fg- prefixed strings", () => {
    assert.throws(() => parseColor("fg-invalid-color"), {
      message: "Invalid foreground color format: fg-invalid-color",
    });
    assert.throws(() => parseColor("fg-{"), {
      message: "Invalid foreground color format: fg-{",
    });
    assert.throws(() => parseColor("fg-not-a-valid-color"), {
      message: "Invalid foreground color format: fg-not-a-valid-color",
    });
  });

  it("should generate correct formats without extra quotes", () => {
    assert.equal(new ForegroundColor(Color.RED).toJSON(), "fg-red");
    assert.equal(
      new ForegroundColor(AdaptiveColor.BLUE).toJSON(),
      "fg-adaptive-blue",
    );
    assert.equal(
      new ForegroundColor(new Color(0.5, 0.3, 0.8)).toJSON(),
      "fg-#804dcc",
    );
    const hexColor = parseColor("#123456") as Color;
    assert.equal(new ForegroundColor(hexColor).toJSON(), "fg-#123456");
  });
});
