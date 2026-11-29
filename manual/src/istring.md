# Localized Strings

`@wolfmcnally/istring` gives you `IString`: an immutable string that holds one variant per locale, plus an optional description for translators. It resolves a locale in a fixed order, writes a compact literal, and round-trips through JSON.

## Creating and reading

Write a literal of `<string>~<tag>` segments, or pass a map, a list of pairs, a JSON object or a plain string. A plain string means `en-US`.

```ts
import { iString, parseIStringLiteral } from "@wolfmcnally/istring";

const greeting = parseIStringLiteral(`'Hello'~en-US 'Olá'~pt-BR`);
console.log(greeting.get("pt-BR")); // Olá
console.log(greeting.get("fr-FR")); // Hello
console.log(greeting.toString()); // "Hello"~en-US "Olá"~pt-BR

const plain = iString("Plain");
console.log(plain.isBasic); // true

const french = iString(new Map([["fr", "Bonjour"]]));
console.log(french.get("de")); // Bonjour
```

`get(tag)` looks for the requested locale, then falls back to the only variant if there is just one, then to `en-US`. It never throws: a tag that is not valid counts as missing.

An empty string counts as missing too, even when it is stored explicitly, so lookup carries on to the next fallback. When no fallback has any text, `get` returns an empty string.

```ts
import { parseIStringLiteral } from "@wolfmcnally/istring";

const partial = parseIStringLiteral(`'Hello'~en-US ''~fr`);
console.log(partial.get("fr")); // Hello

const noDefault = parseIStringLiteral(`''~en-US 'Bonjour'~fr`);
console.log(JSON.stringify(noDefault.get("de"))); // ""
console.log(noDefault.get("fr")); // Bonjour
```

## Locale tags

Any tag that `Intl.getCanonicalLocales` accepts is valid; no registration is needed. Tags are canonicalized on the way in, and two spellings of the same tag in one value are refused.

```ts
import { canonicalLocaleTag, iString } from "@wolfmcnally/istring";

console.log(canonicalLocaleTag("iw-IL")); // he-IL
console.log(canonicalLocaleTag("EN-us")); // en-US
console.log(canonicalLocaleTag("th-TH-u-ca-gregory")); // th-TH-u-ca-gregory

try {
  iString([
    ["en-US", "Hi"],
    ["EN-us", "Hey"],
  ]);
} catch (error) {
  console.log((error as Error).message); // Duplicate locale variant: en-US
}
```

Whether a runtime has formatting data for a tag, which locales your interface ships, and your own fallback policy are up to your application.

## JSON

`toJSON` writes a plain string when the value is a single `en-US` variant without a description, and an object otherwise. `IString.fromJSON` and the Zod schema `zIString` read both forms.

```ts
import { IString, parseIStringLiteral } from "@wolfmcnally/istring";

const greeting = parseIStringLiteral(`'Hello'~en-US 'Olá'~pt-BR`);
console.log(JSON.stringify(greeting)); // {"variants":{"en-US":"Hello","pt-BR":"Olá"}}

const restored = IString.fromJSON({ variants: { "en-US": "Hi", de: "Hallo" }, description: "greeting" });
console.log(restored.get("de"), restored.description); // Hallo greeting
console.log(JSON.stringify(IString.fromJSON("Hi"))); // "Hi"
```

## Literals inside other text

`parseIStringLiteral` requires the whole text to be one literal. To read a literal embedded in a larger source, such as a configuration file, use `readIStringLiteral` at an offset. It returns the value, where the literal ends, and the span of each segment's string and tag. Both functions throw `IStringLiteralError`, which carries the offset of the problem.

```ts
import { IStringLiteralError, parseIStringLiteral, readIStringLiteral } from "@wolfmcnally/istring";

const source = `title = 'Hi'~en 'Salut'~fr; rest`;
const read = readIStringLiteral(source, 8);
console.log(source.slice(read.start, read.end)); // 'Hi'~en 'Salut'~fr
console.log(read.segments[1]?.tag); // { start: 24, end: 26 }

try {
  parseIStringLiteral(`'Hi'~en extra`);
} catch (error) {
  if (error instanceof IStringLiteralError) {
    console.log(error.offset, error.message); // 8 Failed to parse IString literal: Unexpected content after IString literal
  }
}
```

Strings use single or double quotes with JSON escapes. Whitespace, newlines and semicolons may separate segments, and a tilde separates a string from its tag only when a tag follows directly.

## Reference

| Export | Purpose |
|---|---|
| `IString`, `iString` | The value and a shorthand constructor; `get` (an empty variant counts as missing, and `""` is returned when no fallback has text), `entries`, `equals`, `isBasic`, `isEmpty`, `description`, `toJSON`, `toString`, `fromJSON` |
| `parseIStringLiteral`, `readIStringLiteral`, `IStringLiteralError` | The literal format, standalone or embedded |
| `canonicalLocaleTag`, `LocaleTag`, `DEFAULT_LOCALE_TAG` | Locale tag validation; the default is `en-US` |
| `zIString`, `zStringOrIString`, `StringOrIString` | Zod schemas and the matching type |
