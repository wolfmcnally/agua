# 💦 Agua

by Wolf McNally · [Handbook](https://wolfmcnally.github.io/agua/) · [View on GitHub](https://github.com/wolfmcnally/agua)

Programs that support light and dark modes, or several languages, keep needing the same values: a color that knows its light and dark forms and can be interpolated, and a string that carries its translations and resolves them for a locale predictably. Agua holds one implementation of each, as small TypeScript packages with no UI framework, DOM or application data in them, so a project installs exactly what it needs.

| Package | What it gives you |
|---|---|
| [`@wolfmcnally/color`](packages/color/README.md) | RGBA colors, adaptive light/dark colors, contrast-chosen foreground colors, and one parser and serializer for them |
| [`@wolfmcnally/istring`](packages/istring/README.md) | Strings with one variant per locale, a compact literal format, JSON round-tripping and a fixed fallback order |
| [`@wolfmcnally/numeric`](packages/numeric/README.md) | Number-validation schemas, range mapping, interpolation, rounding and formatting; Color builds on it |
| [`@wolfmcnally/ids`](packages/ids/README.md) | Random UUIDs and FUIDs, a compact alphanumeric form of the same 128 bits, with UUID and integer conversions; not yet on npm |

```bash
npm install @wolfmcnally/istring
```

```bash
npm install @wolfmcnally/color @wolfmcnally/numeric
```

The packages are ES modules with TypeScript declarations. Version 0.1.0 is a preview: the API may change before 1.0. Read the [handbook](https://wolfmcnally.github.io/agua/); its source is in [`manual/`](manual/src/introduction.md).

## Work on the source

You need Node 24.22.0, which includes Corepack. Install the pinned dependencies:

```bash
./bin/setup
```

Run every test:

```bash
./bin/test
```

Run lint, format, type checks and tests:

```bash
./bin/check
```

## Reproduce the npm packages

`artifacts.json` records the published 0.1.0 tarballs: each one's size, SHA-256 and npm integrity. To rebuild them from source and check them byte for byte, check out the 0.1.0 commit:

```bash
git checkout a0d0c033b9fd2b0b61d6cdc92217e6b5b8a4cfa3
```

Then run the qualification, which also installs each package into a fresh project and reads `zod` from the public registry:

```bash
./bin/pnpm run qualify --check
```

## License

MIT, see [`LICENSE`](LICENSE). Each package carries the same license.
