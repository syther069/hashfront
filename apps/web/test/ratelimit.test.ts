import { test } from "node:test";
import assert from "node:assert/strict";
import { clientIp, createLimiter, limitFromEnv } from "../api/_ratelimit.ts";

const clock = (start = 1_000_000) => {
  let t = start;
  return { now: () => t, advance: (ms: number) => void (t += ms) };
};

test("30 calls pass; the 31st gets retryAfter from 1 to 60 s; another key is unaffected", () => {
  const c = clock();
  const l = createLimiter({ limit: 30, windowMs: 60_000, now: c.now });
  for (let i = 0; i < 30; i++) assert.deepEqual(l.check("1.1.1.1"), { ok: true }, `call ${i + 1}`);
  c.advance(15_500);
  const over = l.check("1.1.1.1");
  assert.equal(over.ok, false);
  if (!over.ok) {
    assert.ok(over.retryAfter >= 1 && over.retryAfter <= 60);
    assert.equal(over.retryAfter, 45, "whole seconds until the window ends, rounded up");
  }
  assert.deepEqual(l.check("2.2.2.2"), { ok: true });
});

test("after the window has passed the key is allowed again", () => {
  const c = clock();
  const l = createLimiter({ limit: 1, windowMs: 60_000, now: c.now });
  assert.equal(l.check("a").ok, true);
  assert.equal(l.check("a").ok, false);
  c.advance(59_999);
  const last = l.check("a");
  assert.equal(last.ok, false);
  if (!last.ok) assert.equal(last.retryAfter, 1, "never less than 1");
  c.advance(1);
  assert.equal(l.check("a").ok, true);
});

test("memory is bounded: at maxKeys a new key evicts expired keys first, else the oldest", () => {
  const c = clock();
  const l = createLimiter({ limit: 1, windowMs: 60_000, maxKeys: 3, now: c.now });
  for (const k of ["a", "b", "c"]) assert.equal(l.check(k).ok, true);
  assert.equal(l.check("a").ok, false, "a is over its limit");
  assert.equal(l.check("d").ok, true);
  assert.equal(l.size(), 3, "never more than maxKeys");
  // "a" was the oldest and was evicted, so it starts a fresh window
  assert.equal(l.check("a").ok, true);
  assert.equal(l.size(), 3);
  for (let i = 0; i < 100; i++) l.check(`flood-${i}`);
  assert.equal(l.size(), 3);
  // expired entries go before live ones
  c.advance(60_000);
  assert.equal(l.check("x").ok, true);
  assert.equal(l.size(), 1, "all three expired keys were dropped");
});

test("clientIp: x-real-ip wins, then the first x-forwarded-for entry, else 'unknown'; capped at 64 characters", () => {
  const req = (h: Record<string, string>) => new Request("https://s/api/approvals", { headers: h });
  assert.equal(clientIp(req({ "x-real-ip": "9.9.9.9", "x-forwarded-for": "1.1.1.1" })), "9.9.9.9");
  assert.equal(clientIp(req({ "x-forwarded-for": "1.1.1.1, 2.2.2.2" })), "1.1.1.1");
  assert.equal(clientIp(req({})), "unknown");
  assert.equal(clientIp(req({ "x-real-ip": "x".repeat(200) })).length, 64);
});

test("limitFromEnv: 0 turns it off, garbage means 30, a number is used as is", () => {
  assert.equal(limitFromEnv({ RATE_LIMIT_PER_MIN: "0" }), undefined);
  const count = (env: Record<string, string | undefined>) => {
    const l = limitFromEnv(env)!;
    let n = 0;
    while (l.check("k").ok) n++;
    return n;
  };
  assert.equal(count({}), 30);
  assert.equal(count({ RATE_LIMIT_PER_MIN: "abc" }), 30);
  assert.equal(count({ RATE_LIMIT_PER_MIN: "-5" }), 30);
  assert.equal(count({ RATE_LIMIT_PER_MIN: "10001" }), 30);
  assert.equal(count({ RATE_LIMIT_PER_MIN: "5" }), 5);
});
