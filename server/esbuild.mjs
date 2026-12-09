import { build } from "esbuild";
import fs from "node:fs";
import { builtinModules } from "node:module";

const externals = new Set(["better-sqlite3", "sharp"]);
// Optional native accelerators. ws loads them inside try/catch and falls back
// to JavaScript when they are not installed.
const optional = new Set(["bufferutil", "utf-8-validate"]);

const builtins = new Set([
  ...builtinModules,
  ...builtinModules.map((name) => `node:${name}`),
]);

const result = await build({
  entryPoints: ["src/index.ts"],
  outfile: "dist/index.js",
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  sourcemap: true,
  external: [...externals],
  // CJS dependencies call require() for Node builtins. ESM has no require
  // unless we create one.
  banner: {
    js: `import { createRequire as __promoCreateRequire } from "node:module";
const require = __promoCreateRequire(import.meta.url);
`,
  },
  metafile: true,
  logLevel: "info",
});

const specifiers = new Set();
const output = result.metafile?.outputs["dist/index.js"];

for (const imported of output?.imports ?? []) {
  if (imported.external) specifiers.add(imported.path);
}

const code = fs.readFileSync("dist/index.js", "utf8");

for (const match of code.matchAll(/__require\(\s*["']([^"']+)["']/g)) {
  specifiers.add(match[1]);
}

const unexpected = [...specifiers].filter(
  (specifier) =>
    !externals.has(specifier) &&
    !optional.has(specifier) &&
    !builtins.has(specifier),
);

if (unexpected.length > 0) {
  console.error("Bundle still imports packages that should have been inlined:");
  for (const specifier of unexpected) console.error(`  ${specifier}`);
  process.exit(1);
}
