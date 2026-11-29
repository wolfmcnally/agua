import assert from "node:assert/strict";
import test from "node:test";
import { z } from "zod";
import * as n from "@wolfmcnally/numeric";

const schemas = [
  ["zInt", 0, 1, -0.5, "Number must be an integer"],
  ["zPositiveInt", 1, 9, 0, "Number must be a positive integer"],
  ["zNonNegativeInt", 0, 9, -1, "Number must be a non-negative integer"],
  ["zPercentage", 0, 1, -0.01, "Number must be between 0 and 1"],
  ["zNonNegativeNumber", 0, 0.5, -0.01, "Number must be non-negative"],
  ["zPositiveNumber", 0.01, 0.5, 0, "Number must be positive"],
  ["zYear", 0, 9999, 10000, "Year must be between 0 and 9999"],
  ["zMonth", 1, 12, 13, "Month must be between 1 and 12"],
  ["zDay", 1, 31, 32, "Day must be between 1 and 31"],
  ["zWeekday", 1, 7, 8, "Weekday must be between 1 (Monday) and 7 (Sunday)"],
  ["zHour", 0, 23, 24, "Hour must be between 0 and 23"],
  ["zMinute", 0, 59, 60, "Minute must be between 0 and 59"],
  ["zSecond", 0, 59, 60, "Second must be between 0 and 59"],
];
const otherRefusedBoundary = {
  zPercentage: 1.01,
  zYear: -1,
  zMonth: 0,
  zDay: 0,
  zWeekday: 0,
  zHour: -1,
  zMinute: -1,
  zSecond: -1,
};
for (const [name, lo, hi, invalid, message] of schemas) {
  test(`${name} retains bounds and issue contract`, () => {
    const schema = n[name];
    assert.equal(schema.parse(lo), lo);
    assert.equal(schema.parse(hi), hi);
    assert.deepEqual(
      schema.safeParse(invalid).error.issues.map((i) => i.message),
      [message],
    );
    if (name in otherRefusedBoundary) {
      assert.deepEqual(
        schema
          .safeParse(otherRefusedBoundary[name])
          .error.issues.map((i) => i.message),
        [message],
      );
    }
    for (const bad of [NaN, Infinity, -Infinity, "1", null]) {
      const result = schema.safeParse(bad);
      assert.equal(result.success, false);
      assert.equal(result.error.issues.length, 1);
      assert.equal(result.error.issues[0].code, "invalid_type");
    }
  });
}
test("boolean schema corrects throwing validation without changing valid results", () => {
  assert.equal(n.zNumberBoolean.parse(0), false);
  assert.equal(n.zNumberBoolean.parse(1), true);
  for (const v of [-1, 0.5, 2]) {
    assert.equal(n.zNumberBoolean.safeParse(v).success, false);
    assert.throws(() => n.zNumberBoolean.parse(v), z.ZodError);
    assert.deepEqual(
      n.zNumberBoolean.safeParse(v).error.issues.map((i) => i.message),
      ["Boolean number must be 0 or 1"],
    );
  }
});
test("chained integer refinements preserve both failures", () => {
  assert.deepEqual(
    n.zPositiveInt.safeParse(-1.5).error.issues.map((i) => i.message),
    ["Number must be an integer", "Number must be a positive integer"],
  );
  assert.deepEqual(
    n.zMonth.safeParse(12.5).error.issues.map((i) => i.message),
    ["Number must be an integer", "Month must be between 1 and 12"],
  );
});
test("range helpers, interpolation, maps and identity branch", () => {
  assert.equal(n.NUMERIC_EPSILON, 1e-6);
  assert.equal(n.rangeMin([7, 2]), 7);
  assert.equal(n.rangeMax([7, 2]), 2);
  assert.equal(n.lerp(1.5, [2, 6]), 8);
  assert.equal(n.interp([3, 3])(Infinity), 3);
  assert.equal(n.interp([2, 6])(-0.5), 0);
  assert.equal(n.lerpMap(15, [10, 20], [-2, 4]), 1);
  const range = [1, 2];
  assert.equal(n.rangesAreEqual(range, range), true);
  const nanRange = [NaN, 1];
  assert.equal(n.rangesAreEqual(nanRange, nanRange), true);
  assert.equal(n.rangesAreEqual([NaN, 1], [NaN, 1]), false);
  assert.equal(n.rangesAreEqual([1, 2], [1, 2]), true);
  assert.equal(n.rangesAreEqual([1, 2], [1, 3]), false);
  assert.equal(n.interpMap([1, 1], [1, 1])(4), 4);
  assert.equal(n.interpMap([10, 20], [-2, 4])(15), 1);
  assert.equal(n.clamp(-1), 0);
  assert.equal(n.clamp(2), 1);
  assert.equal(n.clamp(0.5), 0.5);
  assert.equal(n.clamp(3, [2, 4]), 3);
});
test("binary search brackets roots and respects endpoint and iteration contracts", () => {
  assert.equal(
    n.binarySearch([0, 2], (x) => x, 10),
    0,
  );
  assert.equal(
    n.binarySearch([0, 2], (x) => x - 2, 10),
    2,
  );
  assert.throws(
    () => n.binarySearch([0, 2], (x) => x + 1, 10),
    /Root is not bracketed/,
  );
  assert.equal(
    n.binarySearch([0, 2], (x) => x - 1, 10),
    1,
  );
  assert.equal(
    n.binarySearch([0, 2], (x) => x * x - 2, 0),
    1,
  );
  assert.equal(
    n.binarySearch([0, 2], (x) => x * x - 2, 1),
    1.5,
  );
  assert.ok(
    Math.abs(n.binarySearch([0, 2], (x) => x * x - 2, 40) - Math.sqrt(2)) <
      1e-6,
  );
});
test("binary search honors explicit and default stopping tolerances", () => {
  // Two halvings leave [1, 1.5], whose midpoint is 1.25.
  assert.equal(
    n.binarySearch([0, 2], (x) => x * x - 2, 100, 0.5),
    1.25,
  );
  let probes = 0;
  const root = n.binarySearch(
    [0, 2],
    (x) => {
      probes++;
      return x * x - 2;
    },
    100,
  );
  // At default tolerance, 21 halvings leave the sqrt(2) bracket on a 2^-20 grid.
  assert.equal(root, 1.4142136573791504);
  assert.equal(probes, 23); // Two endpoint evaluations plus 21 midpoint evaluations.
});
test("quantization and inclusive closeness", () => {
  for (const [value, expected] of [
    [-1.5, -1],
    [-0.5, 0],
    [0.5, 1],
    [1.49, 1],
    [1.5, 2],
  ])
    assert.equal(n.quantize(value, 1), expected);
  assert.equal(n.quantize(13, 4), 12);
  assert.equal(n.isClose(0, 1e-6), true);
  assert.equal(n.isClose(0, -1e-6), true);
  assert.equal(n.isClose(0, 1.01e-6), false);
  assert.equal(n.isClose(0, 0.2, 0.2), true);
});
test("all original fixedNumber vectors and precision behavior", () => {
  for (const [v, digits, expected] of [
    [Math.sqrt(2), undefined, "1.4142135623730951"],
    [Math.sqrt(2), 2, "1.41"],
    [Math.sqrt(2), 6, "1.414214"],
    [2 / 3, undefined, "0.6666666666666666"],
    [2 / 3, 2, "0.67"],
    [0.1 + 0.2, undefined, "0.30000000000000004"],
    [0.1 + 0.2, 1, "0.3"],
    [0.1 + 0.2, 2, "0.3"],
  ])
    assert.equal(n.fixedNumber(v, digits), expected);
  assert.equal(n.fixedNumber(-0), "0");
  assert.equal(n.fixedNumber(1e-7, 10), "0");
  assert.equal(n.fixedFloat(1 / 3), 0.333333);
  assert.equal(n.fixedFloat(1 / 3, 2), 0.33);
  assert.equal(n.toPercentFloat(0.12345, 2), "12.35%");
  assert.equal(n.toPercentFloat(0.5), "50%");
});
test("all original linspace vectors and single-sample correction", () => {
  for (const expected of [
    [0, 1],
    [0, 0.5, 1],
    [0, 1 / 3, 2 / 3, 1],
    [0, 0.25, 0.5, 0.75, 1],
    [0, 1 / 5, 2 / 5, 3 / 5, 4 / 5, 1],
    [0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6, 1],
  ])
    assert.deepEqual(n.linspace(expected.length), expected);
  assert.deepEqual(n.linspace(1), [0]);
});
test("hex conversions preserve bounds, rounding and errors", () => {
  assert.equal(n.toHex(0), "00");
  assert.equal(n.toHex(15), "0f");
  assert.equal(n.toHex(255), "ff");
  for (const bad of [-1, 256, 0.5, NaN])
    assert.throws(
      () => n.toHex(bad),
      /Number must be an integer between 0 and 255/,
    );
  assert.equal(n.toHexFloat(0), "00");
  assert.equal(n.toHexFloat(0.5), "80");
  assert.equal(n.toHexFloat(1), "ff");
  for (const bad of [-0.1, 1.1])
    assert.throws(() => n.toHexFloat(bad), /Number must be between 0 and 1/);
});
test("preserved original edge cases remain explicit", () => {
  assert.equal(
    n.binarySearch([2, 0], (x) => x - 0.5, 10),
    1,
  );
  assert.ok(Number.isNaN(n.lerpMap(1, [1, 1], [0, 1])));
  assert.equal(n.clamp(3, [4, 2]), 2);
  assert.equal(n.isClose(Infinity, Infinity), false);
  assert.ok(Number.isNaN(n.quantize(1, 0)));
  assert.throws(
    () => n.toHexFloat(NaN),
    /Number must be an integer between 0 and 255/,
  );
  assert.deepEqual(n.linspace(0), []);
  assert.deepEqual(n.linspace(-2), []);
  assert.deepEqual(n.linspace(2.5), [0, 2 / 3]);
});
