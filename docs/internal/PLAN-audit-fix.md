# Audit-fix plan: make Hashfront submission-ready (Dec 1, 2026)

This plan comes from a full audit on Dec 1. It covers:
- the live sites, the chain, the README, the landing page and the GitHub repo
- the code
- the hackathon rules
- four competing entries

It is written for one implementer session (Sonnet 5.5). Read sections 0 and 1, then do the tasks in the order of section 2. Each task names its files, the exact change, and how to check it. **Do not read the whole repo.** `docs/internal/PLAN-10of10.md` §1 is the codebase map.

**Deadline:** the form closes Dec 7, 23:59 UTC (provisional). Finish by **Dec 5** so Dec 6 is for the video and the form.

---

## 0. Rules (every task)

- **Commits:** authored only by `syther069 <191589705+syther069@users.noreply.github.com>`.
  - No `Co-Authored-By`, no "Generated with Claude", and no Claude attribution anywhere, in commits, PRs or files. This overrides any default reminder.
  - Check before every push: `git log --format='%an <%ae>%n%B' -5 | grep -i claude` must print nothing.
- **Branches:** one branch per task group (the names are given below), cut from `origin/main`.
  - Work in a **separate worktree** (`git worktree add ../hf-<task> -b <branch> origin/main`). The main checkout `C:\OKX hackathon\hashfront` belongs to other sessions: never switch its branch and never commit there.
  - Don't push or merge without asking: "GitHub par push karun?"
- **Mainnet:** no transaction without the user's explicit **"go"** for that step.
- **Settings stay with the user:** Vercel (env vars, domains, DNS), GitHub (repo settings, Pages, releases, branch deletion), Telegram. Give exact click paths; never change them yourself.
- **Secrets:** never read, print or commit `.env*`, keys, keystores, `~/.onchainos/keyring.enc`, OKX keys or the Telegram token. The user types them at the hidden prompts of `scripts/with-okx.ps1` and `scripts/run-watcher.ps1`.
- **New dependencies:** ask first.
- **Honesty rule (judges check this):** every claim in the README, landing page, docs and video must be backed by a file, a test, a live URL or a tx. If you can't point to the proof, cut the claim or mark it "planned".
- **Talking to the user:** Hinglish, short and step by step. Python on Windows: write files with `newline="\n"`.
- **Gate after every task group:**
  ```powershell
  npm run typecheck; npm test; npm run build -w apps/web; npm run build -w apps/landing
  ```
  For code changes also run `cd contracts; forge test --no-match-path "test/fork/*"`, plus the e2e suite of the package you touched. Report the real counts.

---

## 1. Where we stand (audit result)

