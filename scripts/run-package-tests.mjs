// The workspace `test` script: runs every package's own test suite, or only the packages
// containing the given paths (packages/<name>[/...]). A file path selects its whole package.
// Anything outside packages/ is refused, so a focused run never silently reaches nothing.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { posix } from "node:path";

const packagesDir = new URL("../packages/", import.meta.url);
const packages = readdirSync(packagesDir, { withFileTypes: true })
  .filter(
    (entry) =>
      entry.isDirectory() &&
      existsSync(new URL(`${entry.name}/package.json`, packagesDir)),
  )
  .map((entry) => entry.name);

const filters = [];
for (const argument of process.argv.slice(2)) {
  // Normalize first, so `..` cannot climb out of a package or into another one.
  const match = /^packages\/([^/]+)(?:\/|$)/.exec(posix.normalize(argument));
  if (!match || !packages.includes(match[1])) {
    console.error(
      `TEST ERROR not a path inside a workspace package: ${argument}`,
    );
    process.exit(2);
  }
  const filter = `./packages/${match[1]}`;
  if (!filters.includes(filter)) {
    filters.push(filter);
  }
}

// pnpm names its own executable in npm_execpath for the scripts it runs.
const pnpm = process.env.npm_execpath;
if (!pnpm) {
  console.error("TEST ERROR run through pnpm: npm_execpath is not set");
  process.exit(2);
}
// Tests resolve packages through their built entry points, so every package is built
// first, in dependency order, even when only some packages are tested.
const run = (args) => spawnSync(pnpm, args, { stdio: "inherit" }).status ?? 1;
const built = run(["-r", "--workspace-concurrency=1", "run", "build"]);
if (built !== 0) {
  process.exit(built);
}
process.exit(
  run([
    "-r",
    "--workspace-concurrency=1",
    ...filters.flatMap((f) => ["--filter", f]),
    "run",
    "test",
  ]),
);
