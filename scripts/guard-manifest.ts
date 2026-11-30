// Writes the protected sites of apps/guard/config.js into apps/guard/manifest.json (content script `matches` and
// `host_permissions`), so the two lists never drift. `--check` only compares and exits 1 when they differ.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import vm from "node:vm";

const dir = path.resolve(import.meta.dirname, "../apps/guard");
const require = createRequire(import.meta.url);
const { manifestPatterns } = require(path.join(dir, "lib.js")) as { manifestPatterns: (c: unknown) => { matches: string[]; hostPermissions: string[] } };

const sandbox: { self: { HF_CONFIG?: unknown } } = { self: {} };
vm.runInNewContext(readFileSync(path.join(dir, "config.js"), "utf8"), sandbox);
const { matches, hostPermissions } = manifestPatterns(sandbox.self.HF_CONFIG);
if (!matches.length) throw new Error("apps/guard/config.js lists no valid site (origin + https statusUrl)");

const file = path.join(dir, "manifest.json");
const before = readFileSync(file, "utf8");
const manifest = JSON.parse(before) as { host_permissions: string[]; content_scripts: { matches: string[] }[] };
manifest.host_permissions = hostPermissions;
for (const cs of manifest.content_scripts) cs.matches = matches;
const after = `${JSON.stringify(manifest, null, 2)}\n`;

if (process.argv.includes("--check")) {
  if (after !== before) {
    console.error("apps/guard/manifest.json does not list the sites of config.js: run `npm run guard:manifest`");
    process.exit(1);
  }
  console.log(`manifest.json matches config.js (${matches.length} site${matches.length === 1 ? "" : "s"})`);
} else {
  writeFileSync(file, after);
  console.log(`manifest.json: ${matches.join(", ")}`);
}