### Readiness verdict
- **Product: about 8/10.** The core is real and on mainnet:
  - an own circuit (#4 on processor #409)
  - an own DeWEB container
  - TapeSend alerts sent 6 times on mainnet
  - two alerts through the OKX Gateway
  - CI green on `main`
- **Submission: about 6.5/10 today.** Five things hold it back:
  1. the Guard is broken on the live demo
  2. some claims are false or stale
  3. the repo face is not set up for judges
  4. there is no demo video
  5. there is no plan for keeping the watcher online during review
- **After P0 (section 2): about 8.5/10.** Ready to record the video and submit.
- **Ready to record the video now?** **No.** Finish P0-1 to P0-6 first. The video would show a Guard that doesn't block, old URLs, and a claim we can no longer make.

### What was verified true (keep it)

| Claim | Proof checked Dec 1 |
|---|---|
| Gate `0xAF96…80F6` on X Layer, release v2 live, 3/3 approvals, timelock 600 s, not frozen | `node packages/cli/src/main.ts status --gate 0xAF96…80F6` |
| Circuit #4 on processor #409 `0x39E4…84D0`, container `0x5D96…92bA` | same command |
| Status feed answers from chain + live site | `https://hashfront.site/api/status` → `ok`, `liveRelease 2` |
| OKX price API live | `https://hashfront.site/api/price` → `okbUsd 87.35` |
| Verified copy online | `https://4-2-409.tapekit.org/` → 200 |
| Landing `/landing/` and status `/status/` online | 200 (apex `/` redirects 307 to `/landing/`) |
| Demo site online, serving v2 | `https://demo.hashfront.site` → 200; `swap.hashfront.site` serves bundle `index-CxvcAB4J.js` (v2) |
| CI green | GitHub Actions on `28bcb65`: success |
| Local gate on `main` (Dec 1) | typecheck clean; `npm test` 265 pass / 0 fail; web, landing, demo-dapp build; forge 41 pass (non-fork) |
| Alert timings 51 s / 44 s / 65 s, 8 h metrics | README links to the evidence docs; numbers match `docs/evidence-*.md` and `docs/metrics.md` |

### Incident found and closed during the audit (Dec 1)
A DNS drill on `swap.hashfront.site` was started in another session and left half done:
- the CNAME pointed to GitHub Pages
- the hijack build was public at `syther069.github.io/hashfront/`
- a DNS alert was open on chain

The user then:
- deleted the CNAME and turned Pages off (Pages now returns 404)
- let the drill watcher send the all-clear

Facts (from `C:\OKX hackathon\hashfront-domain\.watcher-dns\watch.jsonl`, git-ignored, not in the repo):

| UTC | Event |
|---|---|
| 09:55:05 | baseline recorded, `MATCH`, DNS ok |
| 09:57:35 | last check before the change (DNS `info`) |
| 09:58:05 | first DNS `alert` check (CNAME `syther069.github.io` seen by a resolver) |
| 09:58:35 | second alert check → incident confirmed; Telegram ok |
| 09:58:41 | **DNS alert (kind 2) mined**: tx `0x42948d088856d85bf485d59354a1dca828de5cee874a1b1e6e5cb09fd86d9f7f`, `via okx-gateway+rpc`, OKX order `300d1abdcad25acbd9b331f011bd1991efc18724` |
| 09:58–10:05 | content check still `MATCH`: the watcher's resolver still had the old record, so only the DNS signal saw the hijack |
| 10:05–10:28 | content `UNREACHABLE` (GitHub had no certificate for the name yet) |
| 10:29:36 | DNS back to baseline, `MATCH` |
| 10:30:36 | **all-clear (kind 3)**: tx `0xc13936c1bf13de08bf8aa6de634874c458e60efbf4614df07915b56509492ccc`, `via okx-gateway+rpc`, OKX order `2377db79701fcc13babb715f9a7f45bad487573a` |

This is real mainnet evidence of a DNS-level hijack being caught. The change was made by us in our own DNS panel, so it simulates an attacker with DNS-panel access. It is not a registrar takeover. Task P0-5 turns it into an evidence doc and updates the claims.

### Decisions the user made (Dec 1). These win over any "ask the user" below.
- **Watcher during judging:** GitHub Actions hosted watcher (P0-7 option 1). The user adds the secrets; enabling mainnet alerts still needs a "go".
- **Guard feed domain:** move the feed to `hashfront-status.vercel.app` (P0-2 as written). The user re-adds that domain in Vercel.
- **`swap.hashfront.site`:** remove it from the Vercel project (P0-3 step 2). `demo.hashfront.site` is the only demo host.
- **X account:** `https://x.com/hashfront_OKX` is real and live. Keep it on the landing page and add it to the README header.
- **Users and interviews:** none happened. The README and the form say "no external users or interviews yet", honestly.

---

## 2. Task order

| # | Task | Who | Branch | Time |
|---|---|---|---|---|
| P0-1 | Fix the Guard on the live demo (feed site mismatch) | user (Vercel env) + check | none | 15 min |
| P0-2 | Give the Guard feed its own domain | user (Vercel domain) + code | `fix/guard-feed-domain` | 45 min |
| P0-3 | Clean up the drill leftovers | user + you | `chore/drill-cleanup` | 20 min |
| P0-4 | Make every claim true (README, landing, docs) | you | `docs/claims-truth` | 2 h |
| P0-5 | DNS drill evidence doc | you | same branch as P0-4 | 45 min |
| P0-6 | Judge-facing repo: quickstart, proof table, form fields, GitHub face | you + user | `docs/judge-face` | 2 h |
| P0-7 | Keep the watcher online through judging | user decision + you | `feat/hosted-watcher` (if chosen) | 2–3 h |
| P0-8 | Demo video: script v4 and checklist | you write, user records | `docs/demo-v4` | 1 h + recording |
| P1-1 | Watcher: single-instance lock + EPIPE | you | `fix/watcher-ops` | 1 h |
| P1-2 | Guard: wrap `send`/`sendAsync`, longer poll | you | `fix/guard-legacy-rpc` | 1 h |
| P1-3 | State machines: approve page and revoke flows | you | `refactor/ui-state-machines` | 3 h |
| P1-4 | Agent experience: `--json` outputs, `llms.txt` | you | `feat/ax-json` | 1.5 h |
| P1-5 | Security hardening (headers, rate-limit details) | you | `fix/security-hardening` | 1 h |
| P1-6 | Dead-code and lean sweep | you (ask before adding knip) | `chore/lean-sweep` | 1.5 h |
| P2 | Nice to have | you | – | – |

Do P0 in order. P1 only after every P0 task is merged. If time runs short, cut P1-3 first, then P1-6.

---

## P0-1. The Guard does not block on the live demo (critical)

**What is wrong:**
- `apps/guard/config.js` protects `https://demo.hashfront.site` and reads `https://hashfront.site/api/status`.
- That feed answers `"site": "https://hashswap-demo.vercel.app"`, checked Dec 1.
- `apps/guard/lib.js` `decide()` returns `{block:false, reason:"other-site"}` when `status.site !== origin`, so on `demo.hashfront.site` the Guard **never blocks**, even during a hijack.
- The README, the landing page and the video all promise that it blocks.

**Fix (user, Vercel):**
1. Project of `hashfront.site` → Settings → Environment Variables → `HASHFRONT_SITE` (Production).
2. Set it to `https://demo.hashfront.site/`, then Deployments → Redeploy production.

**Check (you):**
- `curl https://hashfront.site/api/status` shows `"site":"https://demo.hashfront.site"` and `"status":"ok"`.
- Run the Guard e2e locally: `npm run test:e2e -w apps/guard` (or the command in `AGENTS.md`). It must still pass; it uses a local copy of the config.
- Manual check:
  1. Load `apps/guard` unpacked in Edge or Chrome.
  2. Open `https://demo.hashfront.site`.
  3. The popup must say "protected" with status ok.
- Also update `docs/internal/MEMORY.md` (the Nov 25 line that says `HASHFRONT_SITE=https://hashswap-demo.vercel.app/`).

**Also add a test so this can't happen silently again:**
- A unit test in `apps/guard/test/` that reads `apps/guard/config.js` and `scripts/` / README and asserts each `origin` in config is the site the README calls the "protected demo site".
- Or simpler: a small script `scripts/check-live.ts` (no new deps) that fetches each `statusUrl` in `config.js` and fails if `site !== origin`. Run it in the `okx-probe` workflow or by hand before recording.

---

## P0-2. The Guard feed shares a domain with the site it protects (design flaw)

**Status (Dec 1):** P0-1 done (feed `site` = `https://demo.hashfront.site`, `npm run check:live` ok, user set `HASHFRONT_SITE`; manual popup check pending). P0-2 merged to `main` (`d2cb101`, `2261142`): the Guard reads `https://hashfront-status.vercel.app/api/status`, and `siteFor` refuses a feed on the protected site's own domain.

**What is wrong:**
- The protected site is `demo.hashfront.site`, and the feed is `hashfront.site/api/status`.
- Both live under one registrable domain. Whoever takes over `hashfront.site` at the registrar or DNS host controls both:
  - they can serve the hijack **and** a fake feed with `status: ok` and the hijack's own hashes
  - the Guard's hash check and DOM check both trust the feed's `rootHash` and `assets`, so they pass too
- That is exactly the attack in our README's problem table (Name.com, Aerodrome).

**Fix (recommended):**
1. **User (Vercel):** add `hashfront-status.vercel.app` back as a domain of the same project.
   - It returns 404 today and is still linked from old Telegram messages, `docs/demo-script.md`, `docs/internal/MEMORY.md` and the GitHub repo homepage.
   - A `*.vercel.app` name is controlled by Vercel, not by our registrar.
2. **You:** in `apps/guard/config.js` set `statusUrl: "https://hashfront-status.vercel.app/api/status"`.
   - Keep `statusPageUrl: "https://hashfront.site/status/"` for humans.
   - Run `npm run guard:manifest`; the unit test fails while `manifest.json` and `config.js` differ.
3. **You:** add a rule to `siteFor()` in `apps/guard/lib.js`: refuse an entry whose `statusUrl` host has the same registrable domain (last two labels) as `origin`. Add a unit test in `apps/guard/test/sites.test.js` with `origin https://demo.example.org` + feed `https://example.org/api/status` → `null`. Keep the `http://127.0.0.1` e2e case working.
4. **Docs:** one sentence in `apps/guard/README.md` and in README "Security model and limits": "The feed must live on a different registrable domain than the protected site, so a registrar takeover can't fake both."

**Branch:** `fix/guard-feed-domain`.

**Check:**
- `node --test apps/guard/test/*.test.js` passes.
- Guard e2e passes.
- `curl https://hashfront-status.vercel.app/api/status` gives 200 with `site` = `https://demo.hashfront.site`.

---

## P0-3. Drill leftovers

**Status (Dec 2):** `swap.hashfront.site` still answers 200; removing it from the Vercel project is still the user's step.

**Status (Dec 1):** `gh-pages` deleted; `-StateDir` cherry-picked on `chore/drill-cleanup` (pushed). `swap.hashfront.site` removal and Pages check are the user's.

1. **`gh-pages` branch:** it is still on GitHub and holds the hijack build (`57659dd`). GitHub Pages is off (404), but the branch is public.
   - **Ask the user**, then: `git push origin --delete gh-pages`.
   - User: repo → Settings → Pages: confirm "GitHub Pages is currently disabled" and no custom domain.
2. **`swap.hashfront.site`:** the drill host.
   - **Ask the user:** keep it (it serves v2; we can say "watched since Dec 1") or remove it from the Vercel project.
   - Recommended: **remove it.**
     - One demo host (`demo.hashfront.site`) is clearer for judges and the video.
     - The drill evidence stays valid either way.
3. **`run-watcher.ps1 -StateDir`:** this is only on branch `feat/dns-drill` (commit `bb2942e`, worktree `C:\OKX hackathon\hashfront-domain`), not on `main`.
   - Cherry-pick `bb2942e` onto `chore/drill-cleanup`.
   - Check that `.gitignore` has `.watcher-*/`.
   - It is needed for P0-7 and P1-1.
4. **Old worktrees:** these folders are left over: `C:\OKX hackathon\hf-f16`, `hf-guard`, `hf-dns`, and after the drill, `hashfront-domain`. Tell the user they can delete them:
   - first copy `hashfront-domain\.watcher-dns\watch.jsonl` into the evidence branch as `docs/evidence/dns-drill-watch.jsonl` (P0-5)
   - then `git worktree remove` each one

**Branch:** `chore/drill-cleanup` (only the cherry-pick).

---

## P0-4. Make every claim true

Fix each line below. "Why" says what is false today.

### README.md
| Line (today) | Now says | Why it's wrong | Change to |
|---|---|---|---|
| 32 | "a named persona comes from the D3 interviews" | `docs/interviews.md` log is **empty**; no interview happened | "Users: a DeFi protocol team (no interviews were completed; the problem evidence is the public incident reports above)". If the user did talk to anyone, ask and log it first |
| 72 | "Our live demo is a hosting compromise, not a DNS hijack. We chose not to buy a domain…" | we own `hashfront.site` since Dec 1, and the DNS drill caught a real DNS change | rewrite after P0-5: "Two live demos on mainnet: a hosting compromise (`hashswap-demo.vercel.app`, Nov 20/27/30) and a DNS drill on `swap.hashfront.site` (Dec 1: record repointed in our own DNS panel; onchain alert mined about 60 s later). A registrar takeover, a nameserver change and DNSSEC removal are tested on recorded responses only." |
| 75 | "A hijacker who serves the real page to the watcher is caught by the DNS and certificate signals" | only if the hijack is at the DNS/cert level; a hosting compromise that cloaks the watcher changes neither | "…is caught by the DNS and certificate signals when the hijack is at the DNS level, and otherwise only in the browser of Guard users" |
| 96 | the whole CT paragraph about `hashswap-demo.vercel.app` | now we have an own domain | keep the history in one sentence; add: "On our own domain `hashfront.site` CT works normally." Don't claim a CT alert fired (it didn't) |
| 227 | unit test count 265 | correct today (gate on `main`, Dec 1: 265 pass, 0 fail), but the landing page says 261; there must be one number | keep 265 or the new total after your changes. Add a test in `apps/landing/test/design.test.ts` that reads README's count and the landing page's count and asserts they are equal (both as plain text) |
| 33 / business | "second vantage point is the paid plan" | fine as a plan, but say "planned" | "A hosted watcher (planned: a second vantage point) is the paid plan" |
| 3 | "Built for X Layer TapeOut Accelerate (Build X Series)" | OK | keep |

