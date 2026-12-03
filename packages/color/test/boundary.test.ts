import assert from "node:assert/strict";
import { it } from "node:test";
import {
  AdaptiveColor,
  Color,
  colorsEqual,
  ForegroundColor,
  parseColor,
  zColor,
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

it("round-trips percentage rgb/rgba from toCSS and rejects non-finite rgb/hsl", () => {
  assert.ok((parseColor(Color.BLUE.toCSS()) as Color).equals(Color.BLUE));
  assert.ok((parseColor(Color.WHITE.toCSS()) as Color).equals(Color.WHITE));
  const half = parseColor("rgba(100%, 50%, 0%, 0.5)") as Color;
  assert.ok(half.equals(new Color(1, 0.5, 0, 0.5)));
  const pctAlpha = parseColor("rgba(100%, 50%, 0%, 50%)") as Color;
  assert.ok(pctAlpha.equals(new Color(1, 0.5, 0, 0.5)));
  for (const invalid of [
    "rgb(Infinity, 0, 0)",
    "rgba(0, 0, 0, -Infinity)",
    "hsl(0, Infinity%, 50%)",
    "hsla(0, 100%, 50%, Infinity)",
  ]) {
    assert.throws(() => parseColor(invalid));
  }
});

it("compares ForegroundColor instances structurally in colorsEqual", () => {
  const fgRed = new ForegroundColor(Color.RED);
  assert.equal(colorsEqual(fgRed, fgRed), true);
  assert.equal(colorsEqual(fgRed, new ForegroundColor(Color.RED)), true);
  assert.equal(
    colorsEqual(new ForegroundColor(fgRed), new ForegroundColor(fgRed)),
    true,
  );
  assert.equal(colorsEqual(fgRed, new ForegroundColor(Color.BLUE)), false);
  assert.equal(colorsEqual(fgRed, Color.WHITE), false);
  assert.equal(colorsEqual(fgRed, undefined), false);
});

it("parses all-digit unprefixed fg- hex and accepts ForegroundColor in zColor", () => {
  const fgHex = parseColor("fg-123456") as ForegroundColor;
  assert.ok(fgHex instanceof ForegroundColor);
  assert.equal((fgHex.color as Color).toHex(), "#123456");

  const fgShort = parseColor("fg-111") as ForegroundColor;
  assert.ok(fgShort instanceof ForegroundColor);
  assert.equal((fgShort.color as Color).toHex(), "#111111");

  const fgObj = parseColor('fg-{"light":"red","dark":"blue"}');
  assert.ok(fgObj instanceof ForegroundColor);
  assert.ok(colorsEqual(fgObj.color, new AdaptiveColor(Color.RED, Color.BLUE)));

  const fgArr = parseColor("fg-[1,0,0]");
  assert.ok(fgArr instanceof ForegroundColor);
  assert.ok(colorsEqual(fgArr.color, Color.RED));

  const fgNested = parseColor("fg-fg-red");
  assert.ok(fgNested instanceof ForegroundColor);
  assert.ok(
    colorsEqual(fgNested, new ForegroundColor(new ForegroundColor(Color.RED))),
  );

  assert.ok(
    colorsEqual(zColor.parse("fg-red"), new ForegroundColor(Color.RED)),
  );
  assert.ok(colorsEqual(zColor.parse("fg-123456"), fgHex));
  assert.ok(
    colorsEqual(
      zColor.parse(new ForegroundColor(AdaptiveColor.BLUE).toJSON()),
      new ForegroundColor(AdaptiveColor.BLUE),
    ),
  );
  assert.equal(zColor.safeParse("fg-invalid-color").success, false);
  assert.equal(zColor.safeParse("fg-rgb(not, a, number)").success, false);
});

it("aligns exact and epsilon AdaptiveColor.toJSON names for shared RGB pairs", () => {
  const exact = AdaptiveColor.GRAY_6.toJSON();
  assert.equal(exact, "adaptive-secondary-background");
  assert.equal(AdaptiveColor.SECONDARY_BACKGROUND.toJSON(), exact);
  const perturbed = new AdaptiveColor(
    new Color(
      AdaptiveColor.GRAY_6.light.red + 1e-7,
      AdaptiveColor.GRAY_6.light.green,
      AdaptiveColor.GRAY_6.light.blue,
    ),
    AdaptiveColor.GRAY_6.dark,
  );
  assert.equal(perturbed.toJSON(), exact);
});

it("rejects invalid Color constructor array lengths and null", () => {
  for (const bad of [[], [1, 2], [1, 2, 3, 4, 5], null]) {
    assert.throws(
      () => new Color(bad as unknown as [number, number, number]),
      /Invalid arguments/,
    );
  }
});
