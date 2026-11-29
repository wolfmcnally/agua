import assert from "node:assert/strict";

// Only matchers actually used by the two unchanged original test bodies.
export function expect(actual: any) {
  const toThrow = (expected?: string | RegExp) => {
    assert.equal(typeof actual, "function");
    let caught: unknown;
    try {
      actual();
    } catch (error) {
      caught = error;
    }
    assert.ok(caught instanceof Error, "Expected function to throw");
    if (typeof expected === "string")
      assert.ok(caught.message.includes(expected), caught.message);
    else if (expected) assert.match(caught.message, expected);
  };
  return {
    toBe: (expected: unknown) => assert.equal(actual, expected),
    toEqual: (expected: unknown) => assert.deepEqual(actual, expected),
    toMatch: (expected: RegExp) => assert.match(actual, expected),
    toBeInstanceOf: (expected: any) => assert.ok(actual instanceof expected),
    toBeCloseTo: (expected: number, digits = 2) =>
      assert.ok(
        Math.abs(actual - expected) < 0.5 * 10 ** -digits,
        `${actual} is not close to ${expected}`,
      ),
    toContain: (expected: unknown) => assert.ok(actual.includes(expected)),
    toBeDefined: () => assert.notEqual(actual, undefined),
    toBeLessThan: (expected: number) => assert.ok(actual < expected),
    toThrow,
    not: { toThrow: (_expected?: string) => assert.doesNotThrow(actual) },
  };
}
