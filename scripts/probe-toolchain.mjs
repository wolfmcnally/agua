// Loads every named development dependency and runs every recurring tool once.
// bin/setup runs this after a frozen install; any failure is a setup failure.
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const require = createRequire(new URL("../package.json", import.meta.url));

const modules = [
  "@eslint/js",
  "eslint",
  "globals",
  "prettier",
  "typescript",
  "typescript-eslint",
  "@types/node/package.json",
];
for (const name of modules) {
  if (name.endsWith("/package.json")) {
    require(name);
  } else {
    await import(require.resolve(name));
  }
}

const tools = [
  ["tsc", "--version"],
  ["eslint", "--version"],
  ["prettier", "--version"],
];
for (const [tool, flag] of tools) {
  const result = spawnSync(`${root}node_modules/.bin/${tool}`, [flag], {
    stdio: "ignore",
  });
  if (result.status !== 0) {
    console.error(
      `PROBE FAIL ${tool} ${flag} (exit ${result.status ?? result.signal})`,
    );
    process.exit(1);
  }
}
console.log(`PROBE PASS ${modules.length} modules, ${tools.length} tools`);