Also:
- Line 11 links: after P0-1/P0-2 they are right.
- Add the drill to the success-metric line 7: "…; DNS drill: alert mined about 60 s after the record changed".

### Landing (`apps/landing/src/App.tsx`, `content.ts`)
- **FAQ "What does it catch?"** (App.tsx ~line 309) says the live demo is only a hosting compromise on vercel.app. Replace it with the same text as README line 72.
- **Test count** (App.tsx line 125, "261 unit tests"): use the gate number. Better, import it from one constant in `content.ts`, tested against README (see above).
- **X link** `https://x.com/hashfront_OKX` (content.ts line 12):
  - ask the user: is it their account, and is it live?
  - if not, remove it
  - the hackathon pages favour a dedicated X account, so if it is real, also put it in the README header
- `PLANS` "Protected (est.) … second vantage point": add "(planned)".

### docs/demo-script.md
- Fully stale: tabs `hashswap-demo.vercel.app` + `hashfront-status.vercel.app`, the F9 "no domain" note, and "do not call it a DNS hijack". Replace it in P0-8.

### docs/internal/MEMORY.md, AGENTS.md, docs/internal/IMPLEMENTATION_PLAN.md
- Update the live URLs (Nov 25 `HASHFRONT_SITE` line, N2/N3 rows) to the hashfront.site hosts, with a dated line. Don't rewrite history; add "(Dec 1: moved to …)".

