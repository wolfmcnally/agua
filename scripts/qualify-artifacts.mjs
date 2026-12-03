// Qualifies each workspace package as a standalone artifact. Builds from clean output,
// packs every package twice to prove the tarballs are reproducible, checks every member,
// then installs each root alone into a fresh npm consumer outside the checkout. There it
// runs the public import, type-checks strictly, reads the installed graph, and shows that
// Color fails without its Numeric peer. Writes artifacts.json only when everything passes;
// with --check it compares the fresh tarballs with the committed record instead.
// Installs read zod from the public registry, so this is not part of the offline gate.
// AGUA_PRIVATE_DENYLIST may name a file outside the tree, one term per line; members are
// then scanned for those terms, case-insensitively and anywhere in the text, so scoped
// names, paths and hash prefixes match. The list stays outside the repository.
// Package names after the flags (for example `ids`) limit the install checks and the record
// to those packages; every other package's entry in artifacts.json is kept as it is.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const record = join(root, "artifacts.json");
const output = join(root, ".artifacts");
const check = process.argv.includes("--check");
const boundaries = JSON.parse(
  readFileSync(join(root, "boundaries.json"), "utf8"),
);
const packages = Object.keys(boundaries.packages).map(
  (name) => name.split("/")[1],
);
const named = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const selected = named.length ? named : packages;
const pnpm = process.env.npm_execpath;
const npm = join(dirname(process.execPath), "npm");
const tsc = join(root, "node_modules/.bin/tsc");
const temporary = [];

const fail = (reason) => {
  console.error(`QUALIFY FAIL ${reason}`);
  for (const dir of temporary) rmSync(dir, { recursive: true, force: true });
  process.exit(1);
};
const run = (command, args, cwd, { quiet = false } = {}) => {
  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    env: {
      ...process.env,
      PATH: `${dirname(process.execPath)}:${process.env.PATH}`,
    },
  });
  if (!quiet && result.status !== 0) {
    fail(
      `${[command, ...args].join(" ")} exited ${result.status}\n${result.stdout}${result.stderr}`,
    );
  }
  return result;
};
const scratch = (prefix) => {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  temporary.push(dir);
  return dir;
};
const sha = (bytes, algorithm, encoding) =>
  createHash(algorithm).update(bytes).digest(encoding);

if (!pnpm) fail("run through pnpm: npm_execpath is not set");
for (const name of selected)
  if (!packages.includes(name)) fail(`unknown package: ${name}`);
const denylistPath = process.env.AGUA_PRIVATE_DENYLIST;
const denylist = denylistPath
  ? readFileSync(denylistPath, "utf8")
      .split("\n")
      .map((t) => t.trim())
      .filter(Boolean)
  : [];
if (denylistPath && denylist.length === 0)
  fail("AGUA_PRIVATE_DENYLIST names an empty list");

// 1. Clean build: stale files in dist/ would otherwise ship.
for (const name of packages) {
  for (const generated of ["dist", "build"]) {
    rmSync(join(root, "packages", name, generated), {
      recursive: true,
      force: true,
    });
  }
}
run(pnpm, ["-r", "--workspace-concurrency=1", "run", "build"], root);

// 2. Pack each package twice; the bytes must match.
const packs = [scratch("agua-pack-a-"), scratch("agua-pack-b-")];
const artifacts = packages.map((name) => {
  const files = packs.map((dest) => {
    run(
      pnpm,
      [
        "--dir",
        join(root, "packages", name),
        "pack",
        "--pack-destination",
        dest,
      ],
      root,
    );
    const tgz = readdirSync(dest).find((f) =>
      f.startsWith(`wolfmcnally-${name}-`),
    );
    if (!tgz) fail(`${name}: pnpm pack produced no tarball`);
    return join(dest, tgz);
  });
  const [first, second] = files.map((f) => readFileSync(f));
  if (!first.equals(second))
    fail(`${name}: packing twice produced different tarballs`);
  const manifest = JSON.parse(
    readFileSync(join(root, "packages", name, "package.json"), "utf8"),
  );
  return {
    name: manifest.name,
    version: manifest.version,
    file: files[0].split("/").pop(),
    path: files[0],
    size: first.length,
    sha256: sha(first, "sha256", "hex"),
    integrity: `sha512-${sha(first, "sha512", "base64")}`,
  };
});

