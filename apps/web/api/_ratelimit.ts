// A small per-IP rate limit for the Vercel Functions that spend the OKX API quota. Pure: no I/O, no dependencies.
// It lives in the memory of one function instance, so it stops one script looping from one address, not a
// distributed one; a Vercel Firewall rule is the global limit (docs/internal/PLAN-f11.md section 5).

export interface Limiter {
  check(key: string): { ok: true } | { ok: false; retryAfter: number };
  /** keys currently held (for tests and to show the memory bound) */
  size(): number;
}

export interface LimiterOptions {
  /** requests allowed per key per window */
  limit: number;
  windowMs: number;
  /** most keys held at once (default 5000); memory stays bounded however many addresses call */
  maxKeys?: number;
  now?: () => number;
}

/** Fixed window per key. Over the limit it answers how many whole seconds until the window ends (at least 1). */
export function createLimiter(opts: LimiterOptions): Limiter {
  const maxKeys = opts.maxKeys ?? 5000;
  const now = opts.now ?? Date.now;
  const windows = new Map<string, { start: number; count: number }>();

  const evict = (t: number) => {
    for (const [k, w] of windows) if (t - w.start >= opts.windowMs) windows.delete(k);
    // still full: drop the oldest key (Map keeps insertion order), so a flood of new keys cannot grow memory
    while (windows.size >= maxKeys) {
      const oldest = windows.keys().next();
      if (oldest.done) break;
      windows.delete(oldest.value);
    }
  };

  return {
    check(key) {
      const t = now();
      let w = windows.get(key);
      if (w && t - w.start >= opts.windowMs) {
        windows.delete(key);
        w = undefined;
      }
      if (!w) {
        if (windows.size >= maxKeys) evict(t);
        w = { start: t, count: 0 };
        windows.set(key, w);
      }
      w.count++;
      if (w.count <= opts.limit) return { ok: true };
      return { ok: false, retryAfter: Math.max(1, Math.ceil((w.start + opts.windowMs - t) / 1000)) };
    },
    size: () => windows.size,
  };
}

/**
 * The caller's IP as Vercel reports it: x-real-ip, else the first x-forwarded-for entry, else "unknown".
 * On Vercel both headers are set by the platform, not taken from the client. Capped at 64 characters.
 */
export function clientIp(req: Request): string {
  const real = req.headers.get("x-real-ip")?.trim();
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return (real || forwarded || "unknown").slice(0, 64);
}

/**
 * The key a caller is limited under. An IPv4 address is its own key. An IPv6 address is keyed by its /64 (the first
 * four groups), because one host usually holds a whole /64 and could otherwise rotate through addresses to dodge the
 * limit. An IPv4-mapped address (::ffff:1.2.3.4) counts as that IPv4 address.
 */
export function rateKey(ip: string): string {
  const v = ip.trim().toLowerCase();
  if (!v.includes(":")) return v;
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(v);
  if (mapped) return mapped[1]!;
  const [head = "", tail = ""] = v.split("::") as [string?, string?];
  const left = head ? head.split(":") : [];
  const right = v.includes("::") && tail ? tail.split(":") : [];
  const groups = v.includes("::") ? [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right] : left;
  if (groups.length !== 8 || !groups.every((g) => /^[0-9a-f]{1,4}$/.test(g))) return v; // not an address we can read: key it as given
  return `${groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":")}::/64`;
}

const DEFAULT_PER_MIN = 30;

/** RATE_LIMIT_PER_MIN (default 30) over a 60 s window; "0" turns it off; anything but a whole number 0..10000 means 30. */
export function limitFromEnv(env: Record<string, string | undefined>): Limiter | undefined {
  const raw = env.RATE_LIMIT_PER_MIN?.trim();
  const n = raw !== undefined && /^\d+$/.test(raw) && Number(raw) <= 10_000 ? Number(raw) : DEFAULT_PER_MIN;
  return n === 0 ? undefined : createLimiter({ limit: n, windowMs: 60_000 });
}
