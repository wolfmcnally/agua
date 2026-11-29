import assert from "node:assert/strict";
import { test } from "node:test";
import { IString } from "@wolfmcnally/istring";

test("localized source serialization retains sole and empty variants", () => {
  assert.equal(
    new IString({ variants: { "he-IL": "**שלום**" } }).toString(),
    '"**שלום**"~he-IL',
    "SOLE_LOCALE_LOST",
  );
  assert.equal(
    new IString({ variants: { "en-US": "", "he-IL": "source" } }).toString(),
    '""~en-US "source"~he-IL',
    "EMPTY_VARIANT_LOST",
  );
});
