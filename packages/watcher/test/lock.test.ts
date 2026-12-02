import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, utimes, writeFile, access } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { acquireLock, LockedError, STALE_MS } from "../src/lock.ts";

const exists = (p: string) => access(p).then(() => true, () => false);
async function tmp() {
  const dir = await mkdtemp(path.join(tmpdir(), "hf-lock-"));
  return { dir, file: path.join(dir, "alerts.json.lock"), done: () => rm(dir, { recursive: true, force: true }) };
}

test("a second lock in the same directory fails while the first is held, and works after release", async () => {
  const t = await tmp();
  try {
    const a = await acquireLock(t.file);
    await assert.rejects(acquireLock(t.file), (e) => e instanceof LockedError && /another watcher is using/.test(e.message));
    await a.release();
    assert.equal(await exists(t.file), false);
    const b = await acquireLock(t.file);
    await b.release();
    await b.release(); // twice is fine
  } finally {
    await t.done();
  }
});

test("a lock whose process is gone is taken over", async () => {
  const t = await tmp();
  try {
    await writeFile(t.file, JSON.stringify({ pid: 999999, startedAt: "2026-12-01T00:00:00Z" }));
    const l = await acquireLock(t.file, { isAlive: () => false });
    await l.release();
  } finally {
    await t.done();
  }
});

test("a lock with no heartbeat for 10 minutes is taken over even if the pid exists", async () => {
  const t = await tmp();
  try {
    await writeFile(t.file, JSON.stringify({ pid: process.pid }));
    const old = new Date(Date.now() - STALE_MS - 60_000);
    await utimes(t.file, old, old);
    const l = await acquireLock(t.file, { isAlive: () => true });
    await l.release();
  } finally {
    await t.done();
  }
});

test("beat keeps a lock young, so a live watcher is not taken over", async () => {
  const t = await tmp();
  try {
    const a = await acquireLock(t.file, { isAlive: () => true });
    await a.beat();
    await assert.rejects(acquireLock(t.file, { isAlive: () => true }), LockedError);
    await a.release();
  } finally {
    await t.done();
  }
});

test("a lock taken over by another watcher is never refreshed or deleted by the old holder", async () => {
  const t = await tmp();
  try {
    const old = await acquireLock(t.file);
    // the old holder stalls; another watcher finds the lock stale and takes it over
    const theirs = JSON.stringify({ pid: 4242, startedAt: "2026-12-02T00:00:00Z", token: "theirs" });
    await writeFile(t.file, theirs);
    const past = new Date(Date.now() - 60_000);
    await utimes(t.file, past, past);
    await old.beat();
    await old.release();
    old.releaseSync();
    assert.equal(await exists(t.file), true, "the new holder's lock is still there");
    const { readFile, stat } = await import("node:fs/promises");
    assert.equal(await readFile(t.file, "utf8"), theirs);
    assert.ok((await stat(t.file)).mtimeMs < Date.now() - 30_000, "the old holder did not refresh it");
  } finally {
    await t.done();
  }
});
