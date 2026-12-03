# Get Started

## Install from npm

```bash
npm install @wolfmcnally/istring
```

```bash
npm install @wolfmcnally/color @wolfmcnally/numeric
```

```bash
npm install @wolfmcnally/ids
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

- `wolfmcnally-numeric-0.2.1.tgz`
- `wolfmcnally-color-0.2.1.tgz`
- `wolfmcnally-istring-0.2.1.tgz`
- `wolfmcnally-ids-0.2.1.tgz`

`artifacts.json` records each published tarball's size, SHA-256 and npm integrity string. At the release tag, rebuild the tarballs and confirm they match the record byte for byte:

```bash
./bin/pnpm run qualify --check
```

Naming packages, as in `./bin/pnpm run qualify --check ids`, limits the qualification to them and leaves the other entries alone.

## Use tarballs you built

Install the tarballs you need by file path. Install `@wolfmcnally/numeric` alongside `@wolfmcnally/color`, because Color uses it as a peer dependency and fails to import without it.

```bash
npm install /path/to/agua/.artifacts/wolfmcnally-numeric-0.2.1.tgz /path/to/agua/.artifacts/wolfmcnally-color-0.2.1.tgz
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
