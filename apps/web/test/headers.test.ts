// vercel.json sets the security headers: the pages that hold buttons (the status page with its approve and revoke
// flows, and the landing page) cannot be framed, the embeddable badge can, and every response is nosniff.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

interface Rule {
  source: string;
  headers: { key: string; value: string }[];
}
const config = JSON.parse(readFileSync(path.join(import.meta.dirname, "../../../vercel.json"), "utf8")) as { headers: Rule[] };

/** The headers Vercel would send for a path: every rule whose source matches (only the `(.*)` wildcard is used here). */
function headersFor(p: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const rule of config.headers) {
    const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`^${rule.source.split("(.*)").map(escape).join(".*")}$`);
    if (re.test(p)) for (const h of rule.headers) out.set(h.key.toLowerCase(), h.value);
  }
  return out;
}

test("the status and landing pages cannot be framed (clickjacking on the approve and revoke buttons)", () => {
  for (const p of ["/status", "/status/", "/status/index.html", "/landing/", "/landing/index.html"]) {
    const h = headersFor(p);
    assert.equal(h.get("x-frame-options"), "DENY", p);
    assert.match(h.get("content-security-policy") ?? "", /frame-ancestors 'none'/, p);
  }
});

test("the embeddable badge is not blocked from framing", () => {
  const h = headersFor("/status/badge.html");
  assert.equal(h.get("x-frame-options"), undefined);
  assert.equal(h.get("content-security-policy"), undefined);
});

test("every path gets nosniff and a strict referrer policy", () => {
  for (const p of ["/", "/status/badge.html", "/api/status", "/landing/assets/x.js"]) {
    const h = headersFor(p);
    assert.equal(h.get("x-content-type-options"), "nosniff", p);
    assert.equal(h.get("referrer-policy"), "strict-origin-when-cross-origin", p);
  }
});
