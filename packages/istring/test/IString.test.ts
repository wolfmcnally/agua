import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  DEFAULT_LOCALE_TAG,
  iString,
  IString,
  parseIStringLiteral,
  zIString,
} from "@wolfmcnally/istring";
describe("IStringSchema", () => {
  test("parses object with variants and optional description", () => {
    const input = {
      description: "Greeting",
      variants: {
        ["en-US"]: "Hello",
        ["fr-FR"]: "Bonjour",
      },
    } as const;
    const result = zIString.parse(input);
    assert.ok(result instanceof IString);
    assert.equal(result.description, "Greeting");
    assert.equal(result.get("en-US"), "Hello");
    assert.equal(result.get("fr-FR"), "Bonjour");
  });
  test("parses object without description", () => {
    const input = {
      variants: {
        ["en-US"]: "Hello",
      },
    } as const;
    const result = zIString.parse(input);
    assert.equal(result.description, undefined);
    assert.equal(result.get("en-US"), "Hello");
  });
  test("parses plain string into DEFAULT_LOCALE_TAG variant", () => {
    const result = zIString.parse("Hello world");
    assert.ok(result instanceof IString);
    assert.equal(result.description, undefined);
    assert.equal(result.get(DEFAULT_LOCALE_TAG), "Hello world");
  });
  test("accepts IString instance directly", () => {
    const original = iString(
      new Map([["fr-FR", "Bonjour"]]),
      "French greeting",
    );
    const result = zIString.parse(original);
    assert.equal(result, original); // Should be the exact same instance
    assert.ok(result instanceof IString);
    assert.equal(result.description, "French greeting");
    assert.equal(result.get("fr-FR"), "Bonjour");
  });
  test("toJSON matches expected shape", () => {
    const parsed = zIString.parse({
      description: "Desc",
      variants: { ["en-US"]: "Hi" },
    });
    const json = parsed.toJSON();
    assert.deepEqual(json, {
      description: "Desc",
      variants: { ["en-US"]: "Hi" },
    });
  });
  test("roundtrip with object form", () => {
    const original = iString(new Map([["fr-FR", "Salut"]]), "French greeting");
    const json = original.toJSON();
    const roundtripped = IString.fromJSON(json);
    assert.ok(roundtripped instanceof IString);
    assert.equal(roundtripped.description, "French greeting");
    assert.equal(roundtripped.get("fr-FR"), "Salut");
  });
  test("roundtrip with string form", () => {
    const roundtripped = IString.fromJSON("Hola");
    assert.equal(roundtripped.get(DEFAULT_LOCALE_TAG), "Hola");
    assert.equal(roundtripped.description, undefined);
  });
  test("accepts a well-formed tag outside any fixed list", () => {
    // Locale tags are open: any tag Intl accepts is valid, with no registration.
    const result = zIString.parse({ variants: { "en-GB": "Hello" } });
    assert.equal(result.get("en-GB"), "Hello");
  });
  test("rejects non-string variant values", () => {
    const bad: unknown = { variants: { ["en-US"]: 42 } };
    assert.throws(() => zIString.parse(bad));
  });
  test("toJSON condenses to string when only DEFAULT_LOCALE_TAG variant and no description", () => {
    const s = "Only default";
    const istring = iString(new Map([[DEFAULT_LOCALE_TAG, s]]));
    const json = istring.toJSON();
    assert.equal(json, s);
    const istring2 = IString.fromJSON(s);
    assert.deepEqual(istring2, istring);
  });
  test("covers empty, basic, copy constructor, equals negatives, and empty-string fallback", () => {
    assert.equal(IString.EMPTY.isEmpty, true);
    assert.equal(IString.EMPTY.isBasic, true);
    assert.equal(new IString().equals(IString.EMPTY), true);
    assert.equal(new IString("Hi").isEmpty, false);
    assert.equal(new IString("Hi").isBasic, true);
    assert.equal(new IString("Hi").toStringOrIString(), "Hi");

    const french = new IString({ variants: { "fr-FR": "Bonjour" } });
    assert.equal(french.isBasic, false);
    assert.equal(french.toStringOrIString(), french);
    assert.equal(new IString(french).equals(french), true);

    assert.equal(french.equals(new IString("Bonjour")), false);
    assert.equal(new IString("Hi", "a").equals(new IString("Hi", "b")), false);
    assert.equal(
      new IString({ variants: { "en-US": "Hi", "fr-FR": "Salut" } }).equals(
        new IString("Hi"),
      ),
      false,
    );
    assert.equal(french.equals("Bonjour" as unknown as IString), false);

    assert.equal(parseIStringLiteral("'Hello'~en-US ''~fr").get("fr"), "Hello");
    assert.equal(parseIStringLiteral("''~en-US 'Bonjour'~fr").get("de"), "");
  });
});