### CHANGELOG.md
- Under "Unreleased", add:
  - "Changed: hosts moved to hashfront.site (landing, status, demo)"
  - "Added: DNS drill on mainnet"
  - "Fixed: Guard feed site, feed domain"
- In "Not done, on purpose", reword "No own domain…" to the NS/DNSSEC part only.

**Branch:** `docs/claims-truth`.

**Status (Dec 1):** done: README, landing (one `UNIT_TESTS` constant, tested against README), MEMORY, IMPLEMENTATION_PLAN, CHANGELOG. `docs/demo-script.md` stays stale until P0-8.

**Check:**
```powershell
git grep -n "hashfront-status.vercel.app\|chose not to buy\|D3 interviews"
```
- `hashfront-status.vercel.app` is allowed only in the Guard config (P0-2), the evidence docs and dated history lines.

---

## P0-5. DNS drill evidence

**Status (Dec 1):** done on `docs/claims-truth`: `docs/evidence-dns-drill.md` and `docs/evidence/dns-drill-watch.jsonl` (gas 196,775 / 195,348; 0.0000086 OKB).

1. Copy the drill log into the repo: `C:\OKX hackathon\hashfront-domain\.watcher-dns\watch.jsonl` → `docs/evidence/dns-drill-watch.jsonl`.
   - Check it has no secrets first: `grep -i "token\|key\|password"` must print nothing; the watcher never logs them.
2. Write `docs/evidence-dns-drill.md` in the format of `docs/evidence-okx-gateway-alert.md`:
   - the command (`run-watcher.ps1 -Site https://swap.hashfront.site/ … -StateDir .watcher-dns`)
   - the UTC table from section 1 of this plan
   - OKLink links for both txs
   - gas and cost: read both receipts with viem `getTransactionReceipt`, read-only
3. **"What this run shows"** section:
   - the DNS signal caught a repointed record while the content check still saw the old site (resolver cache)
   - the alert went through the OKX Gateway (order ids)
   - the all-clear followed 3 clean checks
4. **"What this run does not show"** section:
   - the record was changed by us in our own DNS panel (attacker with DNS-panel access), not a registrar takeover
   - the exact change time is only bounded (between 09:57:35 and 09:58:05), so the time to alert is **36–66 s** from the last clean check
   - the content never reached MISMATCH, because GitHub had no certificate
   - the drill ended unplanned; no video of it
   - CT did not fire
5. Link it from the README success line, the "Honest limitations" line (P0-4) and the landing FAQ.

---

## P0-6. Judge-facing repo

The four competing entries we read (`slayguard-x`, `netlist`, `pod-underwrite`, `bidoraq`) are weaker on chain than Hashfront:
- none has its own circuit id
- none sends TapeSend
- none has users

The strongest of them win on **presentation**:
- a "what is real" table with a reproduce command for each claim (netlist)
- a 90-second judge funnel with a live link, a JSON endpoint and a badge (pod-underwrite)
- the submission-form fields answered in the README

Copy that.

1. **README top (first screen), in this order:**
   - title
   - a **one-line pitch**
   - **badges**: CI, a "Live on X Layer mainnet" badge linking to OKLink, and "Circuit #4 · processor #409"
   - a **3-link row**:
     - **Try it (2 min)** → section "Judge quickstart"
     - **Watch the demo (3 min)** → video link (P0-8)
     - **Live status** → `https://hashfront.site/status/`
2. **New section "Judge quickstart (2 minutes)":** numbered clicks:
   1. open the status page
   2. open the verified copy
   3. paste any address into "Am I affected?"
   4. run `node packages/cli/src/main.ts status --gate 0xAF96…` (no keys)
   5. open the two alert txs on OKLink
3. **New section "What is real":** a table of claim | proof (link/tx/file) | reproduce (command or click).
   - Rows: circuit eval, release v2 live, 6 alert txs (Nov 20 ×2, Nov 30 ×2, Dec 1 ×2), OKX gateway orders, the Guard blocking (e2e test name), the 8 h metrics, the DNS drill.
