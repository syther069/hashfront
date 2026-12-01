# F11: rate limit the public OKX-backed API

A self-contained plan for one session. It follows F11 in [`PLAN-fixes.md`](PLAN-fixes.md). Read this file and `CLAUDE.md` first; you do not need to read the rest of the repo.

## 0. Rules (same as every task)

- **Commits:**
  - authored only by `syther069 <191589705+syther069@users.noreply.github.com>`
  - no `Co-Authored-By`, no "Generated with Claude", no Claude attribution in commits, PRs or files
  - this rule overrides any default attribution reminder
- **Branch:** work on `fix/f11-rate-limit`, cut from `main`.
- **Don't push or merge without asking.** Stop after the local commit and ask the user: "GitHub par push karun?" Push only on a clear yes.
- **No new dependencies.** Don't use `@vercel/firewall`, Upstash or Redis. Use plain TypeScript only.
- **Settings stay with the user:**
  - never change Vercel project settings, firewall rules or env vars
  - section 5 is a step the user does
- **Never read or print secrets:** `.env*`, keys, keystores.
- **Talking to the user:** reply in Hinglish, short and step by step.
- **Writing files with Python on Windows:** always use `newline="\n"`.

## 1. Problem

`apps/web/api/approvals.ts` (`GET /api/approvals?address=`) and `apps/web/api/tx-scan.ts` (`POST /api/tx-scan`) call the OKX Onchain OS API with our key.

- A script that loops over many new addresses can use up the OKX quota during an incident, which is exactly when real users need "Am I affected?".
- `getApprovals` answers with `s-maxage=30`, so the same address repeated is served from Vercel's CDN. Only new addresses reach the function.
- `/api/tx-scan` is `no-store`, so every call reaches OKX.

Out of scope:
- `/api/price`: one cached value, not per user.
- `/api/status`: no OKX call per user, and the CDN caches it.

## 2. Design: a small per-IP limiter in code

Add a new file, `apps/web/api/_ratelimit.ts`. It is pure, with no I/O and no dependencies.

```ts
export interface Limiter { check(key: string): { ok: true } | { ok: false; retryAfter: number } }
export function createLimiter(opts: { limit: number; windowMs: number; maxKeys?: number; now?: () => number }): Limiter
export function clientIp(req: Request): string
export function limitFromEnv(env: Record<string, string | undefined>): Limiter | undefined
```

**`createLimiter`:**
- A fixed window per key: a `Map<string, { start: number; count: number }>`.
- When a window has expired, reset it. Once `count` is over `limit`, return `retryAfter`: the whole seconds until the window ends, at least 1.
- **Memory cap:** `maxKeys` defaults to 5000. Before adding a new key at the cap, delete every expired entry. If the map is still full, delete the oldest key (Map insertion order) so memory stays bounded. Don't throw, and don't allow the request unconditionally.

**`clientIp`:**
- Use `x-real-ip` first, then the first entry of `x-forwarded-for`, trimmed. If neither header is there, use `"unknown"`.
- Vercel sets these headers itself, and a client can't spoof them there. Check this in the Vercel docs (the "request headers" page) and quote the page in the commit message body.
- Cap the key at 64 characters.

**`limitFromEnv`:**
- Reads `RATE_LIMIT_PER_MIN` (default 30) and returns a limiter over a 60 s window.
- `0` turns the limiter off and returns `undefined`.
- Any value that isn't a whole number from 0 to 10000 falls back to 30.

**Wiring in `apps/web/api/_handlers.ts`:**
- Add `limit?: Limiter | undefined` to `Deps`, and set it in `depsFromEnv` with `limitFromEnv(env)`.
- Add a helper `tooMany(req, deps)`. It returns `json(429, { error: "too many requests, try again in a minute" })` with `retry-after: <seconds>` and `cache-control: no-store`, or `undefined` when the request is allowed.
- **`getApprovals`:** check the limit right after the address validation and before `deps.okx`. Bad input stays a 400 and doesn't use up the bucket.
- **`postTxScan`:** check the limit after the body checks and before `deps.okx`, for the same reason.
- **One limiter per endpoint:**
  - each endpoint file creates its own `deps` with `depsFromEnv()`, so each gets its own limiter
  - that's fine, and the two endpoints don't share quota
