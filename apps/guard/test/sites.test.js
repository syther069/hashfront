"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { siteFor, manifestPatterns } = require("../lib.js");

const A = { name: "A", origin: "https://a.example", statusUrl: "https://feed.example/api/status" };
const B = { name: "B", origin: "https://b.example", statusUrl: "https://b-status.example/api/status" };

test("siteFor picks the protected site by exact origin, or none", () => {
  const config = { sites: [A, B] };
  assert.equal(siteFor(config, "https://b.example"), B);
  assert.equal(siteFor(config, "https://a.example"), A);
  assert.equal(siteFor(config, "https://evil.a.example"), null);
  assert.equal(siteFor(config, "http://a.example"), null);
  assert.equal(siteFor(config, ""), null);
  assert.equal(siteFor(null, "https://a.example"), null);
});

test("siteFor ignores malformed entries: an origin with a path, a missing or non-http feed", () => {
  const config = {
    sites: [
      { origin: "https://c.example/app", statusUrl: "https://f.example/s" },
      { origin: "https://d.example" },
      { origin: "https://e.example", statusUrl: "javascript:alert(1)" },
    ],
  };
  assert.equal(siteFor(config, "https://c.example"), null);
  assert.equal(siteFor(config, "https://d.example"), null);
  assert.equal(siteFor(config, "https://e.example"), null);
});

test("siteFor refuses a feed on the same registrable domain as the site, but allows a local address", () => {
  const same = { origin: "https://demo.example.org", statusUrl: "https://example.org/api/status" };
  const other = { origin: "https://demo.example.org", statusUrl: "https://feed.vercel.app/api/status" };
  const local = { origin: "http://127.0.0.1:5000", statusUrl: "http://127.0.0.1:5000/api/status" };
  assert.equal(siteFor({ sites: [same] }, "https://demo.example.org"), null);
  assert.equal(siteFor({ sites: [other] }, "https://demo.example.org"), other);
  assert.equal(siteFor({ sites: [local] }, "http://127.0.0.1:5000"), local);
});

test("manifestPatterns lists each site's pages and each feed host once", () => {
  assert.deepEqual(manifestPatterns({ sites: [A, B, { ...A }] }), {
    matches: ["https://a.example/*", "https://b.example/*"],
    hostPermissions: ["https://a.example/*", "https://b.example/*", "https://feed.example/*", "https://b-status.example/*"],
  });
});

test("manifest.json lists exactly the sites of config.js (run `npm run guard:manifest` after editing config.js)", () => {
  const dir = path.resolve(__dirname, "..");
  const sandbox = { self: {} };
  vm.runInNewContext(readFileSync(path.join(dir, "config.js"), "utf8"), sandbox);
  const want = manifestPatterns(sandbox.self.HF_CONFIG);
  const manifest = JSON.parse(readFileSync(path.join(dir, "manifest.json"), "utf8"));
  assert.ok(want.matches.length > 0, "config.js lists at least one valid site");
  assert.deepEqual(manifest.host_permissions, want.hostPermissions);
  for (const cs of manifest.content_scripts) assert.deepEqual(cs.matches, want.matches);
});
