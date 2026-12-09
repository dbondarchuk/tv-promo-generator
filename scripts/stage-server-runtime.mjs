/**
 * Copy the native packages the esbuild server bundle still loads at runtime.
 * Everything else is inlined into server/dist/index.js.
 *
 * Usage (repo root): node scripts/stage-server-runtime.mjs /runtime/node_modules
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const destRoot = path.resolve(process.argv[2] ?? "/runtime/node_modules");
const rootRequire = createRequire(path.resolve("package.json"));
const roots = ["better-sqlite3", "sharp"];
const copied = new Set();

function resolvePkgJson(resolver, name) {
  // @img/sharp-* exports "./package", not "./package.json".
  for (const spec of [`${name}/package.json`, `${name}/package`]) {
    try {
      return resolver.resolve(spec);
    } catch {
      // try the next specifier
    }
  }

  return null;
}

function copyPackage(name, fromPkgJson) {
  const resolver = createRequire(fromPkgJson);
  const pkgJson = resolvePkgJson(resolver, name);

  if (!pkgJson) return;

  if (copied.has(pkgJson)) return;

  copied.add(pkgJson);

  const src = path.dirname(pkgJson);
  const dest = path.join(destRoot, name);

  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.cpSync(src, dest, { recursive: true, dereference: true });

  const pkg = JSON.parse(fs.readFileSync(pkgJson, "utf8"));
  const deps = {
    ...pkg.dependencies,
    ...pkg.optionalDependencies,
  };

  for (const dep of Object.keys(deps)) {
    copyPackage(dep, pkgJson);
  }
}

fs.rmSync(destRoot, { recursive: true, force: true });
fs.mkdirSync(destRoot, { recursive: true });

const rootPkg = rootRequire.resolve("./package.json");

for (const name of roots) {
  copyPackage(name, rootPkg);
}

const sqlite = path.join(destRoot, "better-sqlite3");

fs.rmSync(path.join(sqlite, "deps"), { recursive: true, force: true });
fs.rmSync(path.join(sqlite, "src"), { recursive: true, force: true });
fs.rmSync(path.join(sqlite, "build", "Release", "obj"), {
  recursive: true,
  force: true,
});

fs.rmSync(path.join(sqlite, "build", "Release", "obj.target"), {
  recursive: true,
  force: true,
});

fs.rmSync(path.join(sqlite, "build", "deps"), { recursive: true, force: true });
fs.rmSync(path.join(sqlite, "build", "Release", "sqlite3.a"), { force: true });
fs.rmSync(path.join(sqlite, "build", "Release", "test_extension.node"), {
  force: true,
});

fs.rmSync(path.join(sqlite, "binding.gyp"), { force: true });

const sqliteNode = path.join(sqlite, "build", "Release", "better_sqlite3.node");

if (!fs.existsSync(sqliteNode)) {
  console.error(`missing ${sqliteNode}`);
  process.exit(1);
}

const imgDir = path.join(destRoot, "@img");
const imgPackages = fs.existsSync(imgDir) ? fs.readdirSync(imgDir) : [];

if (!imgPackages.some((name) => name.startsWith("sharp-"))) {
  console.error("sharp platform package was not staged");
  process.exit(1);
}

console.log(
  `Staged ${copied.size} packages (${imgPackages.join(", ")}) into ${destRoot}`,
);
