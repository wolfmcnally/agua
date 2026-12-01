# IDs

💦 Agua · by Wolf McNally · [Handbook](https://wolfmcnally.github.io/agua/ids.html) · [View on GitHub](https://github.com/wolfmcnally/agua)

Random identifiers are easiest to store and compare as UUIDs, but a 36-character UUID is long and awkward in URLs, file names and readable text. IDs generates random UUIDs and FUIDs: the same 128 bits written as a short alphanumeric string. It converts both ways, validates FUIDs with a Zod schema and a branded TypeScript type, and also encodes signed 64-bit integers in the same alphabet.

IDs is not yet published to npm. Build it from the repository, or install a tarball packed from it, as the handbook's [Get Started](https://wolfmcnally.github.io/agua/getting-started.html) chapter describes.

```ts
import { fuidToUuid, intToFuid, newFuid, uuidToFuid, validateFuid } from "@wolfmcnally/ids";

uuidToFuid("7b06fb9f-cb59-4c6d-a38c-028d27193acd"); // "3k9FL4LZe71geQdbOyCvz3"
fuidToUuid(uuidToFuid("7b06fb9f-cb59-4c6d-a38c-028d27193acd")); // the UUID again
intToFuid(852751187393); // "F0ob4rZ"
validateFuid("not valid!"); // undefined
newFuid(); // a new random FUID
```

`newUuid()` generates a random version-4 UUID. `newFuid()` converts a new UUID to base 62 with the alphabet `0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz`. `FUID_REGEX`, `zFuid` and `validateFuid` accept nonempty ASCII alphanumeric strings; they do not check that a string encodes a UUID or an integer of a particular width. `Fuid` is a branded string type, so decoding functions take only a validated or generated FUID.

`uuidToFuid` and `fuidToUuid` convert between the hexadecimal UUID text and base-62 bytes. Leading zero bytes are kept, so the nil UUID encodes as sixteen zeros. `intToFuid` and `fuidToInt` convert signed 64-bit big-endian integers through JavaScript numbers; zero encodes as `"0"`, and values outside the safe integer range are not exact.

The conversions are permissive with malformed input rather than validating it:

| Input | Behavior |
| --- | --- |
| UUID text with braces or other non-hex characters | Encodes only the leading complete hex pairs, often an empty string |
| Upper-case or undashed UUID text | Encodes the same bytes as the canonical form |
| A FUID with a character outside the alphabet | Throws `Non-base62 character` |
| A FUID of more than eight bytes, to `fuidToInt` | Throws `RangeError` |
| A short FUID, to `fuidToUuid` | Returns incomplete UUID text |
| A non-integer, non-finite or out-of-range number, to `intToFuid` | Throws `RangeError` |

Validate input you do not control before decoding it.

Runtime dependencies are `uuid` 11.0.3, `base-x` 5.0.0 and Zod 4.1.5, all MIT. A moderate advisory ([GHSA-w5hq-g745-h8pq](https://github.com/uuidjs/uuid/security/advisories/GHSA-w5hq-g745-h8pq)) affects `uuid`'s v3, v5 and v6 functions when a caller supplies an output buffer; this package calls only `v4()` with no arguments.

The package is an ES module with TypeScript declarations, tested on Node 24 with TypeScript's `NodeNext` module resolution. Version 0.1.0 is a preview: the API may change before 1.0.
