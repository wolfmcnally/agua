import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { Color } from "@wolfmcnally/color";

// At saturation 1 and lightness 0.5 the HSL conversion is exact and easy to compute by
// hand, so these channels are an oracle independent of the wrap under test.
const channels = (c: Color): [number, number, number] => [
  c.red,
  c.green,
  c.blue,
];
const near = (actual: number, expected: number) =>
  Math.abs(actual - expected) < 1e-12;
const assertNear = (
  c: Color,
  expected: [number, number, number],
  message: string,
) =>
  assert.ok(
    channels(c).every((v, i) => near(v, expected[i] as number)),
    `${message}: got ${channels(c).join(", ")}`,
  );

describe("fromHsl hue in turns", () => {
  it("leaves a tiny in-range hue unperturbed", () => {
    const tiny = 2 ** -54;
    assert.deepEqual(
      channels(Color.fromHsl(tiny, 1, 0.5)),
      [1, 6 * tiny, 0],
      "TINY HUE WAS PERTURBED",
    );
  });

  it("wraps whole turns to zero", () => {
    assert.deepEqual(
      channels(Color.fromHsl(2, 1, 0.5)),
      [1, 0, 0],
      "WHOLE TURNS DID NOT WRAP TO 0",
    );
  });

  it("wraps positive fractions above one", () => {
    assertNear(
      Color.fromHsl(1.25, 1, 0.5),
      [0.5, 1, 0],
      "1.25 DID NOT WRAP TO 0.25",
    );
  });

  it("wraps negative fractions positively", () => {
    assertNear(
      Color.fromHsl(-0.25, 1, 0.5),
      [0.5, 0, 1],
      "-0.25 DID NOT WRAP TO 0.75",
    );
  });

  it("treats negative zero and a tiny negative as hues in [0, 1)", () => {
    assert.ok(
      Color.fromHsl(-0, 1, 0.5).equals(Color.fromHsl(0, 1, 0.5)),
      "-0 DIFFERS FROM 0",
    );
    const nearlyWhole = Color.fromHsl(-(2 ** -60), 1, 0.5);
    assert.ok(
      nearlyWhole.equals(Color.fromHsl(0, 1, 0.5)),
      "TINY NEGATIVE HUE DID NOT WRAP TO 0",
    );
  });

  it("is periodic in whole turns", () => {
    for (const h of [0, 0.1, 1 / 3, 0.5, 0.75, 0.999]) {
      for (const k of [-3, -1, 1, 2, 7]) {
        assertNear(
          Color.fromHsl(h + k, 0.8, 0.4),
          channels(Color.fromHsl(h, 0.8, 0.4)),
          `HUE ${h} + ${k} TURNS IS NOT PERIODIC`,
        );
      }
    }
  });

  it("rejects NaN and infinities", () => {
    for (const hue of [
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
    ]) {
      assert.throws(
        () => Color.fromHsl(hue, 1, 0.5),
        RangeError,
        `NON-FINITE HUE ${hue} ACCEPTED`,
      );
    }
  });
});
