import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

const readJson = (url) => JSON.parse(readFileSync(url, "utf8"));

export function testPackageManifest(packageName, testFileUrl) {
  const manifest = readJson(new URL("../package.json", testFileUrl));
  const boundaries = readJson(new URL("../../../boundaries.json", testFileUrl));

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
      ].flatMap((field) => Object.keys(manifest[field] ?? {}));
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
        const version = manifest[field]?.zod;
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
}
