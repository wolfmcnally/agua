import assert from "node:assert/strict";
import test from "node:test";
import * as ids from "@wolfmcnally/ids";

const knownUuid = "7b06fb9f-cb59-4c6d-a38c-028d27193acd";
const knownFuid = "3k9FL4LZe71geQdbOyCvz3";

test("known UUID and integer vectors", () => {
  assert.equal(ids.uuidToFuid(knownUuid), knownFuid);
  assert.equal(ids.fuidToUuid(knownFuid), knownUuid);
  assert.equal(ids.intToFuid(852751187393), "F0ob4rZ");
  assert.equal(ids.fuidToInt("F0ob4rZ"), 852751187393);
});

test("complete schema and validation contract", () => {
  assert.equal(ids.FUID_REGEX.source, "^[0-9A-Za-z]+$");
  assert.equal(ids.FUID_REGEX.flags, "");
  for (const value of [
    "0",
    "A",
    "a",
    "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",
  ]) {
    assert.equal(ids.zFuid.parse(value), value);
    assert.equal(ids.validateFuid(value), value);
  }
  for (const value of [
    "",
    "a-b",
    "a_b",
    "a b",
    "é",
    "a\n",
    0,
    null,
    undefined,
    {},
    true,
  ]) {
    assert.equal(ids.zFuid.safeParse(value).success, false);
    assert.equal(ids.validateFuid(value), undefined);
  }
  assert.deepEqual(
    ids.zFuid.safeParse("a-").error.issues.map((x) => x.message),
    ["ID must be a string of alphanumeric characters"],
  );
});

test("generation produces distinct v4 UUIDs and valid FUID roundtrips", () => {
  const uuids = Array.from({ length: 32 }, () => ids.newUuid());
  assert.equal(new Set(uuids).size, 32);
  for (const value of uuids) {
    assert.match(
      value,
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    assert.equal(ids.fuidToUuid(ids.uuidToFuid(value)), value);
  }
  const fuids = Array.from({ length: 32 }, () => ids.newFuid());
  assert.equal(new Set(fuids).size, 32);
  for (const value of fuids) {
    assert.equal(ids.validateFuid(value), value);
    assert.match(
      ids.fuidToUuid(value),
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  }
});

test("UUID byte width, leading zeros and alphabet endpoints", () => {
  for (const [value, encoded] of [
    ["00000000-0000-0000-0000-000000000000", "0000000000000000"],
    ["00000000-0000-0000-0000-000000000001", "0000000000000001"],
    ["ffffffff-ffff-ffff-ffff-ffffffffffff", "7n42DGM5Tflk9n8mt7Fhc7"],
    [knownUuid, knownFuid],
  ]) {
    assert.equal(ids.uuidToFuid(value), encoded);
    assert.equal(ids.fuidToUuid(encoded), value);
  }
});

test("signed integer roundtrips and safe precision endpoints", () => {
  for (const [value, encoded] of [
    [-(2 ** 63), "AzL8n0Y58m8"],
    [-Number.MAX_SAFE_INTEGER, "Ly11tDsCou9"],
    [-852751187393, "LygHL0HZCgh"],
    [-1, "LygHa16AHYF"],
    [1, "1"],
    [61, "z"],
    [62, "10"],
    [255, "47"],
    [256, "48"],
    [852751187393, "F0ob4rZ"],
    [Number.MAX_SAFE_INTEGER, "fFgnDxSe7"],
    [2 ** 53 + 2, "fFgnDxSeA"],
  ]) {
    assert.equal(ids.intToFuid(value), encoded);
    assert.equal(ids.fuidToInt(encoded), value);
  }
  assert.equal(ids.fuidToInt("AzL8n0Y58m7"), 2 ** 63);
});

test("zero encodes as a nonempty FUID", () => {
  // Stripping every leading zero character would leave an empty string, which zFuid rejects.
  assert.equal(ids.intToFuid(0), "0");
  assert.equal(ids.intToFuid(-0), "0");
  assert.equal(ids.zFuid.parse(ids.intToFuid(0)), "0");
  assert.equal(ids.fuidToInt(ids.intToFuid(0)), 0);
  assert.equal(Object.is(ids.fuidToInt(ids.intToFuid(-0)), 0), true);
});

test("integer refusal and permissive malformed conversion behavior", () => {
  for (const value of [
    0.5,
    NaN,
    Infinity,
    -Infinity,
    2 ** 63,
    -(2 ** 63) - 2048,
  ]) {
    assert.throws(() => ids.intToFuid(value), RangeError);
  }
  for (const [value, encoded] of [
    ["", ""],
    ["not-a-uuid", ""],
    ["g0", ""],
    ["abc", "2l"],
    ["{" + knownUuid + "}", ""],
    [knownUuid.toUpperCase(), knownFuid],
    [knownUuid.replace(/-/g, ""), knownFuid],
  ]) {
    assert.equal(ids.uuidToFuid(value), encoded);
  }
  for (const value of ["!", "a-"]) {
    assert.throws(() => ids.fuidToUuid(value), {
      name: "Error",
      message: "Non-base62 character",
    });
    assert.throws(() => ids.fuidToInt(value), {
      name: "Error",
      message: "Non-base62 character",
    });
  }
  assert.equal(ids.uuidToFuid("abc"), ids.uuidToFuid("ab"));
  assert.equal(ids.fuidToUuid(""), "----");
  assert.equal(ids.fuidToInt(""), 0);
  assert.equal(ids.fuidToUuid("1"), "01----");
  assert.equal(ids.fuidToUuid("F0ob4rZ"), "c68bee7d-c1---");
  assert.equal(ids.fuidToInt("0001"), 1);
  assert.throws(() => ids.fuidToInt(knownFuid), RangeError);
  assert.throws(() => ids.fuidToInt("000000000"), RangeError);
  assert.throws(() => ids.fuidToInt("z".repeat(30)), RangeError);
  assert.equal(
    ids.fuidToUuid("z".repeat(30)),
    "062c3299-9eb5-a551-673b-edde72be72453a32103fffffff",
  );
});

test("public exports", () => {
  assert.deepEqual(Object.keys(ids).sort(), [
    "FUID_REGEX",
    "fuidToInt",
    "fuidToUuid",
    "intToFuid",
    "newFuid",
    "newUuid",
    "uuidToFuid",
    "validateFuid",
    "zFuid",
  ]);
});