4. **New section "Submission form answers":**
   - **processor contract address:** `0x39E44DbA62811E87fDe122CA4d6c082568a384D0`
   - **circuit ID:** 4
   - **access link:** `https://hashfront.site`
   - **which TapeOut features:** circuit / DeWEB / TapeSend / NFT, linking to the "Where TapeOut is used" table
   - **target users:** DeFi teams
   - **users so far:** say honestly "no external users yet" unless the user says otherwise
   - **revenue model**
   - **new work during the event:** all of it, from Nov 18
   - Ask the user what the Google Form actually asks (we could not open it, HTTP 401) and mirror its fields.
5. **Move internal files out of the root:** `docs/internal/IMPLEMENTATION_PLAN.md`, `docs/internal/MEMORY.md`, `CLAUDE.md`, `docs/internal/RULES.md` and every `docs/PLAN-*.md` move to `docs/internal/`.
   - Keep `AGENTS.md` in the root, since agents look there.
   - Update every link (`git grep -n "PLAN-\|docs/internal/MEMORY.md\|docs/internal/RULES.md\|IMPLEMENTATION_PLAN"`).
   - Ask the user first: `CLAUDE.md` in the root is read by Claude sessions, so moving it changes their start-up. Recommended: keep `CLAUDE.md` in the root and fix the paths inside it.
6. **GitHub repo face** (user, Settings):
   - About → Website `https://hashfront.site` (today it is the dead `hashfront-status.vercel.app`)
   - Description: "Frontend-hijack detection for DeFi on X Layer: onchain-approved releases (TapeOut), a verified copy on DeWEB, onchain alerts (TapeSend)."
   - Topics: `x-layer`, `tapeout`, `deweb`, `defi-security`, `okx`, `hackathon`
7. **GitHub Release `v1.0.0`:** there are 0 releases today.
   - You: run `npm run pack:guard`, and write the release notes from `CHANGELOG.md` into `docs/release-v1.0.0.md`.
   - User: create the release and attach `dist/hashfront-guard.zip`.
   - Then change the landing `LINKS.guard` and `apps/guard/README.md` to the release download.

**Branch:** `docs/judge-face`.

---

**Status (Dec 2):** code done on `main` (`e95ebf2`): quickstart, "What is real", form answers, internal files in `docs/internal/`, `docs/release-v1.0.0.md`. **Open, user:** GitHub About (website `https://hashfront.site`, description, topics) and Release `v1.0.0` with `dist/hashfront-guard.zip`.

## P0-7. Keep the watcher online through judging (decision needed)

