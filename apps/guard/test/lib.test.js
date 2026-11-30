"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { decide, safeSuspects, sha256Hex } = require("../lib.js");

const SITE = "https://hashswap-demo.vercel.app";
const ROOT = "0x" + "ab".repeat(32);
const ok = { site: SITE, status: "ok", rootHash: ROOT, suspects: [] };

test("an open alert blocks; an ok feed with the same hash does not", () => {
  assert.deepEqual(decide({ ...ok, status: "alert" }, SITE, ROOT), { block: true, reason: "alert" });
  assert.deepEqual(decide(ok, SITE, ROOT), { block: false, reason: "ok" });
});

test("the independent hash check blocks when this browser got a different page than the approved one", () => {
  assert.deepEqual(decide(ok, SITE, "0x" + "cd".repeat(32)), { block: true, reason: "hash" });
});

test("hash differences do not count while the feed is unknown (host behind, CDN), or when the page could not be hashed", () => {
  assert.equal(decide({ ...ok, status: "unknown" }, SITE, "0x" + "cd".repeat(32)).block, false);
  assert.equal(decide(ok, SITE, null).block, false);
});

test("warn (an open alert on a site that matches) never blocks; a different page under warn still does", () => {
  assert.deepEqual(decide({ ...ok, status: "warn" }, SITE, ROOT), { block: false, reason: "warn" });
  assert.deepEqual(decide({ ...ok, status: "warn" }, SITE, null), { block: false, reason: "warn" });
  assert.deepEqual(decide({ ...ok, status: "warn" }, SITE, "0x" + "cd".repeat(32)), { block: true, reason: "hash" });
});

test("an open alert on a site the server could not verify (unknown) still shows the banner, and the hash check stays off", () => {
  assert.deepEqual(decide({ ...ok, status: "unknown", alertOpen: true }, SITE, null), { block: false, reason: "warn" });
  assert.deepEqual(decide({ ...ok, status: "unknown", alertOpen: true }, SITE, "0x" + "cd".repeat(32)), { block: false, reason: "warn" });
  assert.deepEqual(decide({ ...ok, status: "unknown", alertOpen: false }, SITE, null), { block: false, reason: "unknown" });
});

test("a missing feed, a feed for another site, or garbage never blocks", () => {
  assert.equal(decide(null, SITE, ROOT).block, false);
  assert.equal(decide(ok, "https://other.example", ROOT).reason, "other-site");
  assert.equal(decide({ status: "alert" }, SITE, ROOT).block, false);
  assert.equal(decide("alert", SITE, ROOT).block, false);
});

test("sha256Hex matches the 0x-prefixed notation of the manifest", async () => {
  assert.equal(await sha256Hex(new TextEncoder().encode("abc")), "0xba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});

test("suspects from the feed are shown only when they look like addresses, at most 5", () => {
  const a = "0xBAd0000000000000000000000000000000000Bad";
  assert.deepEqual(safeSuspects({ suspects: [a, "<img src=x>", "0x123", 7, a, a, a, a, a] }), [a, a, a, a, a]);
  assert.deepEqual(safeSuspects(null), []);
});

const { checkDom } = require("../lib.js");
const ASSETS = { "index.html": ROOT, "assets/index-A.js": ROOT, "assets/index-B.css": ROOT };
const page = (scripts, styles = []) => ({ scripts, styles });

test("checkDom: the approved build's own script and stylesheet pass, relative or absolute", () => {
  assert.deepEqual(checkDom(page([{ src: `${SITE}/assets/index-A.js`, type: "module" }], [`${SITE}/assets/index-B.css`]), SITE, ASSETS), { ok: true, unknown: [] });
  assert.equal(checkDom(page([{ src: "./assets/index-A.js?v=1#x", type: "module" }]), SITE, ASSETS).ok, true);
});

test("checkDom: a script that is not in the release blocks, whatever the page's own HTML hash said", () => {
  const r = checkDom(page([{ src: `${SITE}/assets/index-EVIL.js`, type: "module" }]), SITE, ASSETS);
  assert.deepEqual(r, { ok: false, unknown: [`${SITE}/assets/index-EVIL.js`] });
  assert.deepEqual(decide(ok, SITE, ROOT, r), { block: true, reason: "dom" });
});

test("checkDom: a script or stylesheet from another origin, a data: script and inline code are not approved", () => {
  assert.equal(checkDom(page([{ src: "https://cdn.evil.example/d.js" }]), SITE, ASSETS).ok, false);
  assert.equal(checkDom(page([], ["https://cdn.evil.example/x.css"]), SITE, ASSETS).ok, false);
  assert.equal(checkDom(page([{ src: "data:text/javascript,alert(1)" }]), SITE, ASSETS).ok, false);
  assert.deepEqual(checkDom(page([{ src: null, code: "fetch('/x')" }]), SITE, ASSETS).unknown, ["inline script"]);
});

test("checkDom: files of other browser extensions, empty inline tags and data blocks are ignored", () => {
  const r = checkDom(
    page([
      { src: "chrome-extension://abc/inpage.js" },
      { src: null, code: "  " },
      { src: null, type: "application/json", code: '{"a":1}' },
      { src: null, type: "importmap", code: "{}" },
    ]),
    SITE,
    ASSETS,
  );
  assert.deepEqual(r, { ok: true, unknown: [] });
});

test("checkDom: a feed without a file list checks nothing, and the DOM check only counts on a matching feed", () => {
  assert.equal(checkDom(page([{ src: "https://cdn.evil.example/d.js" }]), SITE, {}), null);
  assert.equal(checkDom(page([]), SITE, undefined), null);
  const bad = { ok: false, unknown: ["x"] };
  assert.equal(decide({ ...ok, status: "unknown" }, SITE, null, bad).block, false);
  assert.deepEqual(decide({ ...ok, status: "warn" }, SITE, null, bad), { block: true, reason: "dom" });
});