// 3. Members: exactly the intended files, and no absolute paths inside them.
for (const [index, name] of packages.entries()) {
  const artifact = artifacts[index];
  const modules = readdirSync(join(root, "packages", name, "src"))
    .filter((f) => f.endsWith(".ts"))
    .map((f) => f.slice(0, -3));
  const expected = [
    "package.json",
    "README.md",
    "LICENSE",
    ...modules.flatMap((m) => [`dist/${m}.js`, `dist/${m}.d.ts`]),
  ].sort();
  const listing = run("tar", ["-tzf", artifact.path], root)
    .stdout.trim()
    .split("\n");
  const actual = listing.map((m) => m.replace(/^package\//, "")).sort();
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    const extra = actual.filter((m) => !expected.includes(m));
    const missing = expected.filter((m) => !actual.includes(m));
    fail(
      `${name}: archive members differ; extra [${extra}] missing [${missing}]`,
    );
  }
  // The packed manifest and license are what a registry publishes.
  const member = (file) =>
    run("tar", ["-xzOf", artifact.path, `package/${file}`], root).stdout;
  const packed = JSON.parse(member("package.json"));
  const fields = JSON.stringify([
    packed.private,
    packed.license,
    packed.publishConfig,
    packed.repository,
    packed.homepage,
  ]);
  if (
    fields !==
    JSON.stringify([
      undefined,
      "MIT",
      { access: "public" },
      undefined,
      undefined,
    ])
  ) {
    fail(`${name}: packed manifest is not a public MIT release: ${fields}`);
  }
  if (!member("LICENSE").includes("Copyright (c) 2026 Wolf McNally")) {
    fail(`${name}: LICENSE lacks the copyright line`);
  }
  const body = run("tar", ["-xzOf", artifact.path], root).stdout;
  const leak = /\/Users\/|\/home\/|\b[A-Za-z]:\\/.exec(body);
  if (leak) fail(`${name}: archive contains an absolute path (${leak[0]})`);
  for (const term of denylist) {
    if (body.toLowerCase().includes(term.toLowerCase())) {
      fail(
        `${name}: archive contains a private term from AGUA_PRIVATE_DENYLIST`,
      );
    }
  }
}

// 4. Consumers outside the checkout, one per root.
const tarball = (name) => artifacts[packages.indexOf(name)].path;
const smoke = {
  numeric: `import { lerp } from "@wolfmcnally/numeric";\nconst value: number = lerp(0.25, [4, 12]);\nif (value !== 6) throw new Error("numeric smoke failed");\n`,
  color: `import { Color } from "@wolfmcnally/color";\nconst hex: string = Color.fromHsl(1.25, 1, 0.5).toHex();\nif (hex !== "#80ff00") throw new Error("color smoke failed: " + hex);\n`,
  ids: `import { fuidToUuid, uuidToFuid } from "@wolfmcnally/ids";\nconst fuid = uuidToFuid("7b06fb9f-cb59-4c6d-a38c-028d27193acd");\nconst uuid: string = fuidToUuid(fuid);\nif (fuid !== "3k9FL4LZe71geQdbOyCvz3" || uuid !== "7b06fb9f-cb59-4c6d-a38c-028d27193acd") throw new Error("ids smoke failed");\n`,
  istring: `import { parseIStringLiteral } from "@wolfmcnally/istring";\nconst text: string = parseIStringLiteral("'Hello'~en-US 'Olá'~pt-BR").get("pt-BR");\nif (text !== "Olá") throw new Error("istring smoke failed");\n`,
};
const manifests = Object.fromEntries(
  packages.map((name) => [
    name,
    JSON.parse(
      readFileSync(join(root, "packages", name, "package.json"), "utf8"),
    ),
  ]),
);
const versionByPackageName = Object.fromEntries(
  Object.values(manifests).map((manifest) => [manifest.name, manifest.version]),
);
const resolvedDeps = (manifest) => {
  const accepted = boundaries.packages[manifest.name] ?? [];
  const entries = [
    ...Object.entries(manifest.peerDependencies ?? {}).map(([dep]) => [
      dep,
      versionByPackageName[dep],
    ]),
    ...Object.entries(manifest.dependencies ?? {}).map(([dep, ver]) => [
      dep,
      dep === "zod" ? boundaries.zod : ver,
    ]),
  ];
  for (const [dep, ver] of entries) {
    if (!accepted.includes(dep) || !ver) {
      fail(`${manifest.name}: dependency ${dep} outside accepted boundaries`);
    }
  }
  entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return Object.fromEntries(entries);
};
const graphs = Object.fromEntries(
  packages.map((name) => {
    const manifest = manifests[name];
    const peers = Object.keys(manifest.peerDependencies ?? {}).map(
      (dep) => manifests[dep.split("/")[1]],
    );
    const rootEntries = [manifest, ...peers]
      .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
      .map((m) => [m.name, resolvedDeps(m)]);
    return [name, Object.fromEntries(rootEntries)];
  }),
);
// Every physical installation under node_modules, nested copies included, as path → name@version.
const installed = (dir, prefix = "node_modules") => {
  const found = {};
  const base = join(dir, prefix);
  if (!existsSync(base)) return found;
  for (const entry of readdirSync(base)) {
    if (entry.startsWith(".")) continue;
    const names = entry.startsWith("@")
      ? readdirSync(join(base, entry)).map((n) => `${entry}/${n}`)
      : [entry];
    for (const name of names) {
      const at = `${prefix}/${name}`;
      const manifest = JSON.parse(
        readFileSync(join(dir, at, "package.json"), "utf8"),
      );
      found[at] = `${manifest.name}@${manifest.version}`;
      Object.assign(found, installed(dir, `${at}/node_modules`));
    }
  }
  return found;
};
const physical = Object.fromEntries(
  packages.map((name) => {
    const seen = new Map();
    for (const [pkgName, deps] of Object.entries(graphs[name])) {
      seen.set(pkgName, versionByPackageName[pkgName]);
      for (const [dep, ver] of Object.entries(deps)) {
        seen.set(dep, ver);
      }
    }
    return [
      name,
      Array.from(seen.entries())
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([pkgName, ver]) => `${pkgName}@${ver}`),
    ];
  }),
);
const consumer = (installs, extraArgs = []) => {
  const dir = scratch("agua-consumer-");
  writeFileSync(
    join(dir, "package.json"),
    JSON.stringify({ name: "consumer", private: true, type: "module" }),
  );
  run(
    npm,
    ["install", "--no-audit", "--no-fund", ...extraArgs, ...installs],
    dir,
  );
  return dir;
};
for (const name of selected) {
  const installs =
    name === "color" ? [tarball("numeric"), tarball("color")] : [tarball(name)];
  const dir = consumer(installs);
  writeFileSync(join(dir, "smoke.ts"), smoke[name]);
  writeFileSync(
    join(dir, "smoke.mjs"),
    smoke[name].replace(/: (number|string)/g, ""),
  );
  writeFileSync(
    join(dir, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        target: "ES2022",
        module: "NodeNext",
        moduleResolution: "NodeNext",
        strict: true,
        skipLibCheck: false,
        lib: ["ES2022"],
        types: [],
        noEmit: true,
      },
      files: ["smoke.ts"],
    }),
  );
  run(process.execPath, ["smoke.mjs"], dir);
  run(tsc, ["-p", "tsconfig.json"], dir);
  const tree =
    JSON.parse(run(npm, ["ls", "--all", "--json"], dir).stdout).dependencies ??
    {};
  const shape = Object.fromEntries(
    Object.entries(tree).map(([dep, info]) => [
      dep,
      Object.fromEntries(
        Object.entries(info.dependencies ?? {}).map(([d, i]) => [d, i.version]),
      ),
    ]),
  );
  // One physical copy of each package, all at the top level: a nested second Numeric fails here.
  const copies = installed(dir);
  const want = Object.fromEntries(
    physical[name].map((id) => [
      `node_modules/${id.slice(0, id.lastIndexOf("@"))}`,
      id,
    ]),
  );
  if (
    JSON.stringify(copies, Object.keys(copies).sort()) !==
    JSON.stringify(want, Object.keys(want).sort())
  ) {
    fail(
      `${name}: installed copies ${JSON.stringify(copies)} are not ${JSON.stringify(want)}`,
    );
  }
  if (JSON.stringify(shape) !== JSON.stringify(graphs[name])) {
    fail(
      `${name}: installed graph ${JSON.stringify(shape)} is not ${JSON.stringify(graphs[name])}`,
    );
  }
}

