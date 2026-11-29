import { describe, it } from "node:test";
import { expect } from "./expect.js";
import {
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
} from "@wolfmcnally/color";
import { NUMERIC_EPSILON } from "@wolfmcnally/numeric";

describe("Color", () => {
  describe("toHex method", () => {
    it("should always return hex format", () => {
      expect(Color.BLACK.toHex()).toBe("#000000");
      expect(Color.WHITE.toHex()).toBe("#ffffff");
      expect(Color.RED.toHex()).toBe("#ff0000");
      expect(Color.GREEN.toHex()).toBe("#00ff00");
      expect(Color.BLUE.toHex()).toBe("#0000ff");
      expect(Color.YELLOW.toHex()).toBe("#ffff00");
      expect(Color.CYAN.toHex()).toBe("#00ffff");
      expect(Color.MAGENTA.toHex()).toBe("#ff00ff");
      expect(Color.ORANGE.toHex()).toBe("#ff8000");
      expect(Color.PURPLE.toHex()).toBe("#800080");
      expect(Color.VIOLET.toHex()).toBe("#8000ff");
      expect(Color.TRANSPARENT.toHex()).toBe("#00000000");
      expect(Color.GRAY.toHex()).toBe("#808080");
    });

    it("should return hex format even for colors close to named colors", () => {
      // Create colors that are close to black but not exact
      const almostBlack = new Color(NUMERIC_EPSILON / 2, 0, 0);
      expect(almostBlack.toHex()).toBe("#000000");

      const almostWhite = new Color(1 - NUMERIC_EPSILON / 2, 1, 1);
      expect(almostWhite.toHex()).toBe("#ffffff");

      const almostRed = new Color(1, NUMERIC_EPSILON / 2, 0);
      expect(almostRed.toHex()).toBe("#ff0000");
    });

    it("should return hex with alpha for transparent colors", () => {
      const semiTransparent = new Color(0.5, 0.5, 0.5, 0.5);
      expect(semiTransparent.toHex()).toMatch(/^#[0-9a-f]{8}$/);
    });
  });

  describe("toJSON method with named color detection", () => {
    it("should return color name for exact matches", () => {
      expect(Color.BLACK.toJSON()).toBe(COLOR_BLACK);
      expect(Color.WHITE.toJSON()).toBe(COLOR_WHITE);
      expect(Color.RED.toJSON()).toBe(COLOR_RED);
      expect(Color.GREEN.toJSON()).toBe(COLOR_GREEN);
      expect(Color.BLUE.toJSON()).toBe(COLOR_BLUE);
      expect(Color.YELLOW.toJSON()).toBe(COLOR_YELLOW);
      expect(Color.CYAN.toJSON()).toBe(COLOR_CYAN);
      expect(Color.MAGENTA.toJSON()).toBe(COLOR_MAGENTA);
      expect(Color.ORANGE.toJSON()).toBe(COLOR_ORANGE);
      expect(Color.PURPLE.toJSON()).toBe(COLOR_PURPLE);
      expect(Color.VIOLET.toJSON()).toBe(COLOR_VIOLET);
      expect(Color.TRANSPARENT.toJSON()).toBe(COLOR_TRANSPARENT);
      expect(Color.GRAY.toJSON()).toBe(COLOR_GRAY);
    });

    it("should return color name for colors close to named colors", () => {
      // Create colors that are close to black but not exact
      const almostBlack = new Color(NUMERIC_EPSILON / 2, 0, 0);
      expect(almostBlack.toJSON()).toBe(COLOR_BLACK);

      const almostWhite = new Color(1 - NUMERIC_EPSILON / 2, 1, 1);
      expect(almostWhite.toJSON()).toBe(COLOR_WHITE);

      const almostRed = new Color(1, NUMERIC_EPSILON / 2, 0);
      expect(almostRed.toJSON()).toBe(COLOR_RED);
    });

    it("should return hex for colors not close to named colors", () => {
      // Create a color that is clearly not close to any named color
      const customColor = new Color(0.3, 0.7, 0.9);
      expect(customColor.toJSON()).toMatch(/^#[0-9a-f]{6}$/);

      // Create a color that is outside the epsilon range
      const notBlack = new Color(NUMERIC_EPSILON * 2, 0, 0);
      expect(notBlack.toJSON()).toMatch(/^#[0-9a-f]{6}$/);
    });

    it("should return hex with alpha for transparent colors not close to named colors", () => {
      const semiTransparent = new Color(0.5, 0.5, 0.5, 0.5);
      expect(semiTransparent.toJSON()).toMatch(/^#[0-9a-f]{8}$/);
    });

    it("should handle colors close to transparent", () => {
      const almostTransparent = new Color(
        NUMERIC_EPSILON / 2,
        0,
        0,
        NUMERIC_EPSILON / 2,
      );
      expect(almostTransparent.toJSON()).toBe(COLOR_TRANSPARENT);
    });
  });
});
