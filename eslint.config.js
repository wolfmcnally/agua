import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import globals from "globals";
import ts from "typescript-eslint";

import boundaries from "./boundaries.json" with { type: "json" };

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

// A package's source may import only its accepted packages (and their subpaths) and
// relative paths that stay inside the package: one leading ./ or ../, no further `..`.
const boundary = Object.entries(boundaries.packages).map(([name, accepted]) => {
  const allowed = [
    "\\.{1,2}/(?!(?:.*/)?\\.\\.(?:/|$))",
    ...accepted.map((dependency) => `${escape(dependency)}(?:/|$)`),
  ];
  return {
    files: [`packages/${name.split("/")[1]}/src/**/*.ts`],
    rules: {
      // no-restricted-imports does not see import(); the sources use none, so refuse it.
      "no-restricted-syntax": [
        "error",
        {
          selector: "ImportExpression",
          message: `dynamic import in the ${name} boundary`,
        },
      ],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: `^(?!(?:${allowed.join("|")}))`,
              message: `outside the ${name} boundary in boundaries.json`,
            },
          ],
        },
      ],
    },
  };
});

export default defineConfig(
  { ignores: ["**/dist/", "**/build/", "**/node_modules/"] },
  js.configs.recommended,
  ts.configs.recommended,
  {
    files: ["scripts/**", "*.js", "packages/*/test/**/*.mjs"],
    languageOptions: { globals: { ...globals.node } },
  },
  // Type-witness files declare values only to carry negative witnesses.
  {
    files: ["packages/*/test/types.ts"],
    rules: { "@typescript-eslint/no-unused-vars": "off" },
  },
  ...boundary,
);