// 5. Without its Numeric peer, Color's import must fail.
if (selected.includes("color")) {
  const lonely = consumer([tarball("color")], ["--legacy-peer-deps"]);
  writeFileSync(join(lonely, "smoke.mjs"), 'import "@wolfmcnally/color";\n');
  const missing = run(process.execPath, ["smoke.mjs"], lonely, { quiet: true });
  if (missing.status === 0 || !/@wolfmcnally\/numeric/.test(missing.stderr)) {
    fail(
      "color: importing without its Numeric peer did not fail on the missing peer",
    );
  }
}

// 6. Record, or compare with the record.
const fresh = artifacts.map(
  ({ name, version, file, size, sha256, integrity }) => ({
    name,
    version,
    file,
    size,
    sha256,
    integrity,
  }),
);
const kept = existsSync(record)
  ? JSON.parse(readFileSync(record, "utf8")).packages
  : [];
const entries = packages
  .map((name, index) =>
    selected.includes(name)
      ? fresh[index]
      : kept.find((e) => e.name === fresh[index].name),
  )
  .filter(Boolean);
const body =
  JSON.stringify({ schema: "agua.artifacts.v1", packages: entries }, null, 2) +
  "\n";
if (check) {
  if (!existsSync(record) || readFileSync(record, "utf8") !== body) {
    fail("artifacts.json does not match the freshly packed tarballs");
  }
} else {
  writeFileSync(record, body);
}
rmSync(output, { recursive: true, force: true });
mkdirSync(output);
for (const [index, artifact] of artifacts.entries())
  if (selected.includes(packages[index]))
    copyFileSync(artifact.path, join(output, artifact.file));
for (const dir of temporary) rmSync(dir, { recursive: true, force: true });
console.log(
  denylist.length
    ? `QUALIFY private-term scan: ${denylist.length} terms, none found`
    : "QUALIFY private-term scan: not configured (AGUA_PRIVATE_DENYLIST unset)",
);
console.log(
  `QUALIFY PASS ${fresh
    .filter((e, index) => selected.includes(packages[index]))
    .map((e) => `${e.name}@${e.version} ${e.sha256.slice(0, 12)}`)
    .join(", ")}`,
);
