# IString

💦 Agua · by Wolf McNally · [Handbook](https://wolfmcnally.github.io/agua/istring.html) · [View on GitHub](https://github.com/wolfmcnally/agua)

Text shown to people often needs several translations, a fallback when the requested one is missing, and a form that can be written in source, stored as JSON and read back without loss. IString is an immutable string holding one variant per locale and an optional description, with a compact literal format, JSON round-tripping and a fixed fallback order.

```sh
npm install @wolfmcnally/istring
```

```ts
import { iString, parseIStringLiteral, zIString } from "@wolfmcnally/istring";

const greeting = parseIStringLiteral(`'Hello'~en-US 'Olá'~pt-BR`);
greeting.get("pt-BR"); // "Olá"
JSON.stringify(greeting.toJSON()); // {"variants":{"en-US":"Hello","pt-BR":"Olá"}}
zIString.parse({ variants: { "fa-IR": "سلام" } }).get("fa-IR"); // "سلام"
iString("Plain"); // a plain string means en-US
```

Locale tags are open: any tag that `Intl.getCanonicalLocales` accepts is valid, including Unicode extensions such as `th-TH-u-ca-gregory`, and needs no registration. Tags are canonicalized on the way in (`iw-IL` becomes `he-IL`, `EN-us` becomes `en-US`). Two spellings of one canonical tag are refused at every input: the literal, JSON, and the object, map and tuple constructors. A tag `Intl` refuses is refused too. Whether formatter data exists for a tag, which locales your interface ships, its catalogs and its fallback policy are up to your application.

`get(tag)` looks up the canonical form of a valid tag, then falls back to a sole non-default variant, then to `en-US`; an invalid tag is treated as absent, so `get` never throws. A sole non-default variant falls back the same way whichever form created the value.

The literal format is `<string>~<tag>` segments, or one plain string meaning `en-US`. Strings use single or double quotes with JSON escapes; a tilde is a separator only when a tag follows it directly; and whitespace, newlines and semicolons may separate segments. `parseIStringLiteral` requires the whole text to be one literal. `readIStringLiteral(source, offset)` reads one literal inside larger text and reports the span of every segment's string and tag. Both throw `IStringLiteralError` with the offset of the problem.

The package is an ES module with TypeScript declarations, tested on Node 24 with TypeScript's `NodeNext` module resolution. Version 0.2.1 is a preview: the API may change before 1.0.
