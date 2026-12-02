// One watcher per state directory. Two watchers sharing one alerts.json overwrite each other's incident state and
// can send an alert twice (found live on Dec 1: a second watcher crashed with EPIPE while the first was still writing).
// The lock is a file `<state>.lock` created with the "wx" flag. It holds the pid and start time, and its mtime is the
// heartbeat: a lock whose process is gone, or whose heartbeat is older than 10 minutes, is stale and is taken over.
import { randomUUID } from "node:crypto";
import { readFileSync, unlinkSync } from "node:fs";
import { open, readFile, unlink, utimes, stat } from "node:fs/promises";

export const STALE_MS = 10 * 60_000;

export class LockedError extends Error {
  readonly path: string;
  readonly pid: number;
  constructor(path: string, pid: number) {
    super(`another watcher is using ${path.replace(/\.lock$/, "")} (pid ${pid}, lock ${path})`);
    this.path = path;
    this.pid = pid;
  }
}

export interface Lock {
  /** refresh the heartbeat; call once per check */
  beat(): Promise<void>;
  /** remove the lock; safe to call twice */
  release(): Promise<void>;
  /** the same, synchronously, for a process "exit" handler */
  releaseSync(): void;
}

export interface LockOptions {
  now?: () => number;
  /** true when the process is running; defaults to process.kill(pid, 0) */
  isAlive?: (pid: number) => boolean;
}

function processAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return (err as NodeJS.ErrnoException).code === "EPERM";
  }
}

export async function acquireLock(path: string, opts: LockOptions = {}): Promise<Lock> {
  const now = opts.now ?? Date.now;
  const alive = opts.isAlive ?? processAlive;
  // the token makes the body unique, so release() and beat() can tell our lock from one that replaced it
  const body = JSON.stringify({ pid: process.pid, startedAt: new Date(now()).toISOString(), token: randomUUID() });
  for (let attempt = 0; ; attempt++) {
    try {
      const fh = await open(path, "wx");
      try {
        await fh.writeFile(body);
      } finally {
        await fh.close();
      }
      break;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "EEXIST") throw err;
      const held = await readHolder(path);
      const young = held ? now() - held.mtimeMs < STALE_MS : false;
      if (held && young && alive(held.pid)) throw new LockedError(path, held.pid);
      // stale: its process is gone or its heartbeat stopped. One takeover attempt; if another process wins the
      // race to recreate the file, the next loop sees a young lock of a live process and fails.
      if (attempt >= 2) throw new LockedError(path, held?.pid ?? 0);
      await unlink(path).catch(() => undefined);
    }
  }
  let released = false;
  // A lock taken over after it went stale belongs to the new holder: never refresh or delete it.
  const ours = async () => (await readFile(path, "utf8").catch(() => "")) === body;
  return {
    async beat() {
      if (released || !(await ours())) return;
      const t = new Date(now());
      await utimes(path, t, t).catch(() => undefined);
    },
    async release() {
      if (released) return;
      released = true;
      if (await ours()) await unlink(path).catch(() => undefined);
    },
    releaseSync() {
      if (released) return;
      released = true;
      try {
        if (readFileSync(path, "utf8") === body) unlinkSync(path);
      } catch {
        // already gone
      }
    },
  };
}

async function readHolder(path: string): Promise<{ pid: number; mtimeMs: number } | undefined> {
  try {
    const [text, st] = await Promise.all([readFile(path, "utf8"), stat(path)]);
    const pid = Number((JSON.parse(text) as { pid?: unknown }).pid);
    return Number.isInteger(pid) ? { pid, mtimeMs: st.mtimeMs } : undefined;
  } catch {
    return undefined;
  }
}
