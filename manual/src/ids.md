# Identifiers

`@wolfmcnally/ids` generates random identifiers and converts them between two forms: the standard UUID text, and a FUID, the same 128 bits written as a short alphanumeric string that fits in URLs, file names and readable text.

IDs is not yet published to npm; [Get Started](getting-started.md) shows how to build it and install a packed tarball.

## Generating and converting

`newFuid` makes a random FUID; `newUuid` makes a random version-4 UUID. `uuidToFuid` and `fuidToUuid` convert between them without loss.

```ts
import { fuidToUuid, newFuid, uuidToFuid } from "@wolfmcnally/ids";

const fuid = uuidToFuid("7b06fb9f-cb59-4c6d-a38c-028d27193acd");
console.log(fuid); // 3k9FL4LZe71geQdbOyCvz3
console.log(fuidToUuid(fuid)); // 7b06fb9f-cb59-4c6d-a38c-028d27193acd

console.log(/^[0-9A-Za-z]+$/.test(newFuid())); // true
```

FUIDs use base 62, digits then upper- then lower-case letters. Leading zero bytes are kept, so the nil UUID becomes sixteen zeros.

## Validating

`Fuid` is a branded string type: the decoding functions accept only a value that came from `newFuid`, a conversion, or validation. `validateFuid` returns the value when it is a nonempty alphanumeric string and `undefined` otherwise; `zFuid` is the same rule as a Zod schema.

```ts
import { fuidToUuid, validateFuid, zFuid } from "@wolfmcnally/ids";

const checked = validateFuid("3k9FL4LZe71geQdbOyCvz3");
if (checked !== undefined) {
  console.log(fuidToUuid(checked)); // 7b06fb9f-cb59-4c6d-a38c-028d27193acd
}
console.log(validateFuid("not valid!")); // undefined
console.log(zFuid.safeParse("a-b").success); // false
```

Validation checks the alphabet only, not that a string encodes a UUID. Conversions are permissive with malformed input: UUID text with non-hex characters encodes only its leading complete hex pairs, and a short FUID decodes to incomplete UUID text. The package's `README.md` lists every case.

## Integers

`intToFuid` and `fuidToInt` write signed 64-bit integers in the same alphabet, without leading zeros. Values outside JavaScript's safe integer range are not exact.

```ts
import { fuidToInt, intToFuid } from "@wolfmcnally/ids";

console.log(intToFuid(852751187393)); // F0ob4rZ
console.log(fuidToInt(intToFuid(852751187393))); // 852751187393
console.log(intToFuid(0)); // 0
console.log(intToFuid(-1)); // LygHa16AHYF
```

A fractional, non-finite or out-of-range number throws a `RangeError`.

## Reference

| Export | Purpose |
|---|---|
| `newUuid`, `newFuid` | Random identifiers |
| `uuidToFuid`, `fuidToUuid` | Conversion between UUID text and FUIDs |
| `intToFuid`, `fuidToInt` | Signed 64-bit integers in the FUID alphabet |
| `Fuid`, `FUID_REGEX`, `zFuid`, `validateFuid` | The branded type and its validation |
