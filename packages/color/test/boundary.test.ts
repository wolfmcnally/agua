import assert from "node:assert/strict";
import { it } from "node:test";
import {
  AdaptiveColor,
  Color,
  parseColor,
  zNamedBasicColor,
  zNamedAdaptiveColor,
  zAdaptiveColor,
} from "@wolfmcnally/color";
it("rejects inherited names at public basic, adaptive and combined parser boundaries", () => {
  for (const name of ["constructor", "toString", "__proto__"]) {
    assert.equal(zNamedBasicColor.safeParse(name).success, false);
    assert.equal(zNamedAdaptiveColor.safeParse(name).success, false);
    assert.equal(
      zAdaptiveColor.safeParse({ light: name, dark: "red" }).success,
      false,
    );
    assert.throws(() => parseColor(name), {
      message: `Unknown color name: ${name}`,
    });
    assert.equal(AdaptiveColor.forId(name), undefined);
  }
  assert.equal(parseColor("red"), Color.RED);
  assert.equal(AdaptiveColor.forId("adaptive-red"), AdaptiveColor.RED);
});
it("wraps negative HSL hue through original sector conversion", () => {
  const negative = parseColor("hsl(-120,100%,50%)") as Color;
  assert.ok(negative.equals(parseColor("hsl(240,100%,50%)") as Color));
  assert.ok(negative.equals(Color.BLUE));
  const adaptive = parseColor({
    light: "hsla(-120,100%,50%,0.5)",
    dark: "blue",
  }) as AdaptiveColor;
  assert.equal(adaptive.light.blue, 1);
  assert.equal(adaptive.light.alpha, 0.5);
});
// A debug string whose labels do not match its values sends a reader after the wrong channel.
it("labels each component in the debug string", () => {
  assert.equal(Color.BLUE.toString(), "{r: 0, g: 0, b: 1, a: 1}");
});