**Status (Dec 1):** option 1 built on `feat/hosted-watcher`: `.github/workflows/watcher.yml` (6-hourly, 5 h 50 min each, state in `actions/cache`), status-page line, README limit. **Enabled Dec 2:** the user added the 5 secrets and `WATCHER_TELEGRAM_CHAT`, the first run showed `alerts: telegram=on tapesend=off`, then (after the user's "go") `WATCHER_MAINNET_ALERTS=true` and a new run showed `tapesend=on`. Onchain alerts are on. Before recording the video, disable the workflow so the PC watcher and the hosted one do not both alert.

The OKX AI Genesis review delisted entries that were **offline at review time**. Our README already admits "a stopped watcher looks the same as no alert". During judging (Dec 7–about Dec 21) the watcher must run.

**Options (ask the user; recommended first):**
1. **GitHub Actions hosted watcher (recommended).**
   - A workflow `.github/workflows/watcher.yml`, scheduled every 6 h. Each run loops `--interval 30` for about 5 h 50 min.
   - Alert state is kept across runs with `actions/cache` (key `watcher-state-${{ github.run_id }}`, restore-key `watcher-state-`).
   - Secrets in GitHub Secrets: OKX keys, `TELEGRAM_BOT_TOKEN`, `HASHFRONT_PRIVATE_KEY` (the reporter key, burner only). The user adds them.
   - Mainnet alerts need the user's "go" once, for enabling the workflow.
   - Telegram alerts only, or TapeSend too: ask. TapeSend costs about 0.0000043 OKB per alert; the reporter holds about 0.0052 OKB.
   - Add a status-page line: "Watcher: hosted on GitHub Actions; last run <link>".
2. **PC watcher** with `run-watcher.ps1` and keep-awake. Simple, but it fails if the PC sleeps.
3. **Both.** GitHub Actions as primary and the PC as backup, with separate `-StateDir`s. P1-1's lock keeps them from sharing one.

**Honest limit to write in the README:** the GitHub schedule can drift by minutes, and there is a gap of a few seconds between runs.

---

## P0-8. Demo video (script v4)

The rules recommend "no more than three minutes". The video is a judging criterion.

1. Rewrite `docs/demo-script.md` as **v4**:
   - **Tabs:**
     1. `https://hashfront.site/landing/` (5 s opener)
     2. `https://demo.hashfront.site`
     3. `https://hashfront.site/status/`
     4. `https://4-2-409.tapekit.org/`
     5. Telegram
     6. the watcher terminal
     7. OKLink on the gate
   - **Hijack:** deploy `deploy/hashswap-hijack` to the `hashswap-demo` Vercel project. It serves `demo.hashfront.site` too (both domains are on that project). ⛓ The user's "go": 2 alerts.
   - **Guard on screen:** with P0-1 done, the overlay and the 4001 rejection on `demo.hashfront.site`.
   - **DNS:** a 10-second card with the Dec 1 drill tx on OKLink, captioned "DNS drill, Dec 1, real tx". **Don't re-run it.**
   - **Voice-over:** no "first", no "catches every hijack", no "audited". Say "about a minute".
   - **End card:** the links, "Built on X Layer · TapeOut · DeWEB · TapeSend · OKX Onchain OS".
2. **Pre-flight checklist** in the script:
   - `/api/status` is ok
   - no open alert on chain
   - the reporter balance
   - the Guard loaded
   - Telegram open
   - the browser at 110 % zoom
   - notifications off
   - rehearse twice on the same day
3. **After recording:** upload it (YouTube unlisted or X) and link it at the top of the README and on the landing page.

---

**Status (Dec 2):** done on `main` (`e4765ab`). Review fix: the checklist now says to disable the hosted watcher while recording.

## P1-1. Watcher operations

**Status (Dec 2):** done on `fix/watcher-ops`: `packages/watcher/src/lock.ts` (`<alert-state>.lock`, pid + heartbeat, stale after 10 min, exit 64), EPIPE stops the loop cleanly, `run-watcher.ps1` fails on a non-zero exit code, AGENTS.md line. Smoke test: a second watcher on the same state exits 64. A watcher killed hard (Windows `timeout`) leaves a lock that the next start takes over once its pid is gone or its heartbeat is 10 min old.

Both were found live on Dec 1. A second watcher on the same `-StateDir` crashed with `EPIPE`, while the first was still writing the shared `alerts.json`.

1. **Single-instance lock** (`packages/watcher/src/alerts/index.ts` or `main.ts`):
   - On start, create `<statePath>.lock` with `fs.open(path, "wx")`, writing the pid and start time.
   - If it exists, the process with that pid is alive (`process.kill(pid, 0)`), and the lock is younger than 10 min with a heartbeat, exit with code 64 and print "another watcher is using <dir>".
   - Remove the lock on SIGINT/SIGTERM/exit.
   - Refresh the mtime each check (heartbeat).
   - Unit test: two locks in one temp dir, and the second fails.
2. **EPIPE:** in `main.ts`, `process.stdout.on("error", (e) => { if (e.code === "EPIPE") process.exitCode = 0; })`, and stop the loop cleanly (abort the controller).
   - `run-watcher.ps1`: if `Tee-Object` fails, the script must stop `node`. Check `$LASTEXITCODE` and fail loudly.
3. **Docs:** one line in `AGENTS.md` ("one watcher per state dir").

---

## P1-2. Guard: legacy RPC methods

**Status (Dec 2):** done on `fix/guard-legacy-rpc`: `send`/`sendAsync` wrapped (callback, promise and batch forms), more wallet namespaces polled for 30 s, 4 new unit tests and 1 new e2e test, README limit rewritten.

`apps/guard/guard-main.js` `wrap()` guards only `provider.request`. A hijack page that knows about the Guard can call the legacy `provider.sendAsync({method:"eth_sendTransaction",…})` or `provider.send(...)`, which MetaMask-style providers still support, and skip the block.

- In `wrap()`, wrap `send` and `sendAsync` the same way.
  - Read the method from `args.method`, or from the first string argument for `send(method, params)`.
  - When blocked, return error 4001 through the callback for `sendAsync`.
- Also wrap the known injected namespaces when they exist: `window.phantom?.ethereum`, `window.bitkeep?.ethereum`, `window.coinbaseWalletExtension`, `window.trustwallet`.
- Keep the poll, but raise it from 10 s to 30 s.
- **Tests:** extend `apps/guard/test/guard.e2e.mjs` with a fake provider exposing `sendAsync`. On the hijack build, `sendAsync(eth_sendTransaction)` must get 4001.
- **README limits:** "A Guard-aware attacker can still use a wallet API the Guard does not know; it is a reference for wallets to read the same feed."

---

## P1-3. Implicit state machines (UX, DX, AX)

Where the app has state machines today:

| Where | State today | Verdict |
|---|---|---|
| `packages/watcher/src/alerts/incident.ts` | explicit, pure `step()`, tested | **good**, keep |
| `apps/web/src/statusModel.ts` | explicit `StatusKind` union, pure, tested | **good**, keep |
| ReleaseGate lifecycle (contract) | explicit on chain (proposed → approved → uploaded → sealed → timelock → activated / cancelled; frozen; migrated) | good; expose it as JSON (P1-4) |
| Guard verdict (`guard-main.js`) | `pending/allow/block` + secret handshake | good |
| Watcher process (running / stopped / locked) | **implicit**: nothing says a watcher is running | P1-1 lock + P0-7 status line |
| `apps/web/src/Approve.tsx` | **implicit**: 5 `useState`s (`proposed`, `previous`, `busy`, `result`, `scanBlock`) allow impossible mixes (busy + result, result + new scan) | refactor |
| `apps/web/src/Affected.tsx` | **implicit**, **3 copies** of `{busy, done, error}` (lines ~33, ~175, ~224) for the batch revoke, the row revoke and the note | refactor |

**Status (Dec 2):** done on `refactor/ui-state-machines`: `txFlow.ts` (reducer + `useTxFlow`), `approveFlow.ts` (`approveBlockers` + `approveState`), 13 new unit tests (293 total, README and landing updated), `Affected.tsx` and `Approve.tsx` use them, `data-state` on `affected`, `approve-flow` and each `revoke` button. Web e2e 15/15. Differences from the text below: no separate `scanning` state (the OKX scan stays a blocker, `needsAck` covers the warning); clicking "Cancel release…" clears the previous result text.

**Refactor (no behaviour change; all existing e2e must stay green):**
1. New file `apps/web/src/txFlow.ts`:
   - a pure reducer `type TxState = {k:"idle"} | {k:"confirm"} | {k:"pending", hash} | {k:"done", text} | {k:"failed", error}`
   - events `start | sent | mined | failed | reset`
   - a hook `useTxFlow()` built on `useReducer`
   - unit tests in `apps/web/test/txflow.test.ts` (every transition, and that impossible events are ignored)
2. Use `useTxFlow` for the three copies in `Affected.tsx`. Keep every `data-testid` and every visible text the same, because the e2e tests read them.
3. `Approve.tsx`:
   - `type ApproveState = loading | ready{blockers[]} | scanning | needsAck{warning} | signing | sent{hash} | done | failed{error}`, as one reducer in `apps/web/src/approveFlow.ts` with unit tests
   - the Approve button is enabled only in `ready` with no blockers, or after an ack
4. **AX:** add `data-state={state.k}` to the outer element of both flows. Agents and Playwright can then read the state without parsing text.

**Gate:** `npm test`, `npm run test:e2e -w apps/web` (15 tests must still pass).

---

## P1-4. Agent experience (AX)

**Status (Dec 2):** done on `feat/ax-json`: `status --json` and a `last alert` line in the text output (new e2e assertions), `apps/landing/public/llms.txt`, AGENTS.md section.

1. `hashfront status --json` (`packages/cli/src/main.ts`): the same data as today's text, as one JSON object.
   - gate, circuit, container, maintainers, timelock, frozen, migrated, `liveRelease`, releases[{id, state, root, chunks, approvals}], `lastAlert{kind, at, open}`
   - Today's `status` doesn't show `lastAlert` at all. Add it to the text output too ("last alert: kind 3 (all clear) at …").
   - Test in `packages/cli/test/`.
2. `apps/landing/public/llms.txt`: the pitch, the live URLs, the gate and circuit, the `/api/status` JSON shape, the three CLI commands with no keys, and the links to the evidence docs.
3. `AGENTS.md`: add "How to check the live deployment" (`status --json`, `/api/status`, `/api/price`) and the one-watcher-per-state-dir rule.

---

## P1-5. Security hardening

**Status (Dec 2):** items 1 and 2 done on `fix/security-hardening`: headers in `vercel.json` (frame-ancestors none and X-Frame-Options DENY on `/status`, `/status/`, `/status/index.html` and `/landing/*`; the badge `/status/badge.html` stays embeddable; nosniff and referrer policy everywhere), IPv6 limited by /64 (`rateKey`), 429 text names the real wait. Item 3 (the `claude-security` plugin) is the user's. Unit tests are now 280 (README and landing updated). `curl -I` on the live site is checked after deploy.

Found in the audit (plus the earlier F11 and F16 reviews):

1. **Clickjacking on the approve page:** `vercel.json` sets no headers.
   - Add a `headers` entry for `/status/(.*)` and `/landing/(.*)`: `X-Frame-Options: DENY`, `Content-Security-Policy: frame-ancestors 'none'`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Content-Type-Options: nosniff`.
   - Keep the badge embeddable: its path must **not** get `frame-ancestors 'none'`. Check how the badge is served (`apps/web` badge route) before adding headers.
   - Check with `curl -I`.
2. **Rate limiter:**
   - **IPv6:** in `apps/web/api/_ratelimit.ts` `clientIp()`, key IPv6 addresses by their /64 (the first 4 groups) so one host can't rotate addresses. Unit test.
   - **429 text:** the 429 body says "try again in a minute", but `retry-after` can be 1 s. Use `try again in ${retryAfter} s`.
3. **Security tool:** the user asked for the `claude-security` plugin. Plugins are installed by the user, not by an agent:
   - The user runs `/plugin install claude-security@claude-plugins-official` in Claude Code, then `/security-review` on `main`.
   - Paste the findings into this plan as P1-5 items. Don't install it yourself.
4. **Already verified fine (no work):**
   - API input validation and 400-before-limit
   - OKX keys server-only
   - no-link filter
   - fixed alert text on chain
   - contract roles (reporter can't redirect users)
   - fetch size and time limits in the watcher
   - Guard secret handshake
   - CI `permissions: contents: read`

---

## P1-6. Lean sweep (dead code, unused exports and deps)

**Status (Dec 2):** done on `chore/lean-sweep` without `knip` (git grep only). Batch 1: of 431 exports, one was dead (`Xmark` icon, removed); 64 are used only inside their own file and were kept (unexporting them is churn). Batch 2: no file is unused; `apps/demo-dapp/src/env.d.ts`, `circuits/scripts/crosscheck.ts` and `scripts/vercel-okx-env.ps1` have no reference by name but are type declarations or hand-run scripts, so they stay. Batch 3: 13 lines of dead CSS removed (`.grid`, `tr.added`, `tr.changed`, `tr.removed`); the `risk-*` classes are built at runtime and kept. Batch 4: no unused dependency; `gsap`, `@gsap/react` and `lenis` are gone from the lockfile. Total: 14 lines removed, 0 dependencies removed.

Follow this exactly. Delete in small batches and run the gate after each batch.

1. **Find candidates:**
   - Ask the user before running `npx knip@5` (it downloads a tool). If they say no, use the `git grep` approach below.
   - For each exported symbol in `packages/*/src` and `apps/*/src`, run `git grep -n "<name>"`. Zero hits outside its own file means it's a candidate.
   - Also check string and dynamic references: `import(`, `import.meta.glob`, script names in `package.json`, workflow files, `vercel.json`, and the `scripts/*.ps1` files.
2. **Known candidates to check (not yet proven unused):**
   - `docs/internal/PLAN-f11.md`, `docs/internal/PLAN-landing.md` (done plans: move them to `docs/internal/` in P0-6, don't delete)
   - the `deploy/` folders referenced by the demo script (keep)
   - `apps/demo-dapp/dist-hijack` must stay git-ignored
   - landing dependencies: `gsap`, `@gsap/react` and `lenis` are already gone from `apps/landing/package.json` (checked Dec 1); check `package-lock.json` has no leftover entries (`npm ls gsap lenis`)
   - CSS: `apps/web/src/style.css` has 960+ lines. Find class names with no use in `apps/web/src` (`git grep -n "class-name"`). Remove only zero-hit classes, not state classes built at runtime (`risk-${…}`, `tone-${…}`).
3. **Batches:**
   - batch 1: unused exports
   - batch 2: unused files
   - batch 3: unused CSS
   - batch 4: unused deps (ask first)
   - Gate after each batch, and one commit per batch.
4. **Report:** lines removed, deps removed, and anything kept because of a dynamic reference.

---

## P2. Nice to have (only if time is left)

- The README "Alternatives" table: add `dAppling DNS Monitor` (free, 3000+ domains, DNS only) and say why the content + onchain release differs.
- `/api/status` can include `watcher: {lastSeen}`, if P0-7 writes a heartbeat (e.g. the watcher workflow posts nothing; the status page links the last Actions run instead).
- Landing bundle (573 kB before `e69c825`): check the size now; aim for under 300 kB.
- The approve page's "router" is the uploader EOA `0xA1DA…5306`. Say in the HashSwap footer that the demo router is a test address. Judges may notice that the approvals go to an EOA.
- Telegram: a public channel with the bot as admin, linked from the README, so judges can see the real alerts.

---

## 3. Hackathon compliance checklist (from the official page, Dec 1)

| Requirement (quoted or summarised from web3.okx.com/xlayer/build-x-series) | Status | Action |
|---|---|---|
| Build within the TapeOut ecosystem: use TapeOut circuits, contracts or onchain data on X Layer, or run on DeWEB | **met**: own circuit #4, DeWEB container, TapeSend | none |
| Circuit projects must submit the processor contract address and circuit ID | **met** (`0x39E4…84D0`, #4) | put both in the README "Submission form answers" (P0-6) |
| Websites/apps must give an access link and explain which TapeOut features they use | partly: the link exists, but the explanation is spread out | P0-6 form answers + "Where TapeOut is used" |
| Existing projects need substantial new work during the event (Oct 16 – Dec 7) | **met**: repo started Nov 18 | say "built from scratch during the event" in the form |
| Judging: User Value & Commercial Potential | weak: no users or interviews | honest "no users yet" + business doc; ask the user about any real conversations |
| Judging: Innovation | strong | none |
| Judging: Ecosystem Integration | strong (circuit, DeWEB, TapeSend, OKX OS, Builder Code) | make it visible in the first screen |
| Judging: Product Readiness & UX | broken Guard, stale claims | P0-1..P0-4 |
| Judging: Demo Video (≤ 3 min recommended) | missing | P0-8 |
| Live during review (precedent: AI Genesis delisted offline entries) | the watcher is not hosted | P0-7 |
| 18+, not a restricted person | user | user confirms in the form |
| X Layer: uses X Layer | yes (chain 196) | none |
| TapeOut/X Layer guidelines we follow | Builder Code on every tx (ERC-8021, verified in the alert calldata); canonical DeWEB name `4.2.409.tape` (vanity names revert); public TapeSend payload format `"TS" 0x02 0x00` + TAP-10 JSON; contract holder of the circuit NFT | none; mention them in the form |

Not stated on the page:
- the form fields
- the judging weights
- Builder Code or X-post requirements
- whether a mainnet deployment is required

The form itself returned HTTP 401 to us, so **ask the user** to paste the form's questions.

---

## 4. Research notes: what OKX judges have liked

- **Build X Season 1/2 winners** (bondoncredit, ai2humanwork, soulink_love, XlayerAi_bot) were live products on X Layer mainnet using Onchain OS. Being live counted.
- **OKX AI Genesis (Aug 2026):** entries that were offline at review were not counted. No "Revenue Rocket" entry met the bar, so revenue claims without data don't help.
- **OKX ETHCC winners** used X Layer and OKX products deeply.
- **This event's competitors** (read Dec 1):
  - `slayguard-x`: contract auditor, no circuit taped out yet, internal notes in its public README
  - `netlist`: circuit composability gate, best "what is real" table
  - `pod-underwrite`: circuit pre-purchase audit, best judge funnel and banned-words rule
  - `bidoraq`: sealed bids, simulated circuit
  - None does frontend/DNS hijack protection. None has its own circuit id, TapeSend use or real users.
- **What to copy:**
  - a claim → proof → reproduce table
  - a 90-second judge path
  - a clean README with no internal notes
  - the form fields answered in the README
  - a banned-words list in our own docs: "first", "guaranteed", "audited", "safe", "catches every"

---

## 5. Done means

- `/api/status` reports `demo.hashfront.site`. The Guard blocks on a hijack of that host (manual check + e2e green).
- The Guard feed is on a different registrable domain than the protected site, with a unit test that enforces it.
- The `gh-pages` branch is gone. GitHub Pages is off. No hijack build is online anywhere.
- `git grep` finds no false claim from the P0-4 table. README and landing show the same test count, enforced by a test.
- `docs/evidence-dns-drill.md` exists with both txs, and the claims point to it.
- README first screen: pitch, badges, quickstart, video link, "What is real", form answers. Internal plans are moved out of the root.
- The GitHub About, topics and Release v1.0.0 are set (user).
- A watcher hosting decision is made and running for judging.
- Demo script v4 is ready. Recorded by the user after P0-1..P0-6.
- Every P1 task merged, or listed as cut in this file with the reason.
- Every task's status is written back into this file (a "Status" line under each task).
