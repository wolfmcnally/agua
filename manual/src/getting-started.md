# Get Started

## Install from npm

```bash
npm install @wolfmcnally/istring
```

```bash
npm install @wolfmcnally/color @wolfmcnally/numeric
```

## Build from source

You need Git and Node 24.22.0 with Corepack. From the repository root, install the pinned dependencies:

```bash
./bin/setup
```

Run every test:

```bash
./bin/test
```

## Produce the package tarballs

The qualification builds each package from clean output, packs it, installs it alone into a fresh npm project outside the checkout, and checks that it runs and type-checks there. It reads `zod` from the public npm registry, so it needs network access.

```bash
./bin/pnpm run qualify
```

On success it prints `QUALIFY PASS`, rewrites `artifacts.json` with what it built (keep that change out of commits unless you are preparing a release) and leaves the tarballs in `.artifacts/`:

- `wolfmcnally-numeric-0.1.0.tgz`
- `wolfmcnally-color-0.1.0.tgz`
- `wolfmcnally-istring-0.1.0.tgz`
- `wolfmcnally-ids-0.1.0.tgz`

`artifacts.json` records each tarball's size, SHA-256 and npm integrity string: the published 0.1.0 tarballs of Numeric, Color and IString, and the IDs tarball built from this repository. Naming packages limits the qualification to them and leaves the other entries alone. To rebuild the IDs tarball and confirm it matches the record byte for byte, run:

```bash
./bin/pnpm run qualify --check ids
```

The repository's README explains how to reproduce the published tarballs.

## Use tarballs you built

Install the tarballs you need by file path. Install `@wolfmcnally/numeric` alongside `@wolfmcnally/color`, because Color uses it as a peer dependency and fails to import without it.

```bash
npm install /path/to/agua/.artifacts/wolfmcnally-numeric-0.1.0.tgz /path/to/agua/.artifacts/wolfmcnally-color-0.1.0.tgz
```

npm records each tarball's integrity in your lockfile, so a changed tarball is detected on the next install. To keep a build independent of the checkout, copy the tarballs into your own repository (for example a `vendor/` directory) and install them from there. Compare their SHA-256 with `artifacts.json` before you do:

```bash
shasum -a 256 .artifacts/*.tgz
```

The packages are ES modules with TypeScript declarations. They work with `"type": "module"` and, in TypeScript, `"module": "NodeNext"` with strict checking and `skipLibCheck: false`, which is how the qualification checks them.

```ts
import { Color } from "@wolfmcnally/color";

console.log(Color.fromHsl(2 / 3, 1, 0.5).toHex()); // #0000ff
```
