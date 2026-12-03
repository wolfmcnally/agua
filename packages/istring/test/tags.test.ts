import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  canonicalLocaleTag,
  IString,
  iString,
  parseIStringLiteral,
  zIString,
} from "@wolfmcnally/istring";

describe("locale tags", () => {
  it("accepts a Unicode extension that Intl accepts", () => {
    assert.equal(
      canonicalLocaleTag("th-TH-u-ca-gregory"),
      "th-TH-u-ca-gregory",
      "UNICODE EXTENSION REFUSED",
    );
  });

  it("refuses tags that Intl refuses", () => {
    for (const tag of ["en-abcde-abcde", "x-private", "en_US", "123", ""]) {
      assert.throws(
        () => canonicalLocaleTag(tag),
        { name: "RangeError", message: `Invalid locale tag: ${tag}` },
        `INTL-REFUSED TAG ACCEPTED: ${tag}`,
      );
    }
  });

  it("canonicalizes aliases and case", () => {
    assert.equal(canonicalLocaleTag("iw-IL"), "he-IL", "ALIAS NOT CANONICAL");
    assert.equal(canonicalLocaleTag("EN-us"), "en-US", "CASE NOT CANONICAL");
    assert.equal(
      canonicalLocaleTag("zh-hant-tw"),
      "zh-Hant-TW",
      "SCRIPT NOT CANONICAL",
    );
  });

  it("refuses canonical duplicates on every input path", () => {
    const duplicate = { message: "Duplicate locale variant: he-IL" };
    assert.throws(
      () => new IString({ variants: { "iw-IL": "a", "he-IL": "b" } }),
      duplicate,
      "OBJECT PATH MERGED A DUPLICATE",
    );
    assert.throws(
      () =>
        iString(
          new Map([
            ["iw-IL", "a"],
            ["he-IL", "b"],
          ]),
        ),
      duplicate,
      "MAP PATH MERGED A DUPLICATE",
    );
    assert.throws(
      () =>
        iString([
          ["iw-IL", "a"],
          ["he-IL", "b"],
        ]),
      duplicate,
      "TUPLE PATH MERGED A DUPLICATE",
    );
    assert.equal(
      zIString.safeParse({ variants: { "iw-IL": "a", "he-IL": "b" } }).success,
      false,
      "JSON PATH MERGED A DUPLICATE",
    );
    assert.throws(
      () => parseIStringLiteral("'a'~iw-IL 'b'~he-IL"),
      {
        message:
          "Failed to parse IString literal: Duplicate locale variant: he-IL",
      },
      "LITERAL PATH MERGED A DUPLICATE",
    );
  });

  it("refuses Intl-refused tags at the JSON and constructor boundaries", () => {
    assert.equal(
      zIString.safeParse({ variants: { "en-abcde-abcde": "x" } }).success,
      false,
      "JSON ACCEPTED AN INVALID TAG",
    );
    assert.throws(
      () => new IString({ variants: { en_US: "x" } }),
      { message: "Invalid locale tag: en_US" },
      "OBJECT ACCEPTED AN INVALID TAG",
    );
  });

  it("stores canonical tags and resolves non-canonical requests", () => {
    const value = new IString({ variants: { "EN-us": "Hi", "iw-IL": "שלום" } });
    assert.deepEqual(
      value.entries(),
      [
        ["en-US", "Hi"],
        ["he-IL", "שלום"],
      ],
      "TAGS NOT STORED CANONICALLY",
    );
    assert.equal(value.get("he-il"), "שלום", "NON-CANONICAL REQUEST MISSED");
    assert.equal(
      value.get("not a tag"),
      "Hi",
      "INVALID REQUEST DID NOT FALL BACK",
    );
  });

  it("copies a map input so later changes cannot alter the value", () => {
    const input = new Map([["fr-FR", "Bonjour"]]);
    const value = iString(input);
    input.set("fr-FR", "Salut");
    input.set("de-DE", "Hallo");
    assert.deepEqual(
      value.entries(),
      [["fr-FR", "Bonjour"]],
      "MAP INPUT ALIASED",
    );
  });

  it("resolves a sole non-default variant the same way from every form", () => {
    const forms = [
      new IString({ variants: { "fr-FR": "Bonjour" } }),
      iString(new Map([["fr-FR", "Bonjour"]])),
      iString([["fr-FR", "Bonjour"]]),
      zIString.parse({ variants: { "fr-FR": "Bonjour" } }),
      parseIStringLiteral("'Bonjour'~fr-FR"),
    ];
    for (const value of forms) {
      assert.equal(
        value.get("en-US"),
        "Bonjour",
        "SOLE VARIANT DID NOT FALL BACK",
      );
    }
  });
});

describe("JSON keys", () => {
  it("refuses an own __proto__ variant key instead of dropping it", () => {
    const input: unknown = JSON.parse(
      '{"variants":{"__proto__":"x","en-US":"Hi"}}',
    );
    assert.equal(
      zIString.safeParse(input).success,
      false,
      "__PROTO__ KEY DROPPED BY SAFEPARSE",
    );
  });
});

describe("constructor invariants and deterministic serialization", () => {
  it("refuses empty variants, null inputs, and non-string values consistently", () => {
    assert.throws(
      () => new IString({ variants: {} }),
      /IString must have at least one locale variant/,
    );
    assert.throws(
      () => new IString(new Map()),
      /IString must have at least one locale variant/,
    );
    assert.throws(
      () => new IString([]),
      /IString must have at least one locale variant/,
    );
    assert.throws(
      () => new IString(null as unknown as string),
      /Invalid variants input for IString/,
    );
    assert.throws(
      () =>
        new IString({ variants: null as unknown as Record<string, string> }),
      /Invalid variants input for IString/,
    );
    assert.throws(
      () =>
        new IString({
          variants: { "en-US": 42 as unknown as string },
        }),
      /Variant value must be a string/,
    );
    assert.throws(
      () => new IString(new Map([["en-US", 42 as unknown as string]])),
      /Variant value must be a string/,
    );
  });

  it("orders non-default locales deterministically by ASCII code point", () => {
    const value = new IString({
      variants: { "de-DE": "B", ch: "A", "en-US": "Default" },
    });
    assert.equal(value.toString(), '"Default"~en-US "A"~ch "B"~de-DE');
  });
});
