import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

const packageName = "@wolfmcnally/istring";

// Compiled to build/test/, so the package root is two levels up and the workspace four.
const readJson = (relative: string): Record<string, unknown> =>
  JSON.parse(
    readFileSync(new URL(relative, import.meta.url), "utf8"),
  ) as Record<string, unknown>;
const manifest = readJson("../../package.json");
const boundaries = readJson("../../../../boundaries.json") as {
  zod: string;
  packages: Record<string, string[]>;
};

describe(`${packageName} package boundary`, () => {
  it("names itself as its manifest does", () => {
    assert.equal(
      manifest.name,
      packageName,
      "PACKAGE NAME DIFFERS FROM ITS MANIFEST",
    );
  });

  // npm publishes a scoped package as restricted unless told otherwise.
  it("declares a public MIT release", () => {
    assert.deepEqual(
      {
        private: manifest.private,
        license: manifest.license,
        publishConfig: manifest.publishConfig,
      },
      {
        private: undefined,
        license: "MIT",
        publishConfig: { access: "public" },
      },
      "PACKAGE IS NOT A PUBLIC MIT RELEASE",
    );
  });

  it("declares only dependencies in its accepted graph", () => {
    const accepted = boundaries.packages[packageName] ?? [];
    const declared = [
      "dependencies",
      "peerDependencies",
      "optionalDependencies",
    ].flatMap((field) =>
      Object.keys(
        (manifest[field] as Record<string, string> | undefined) ?? {},
      ),
    );
    const outside = declared.filter((name) => !accepted.includes(name));
    assert.deepEqual(
      outside,
      [],
      `DEPENDENCY OUTSIDE THE ACCEPTED GRAPH: ${outside.join(", ")}`,
    );
  });

  it("pins zod exactly when it declares it", () => {
    for (const field of [
      "dependencies",
      "peerDependencies",
      "optionalDependencies",
    ]) {
      const version = (manifest[field] as Record<string, string> | undefined)
        ?.zod;
      if (version !== undefined) {
        assert.equal(
          version,
          boundaries.zod,
          `ZOD IS NOT PINNED AT ${boundaries.zod}`,
        );
      }
    }
  });
});