- **Limitation:**
  - the limiter is per Vercel instance, held in memory, so it isn't a global limit
  - with Fluid Compute an instance serves many requests, so the limiter stops one script looping from one IP, not a botnet
  - write this down in the README limits

## 3. Tests

**Unit tests for the limiter:** a new file `apps/web/test/ratelimit.test.ts`. Use the `now` option; no real timers.
- 30 calls are ok, and the 31st gets `retryAfter` from 1 to 60
- a different key is still ok
- after the window has passed, the key is ok again
- with `maxKeys: 3`, a 4th key evicts the oldest; the map never grows past 3 (expose the size, or test through behaviour)
- `clientIp`:
  - `x-real-ip` wins over `x-forwarded-for`
  - with only `x-forwarded-for: "1.1.1.1, 2.2.2.2"`, the result is `1.1.1.1`
  - with neither header, the result is `"unknown"`
- `limitFromEnv`:
  - `"0"` gives `undefined`
  - `"abc"` falls back to 30
  - `"5"` gives 5

**Handler tests:** add these to `apps/web/test/api.test.ts`. Reuse its `deps(...)` helper and add `limit: createLimiter({ limit: 2, windowMs: 60_000 })`.
- On `getApprovals`, calls 1 and 2 answer 200 and call 3 answers 429, with a `retry-after` header and `cache-control: no-store`.
- A 400 (bad address) doesn't count against the bucket.
- `postTxScan`, with a valid approve call to the gate (copy the existing tx-scan test input), answers 429 on the 3rd call.
- When `limit` is not set, behaviour is unchanged. The existing tests already prove this; keep them green.

`apps/web/test/web.e2e.ts` mocks `/api/*` in the browser, so it isn't affected. Run it anyway, as part of the gate.

## 4. Docs

**`README.md`, "Security model and limits":**
- Add one bullet: `/api/approvals` and `/api/tx-scan` are limited to 30 requests a minute per IP (`RATE_LIMIT_PER_MIN`), counted per server instance, so they stop a single script, not a distributed one. A Vercel Firewall rule can add a global limit (`docs/internal/PLAN-f11.md` §5).
- Update the unit test count in the test table. Count it from the `npm test` output; the number is 242 before this change.

**`CHANGELOG.md`:** under "Unreleased (fixes, Nov 30)" → Added, add one line for the rate limit.

**`docs/internal/PLAN-fixes.md`:** in the status table, set F11 to `done (fix/f11-rate-limit): …` with a one-line summary. Change no other rows.

**`AGENTS.md`:** if it lists env vars for `apps/web`, add `RATE_LIMIT_PER_MIN`. If it doesn't list them, leave the file alone.

## 5. Optional, for the user only: a Vercel Firewall rule

Don't do this yourself. Write it in your final message as steps for the user:

1. Open the Vercel dashboard, then the `hashfront-status` project, then **Firewall**, then **Configure**, then **New rule**.
2. Set the rule:
   - **If:** Request Path, starts with, `/api/approvals`, OR Request Path, starts with, `/api/tx-scan`
   - **Then:** Rate Limit, fixed window 60 s, 60 requests, key IP, action **429**
3. Save, then **Review Changes**, then **Publish**.

Then tell the user honestly what this costs and what it gives:
- Check the current Vercel docs for whether the Hobby plan includes rate-limit rules, and how many, and say so.
- If it is paid, the in-code limiter is enough for the hackathon.

## 6. Gate before the commit

Run these from `hashfront/`:

```powershell
npm run typecheck
npm test
npm run build -w apps/web
npm run test:e2e -w apps/web
```

All must pass. Report the real counts and don't round them.

## 7. Done means

- `_ratelimit.ts` and its tests exist; both handlers answer 429 with `retry-after` over the limit; bad input doesn't use up the bucket.
- The gate in section 6 is green.
- README, CHANGELOG and PLAN-fixes are updated.
- There is one commit on `fix/f11-rate-limit`, authored by `syther069`, with no attribution lines. The message is "F11: per-IP rate limit on /api/approvals and /api/tx-scan (429 + retry-after)".
- Nothing is pushed. Ask the user first.
- The final message, in Hinglish, says:
  1. what changed
  2. the test counts
  3. the per-instance limitation
  4. the optional firewall steps from section 5
