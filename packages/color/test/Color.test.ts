import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  AdaptiveColor,
  Color,
  COLOR_BLACK,
  COLOR_BLUE,
  COLOR_CYAN,
  COLOR_GRAY,
  COLOR_GREEN,
  COLOR_MAGENTA,
  COLOR_ORANGE,
  COLOR_PURPLE,
  COLOR_RED,
  COLOR_TRANSPARENT,
  COLOR_VIOLET,
  COLOR_WHITE,
  COLOR_YELLOW,
  ColorMode,
  ColorModePreference,
  ForegroundColor,
  interpOptionalColor,
  lerpOptionalColor,
  zColorModePreference,
} from "@wolfmcnally/color";
import { NUMERIC_EPSILON } from "@wolfmcnally/numeric";

function assertClose(actual: number, expected: number, eps = 1e-6): void {
  assert.ok(
    Math.abs(actual - expected) <= eps,
    `${actual} is not within ${eps} of ${expected}`,
  );
}

describe("Color", () => {
  describe("constructors and static factories", () => {
    it("supports default, grayscale, RGBA, array, object, Float32Array, and from8Bit", () => {
      assert.ok(new Color().equals(Color.BLACK));
      assert.ok(new Color(0.5).equals(Color.GRAY));
      assert.ok(new Color([1, 0, 0]).equals(Color.RED));
      assert.ok(new Color([1, 0, 0, 0.5]).equals(new Color(1, 0, 0, 0.5)));
      assert.ok(new Color({ red: 0, green: 1, blue: 0 }).equals(Color.GREEN));
      assert.ok(
        new Color({ red: 0, green: 0, blue: 1, alpha: 0.25 }).equals(
          new Color(0, 0, 1, 0.25),
        ),
      );
      assert.ok(new Color(new Float32Array([0, 0, 1])).equals(Color.BLUE));
      const f32 = new Color(new Float32Array([0.5, 0.25, 0.75, 0.5]));
      assert.ok(f32.equals(new Color(0.5, 0.25, 0.75, 0.5)));
      assert.ok(Color.from8Bit(255, 128, 0).equals(new Color(1, 128 / 255, 0)));
      assert.ok(Color.from8Bit(255, 0, 0, 0.5).equals(new Color(1, 0, 0, 0.5)));
    });

    it("deserializes numeric arrays with Color.fromJSON and rejects invalid shapes", () => {
      assert.ok(Color.fromJSON([1, 0, 0]).equals(Color.RED));
      assert.ok(Color.fromJSON([1, 0, 0, 0.5]).equals(new Color(1, 0, 0, 0.5)));
      for (const bad of ["red", [1, 0], [1, 0, 0, 1, 1], [1, "0", 0]]) {
        assert.throws(() => Color.fromJSON(bad), /Invalid Color JSON/);
      }
    });
  });

  describe("transformations, contrast, and conversions", () => {
    it("clamps components and adjusts opacity", () => {
      assert.ok(
        new Color(-0.5, 0.5, 1.5, 2).clamped().equals(new Color(0, 0.5, 1, 1)),
      );
      assert.ok(Color.RED.withOpacity(0.25).equals(new Color(1, 0, 0, 0.25)));
      assert.equal(Color.TRANSPARENT.isTransparent, true);
      assert.equal(Color.RED.isTransparent, false);
    });

    it("interpolates, lightens, and darkens colors", () => {
      assert.ok(Color.RED.lerp(0.5, Color.BLUE).equals(new Color(0.5, 0, 0.5)));
      const mid = Color.BLACK.interp(Color.WHITE);
      assert.ok(mid(0.25).equals(new Color(0.25, 0.25, 0.25)));
      assert.ok(Color.BLACK.lighten(0.5).equals(Color.GRAY));
      assert.ok(Color.WHITE.darken(0.5).equals(Color.GRAY));
    });

    it("interpolates optional color endpoints per contract", () => {
      assert.equal(lerpOptionalColor(0.5, []), Color.TRANSPARENT);
      assert.equal(lerpOptionalColor(0.5, [undefined, Color.RED]), Color.RED);
      assert.equal(lerpOptionalColor(0.5, [Color.BLUE, undefined]), Color.BLUE);
      assert.ok(
        lerpOptionalColor(0.5, [Color.RED, Color.BLUE]).equals(
          new Color(0.5, 0, 0.5),
        ),
      );

      assert.equal(interpOptionalColor([])(0.5), Color.TRANSPARENT);
      assert.ok(
        interpOptionalColor([undefined, Color.RED])(0.5).equals(
          new Color(0.5, 0, 0, 0.5),
        ),
      );
      assert.ok(
        interpOptionalColor([Color.BLUE, undefined])(0.5).equals(
          new Color(0, 0, 0.5, 0.5),
        ),
      );
      assert.ok(
        interpOptionalColor([Color.RED, Color.BLUE])(0.5).equals(
          new Color(0.5, 0, 0.5),
        ),
      );
    });

    it("computes linear-light luminance, contrast textColor, CSS, and typed arrays", () => {
      assertClose(Color.BLACK.luminance, 0);
      assertClose(Color.WHITE.luminance, 1);
      assertClose(Color.BLUE.luminance, 0.0722, 1e-4);
      assert.equal(Color.BLUE.isLightColor, false);
      assert.equal(Color.YELLOW.isLightColor, true);
      assert.equal(Color.BLUE.textColor, Color.WHITE);
      assert.equal(Color.YELLOW.textColor, Color.BLACK);

      assert.equal(Color.BLUE.toCSS(), "rgb(0%, 0%, 100%)");
      assert.equal(
        Color.BLUE.withOpacity(0.5).toCSS(),
        "rgba(0%, 0%, 100%, 0.5)",
      );
      assert.equal(new Color(0.1234, 0, 0).toCSS(2), "rgb(12.34%, 0%, 0%)");

      assert.deepEqual(Array.from(Color.RED.typedArray), [1, 0, 0, 1]);
      assert.deepEqual(Array.from(Color.RED.ckColor), [1, 0, 0, 1]);
    });
  });

  describe("AdaptiveColor, ForegroundColor, and ColorModePreference", () => {
    it("realizes, compares, serializes, and refuses unrealized interpolation", () => {
      assert.equal(
        AdaptiveColor.BACKGROUND.realize(ColorMode.LIGHT),
        Color.WHITE,
      );
      assert.equal(
        AdaptiveColor.BACKGROUND.realize(ColorMode.DARK),
        Color.BLACK,
      );
      assert.equal(
        AdaptiveColor.BACKGROUND.equals(
          new AdaptiveColor(Color.WHITE, Color.BLACK),
        ),
        true,
      );
      assert.equal(AdaptiveColor.BACKGROUND.equals(AdaptiveColor.RED), false);
      assert.throws(
        () => AdaptiveColor.BACKGROUND.lerp(0.5, AdaptiveColor.RED),
        /Cannot interpolate unrealized adaptive color/,
      );
      assert.equal(AdaptiveColor.BLUE.toJSON(), "adaptive-blue");
      const custom = new AdaptiveColor(
        new Color(0.1, 0.2, 0.3),
        new Color(0.4, 0.5, 0.6),
      );
      assert.deepEqual(custom.toJSON(), { light: "#1a334d", dark: "#668099" });

      const fg = new ForegroundColor(AdaptiveColor.BACKGROUND);
      assert.equal(fg.realize(ColorMode.LIGHT), Color.BLACK);
      assert.equal(fg.realize(ColorMode.DARK), Color.WHITE);
      assert.throws(
        () => fg.lerp(0.5, Color.RED),
        /Cannot interpolate unrealized foreground color/,
      );

      assert.equal(
        zColorModePreference.parse(ColorModePreference.SYSTEM),
        "system",
      );
      assert.equal(zColorModePreference.safeParse("invalid").success, false);
    });
  });

  describe("toHex method", () => {
    it("should always return hex format", () => {
      assert.equal(Color.BLACK.toHex(), "#000000");
      assert.equal(Color.WHITE.toHex(), "#ffffff");
      assert.equal(Color.RED.toHex(), "#ff0000");
      assert.equal(Color.GREEN.toHex(), "#00ff00");
      assert.equal(Color.BLUE.toHex(), "#0000ff");
      assert.equal(Color.YELLOW.toHex(), "#ffff00");
      assert.equal(Color.CYAN.toHex(), "#00ffff");
      assert.equal(Color.MAGENTA.toHex(), "#ff00ff");
      assert.equal(Color.ORANGE.toHex(), "#ff8000");
      assert.equal(Color.PURPLE.toHex(), "#800080");
      assert.equal(Color.VIOLET.toHex(), "#8000ff");
      assert.equal(Color.TRANSPARENT.toHex(), "#00000000");
      assert.equal(Color.GRAY.toHex(), "#808080");
    });

    it("should return hex format even for colors close to named colors", () => {
      const almostBlack = new Color(NUMERIC_EPSILON / 2, 0, 0);
      assert.equal(almostBlack.toHex(), "#000000");

      const almostWhite = new Color(1 - NUMERIC_EPSILON / 2, 1, 1);
      assert.equal(almostWhite.toHex(), "#ffffff");

      const almostRed = new Color(1, NUMERIC_EPSILON / 2, 0);
      assert.equal(almostRed.toHex(), "#ff0000");
    });

    it("should return hex with alpha for transparent colors", () => {
      const semiTransparent = new Color(0.5, 0.5, 0.5, 0.5);
      assert.equal(semiTransparent.toHex(), "#80808080");
    });
  });

  describe("toJSON method with named color detection", () => {
    it("should return color name for exact matches", () => {
      assert.equal(Color.BLACK.toJSON(), COLOR_BLACK);
      assert.equal(Color.WHITE.toJSON(), COLOR_WHITE);
      assert.equal(Color.RED.toJSON(), COLOR_RED);
      assert.equal(Color.GREEN.toJSON(), COLOR_GREEN);
      assert.equal(Color.BLUE.toJSON(), COLOR_BLUE);
      assert.equal(Color.YELLOW.toJSON(), COLOR_YELLOW);
      assert.equal(Color.CYAN.toJSON(), COLOR_CYAN);
      assert.equal(Color.MAGENTA.toJSON(), COLOR_MAGENTA);
      assert.equal(Color.ORANGE.toJSON(), COLOR_ORANGE);
      assert.equal(Color.PURPLE.toJSON(), COLOR_PURPLE);
      assert.equal(Color.VIOLET.toJSON(), COLOR_VIOLET);
      assert.equal(Color.TRANSPARENT.toJSON(), COLOR_TRANSPARENT);
      assert.equal(Color.GRAY.toJSON(), COLOR_GRAY);
    });

    it("should return color name for colors close to named colors", () => {
      const almostBlack = new Color(NUMERIC_EPSILON / 2, 0, 0);
      assert.equal(almostBlack.toJSON(), COLOR_BLACK);

      const almostWhite = new Color(1 - NUMERIC_EPSILON / 2, 1, 1);
      assert.equal(almostWhite.toJSON(), COLOR_WHITE);

      const almostRed = new Color(1, NUMERIC_EPSILON / 2, 0);
      assert.equal(almostRed.toJSON(), COLOR_RED);
    });

    it("should return hex for colors not close to named colors", () => {
      const customColor = new Color(0.3, 0.7, 0.9);
      assert.equal(customColor.toJSON(), "#4db3e6");

      const notBlack = new Color(NUMERIC_EPSILON * 2, 0, 0);
      assert.equal(notBlack.toJSON(), "#000000");
    });

    it("should return hex with alpha for transparent colors not close to named colors", () => {
      const semiTransparent = new Color(0.5, 0.5, 0.5, 0.5);
      assert.equal(semiTransparent.toJSON(), "#80808080");
    });

    it("should handle colors close to transparent", () => {
      const almostTransparent = new Color(
        NUMERIC_EPSILON / 2,
        0,
        0,
        NUMERIC_EPSILON / 2,
      );
      assert.equal(almostTransparent.toJSON(), COLOR_TRANSPARENT);
    });
  });
});
