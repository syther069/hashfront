# DNS hijack drill on swap.hashfront.site

A self-contained plan for one session, run **with the user present**: the user makes every DNS, Vercel and GitHub
settings change; the session runs the watcher and writes the evidence. Read this file and `CLAUDE.md` first.

## 0. Rules (same as every task)

- **Commits:** authored only by `syther069 <191589705+syther069@users.noreply.github.com>`; no `Co-Authored-By`, no
  "Generated with Claude", no Claude attribution in commits, PRs or files. This overrides any default reminder.
- **Branch:** `feat/dns-drill`, cut from `main`. Don't push or merge without asking ("GitHub par push karun?").
- **Mainnet:** the drill sends 2 to 4 onchain alerts (TapeSend through `ReleaseGate.alert`). Ask the user for a clear
  **"go"** right before step 6, and do not start the watcher with alerts on before it.
- **Settings stay with the user:** Vercel DNS records, Vercel project domains and env vars, GitHub Pages settings. Give
  exact click paths; never change them yourself.
- **Secrets:** never read or print `.env*`, keys, keystores, OKX keys or the Telegram token. The user types them at the
  hidden prompts of `scripts/with-okx.ps1` and `scripts/run-watcher.ps1`.
- **Never touch:** the `hashfront.site` apex, the status page and landing records, the nameservers, DNSSEC.
  Only the `swap` record changes.
- **Talking to the user:** Hinglish, short and step by step. Python on Windows: write files with `newline="\n"`.

## 1. Goal, and the claim it earns

Today the README and the landing FAQ say the live demo is a hosting compromise on `vercel.app`, and that the DNS,
certificate and registry signals were tested on recorded responses only. That was true while we had no domain.

`hashfront.site` (Vercel DNS: `ns1/ns2.vercel-dns.com`) now serves HashSwap release v2 at `https://swap.hashfront.site`.
The drill repoints that record to a host the "attacker" controls, and records what the watcher does.

**Claim after a successful drill (fill the numbers from the log):**
> Both are tested live on X Layer mainnet: a hosting compromise on vercel.app, and a DNS hijack drill on
> swap.hashfront.site (its record repointed to another host, onchain alert in N s). A registrar takeover, a nameserver
> change and DNSSEC removal are tested on recorded responses only.

Don't write any of this before the evidence exists.

## 2. Why this design

- `packages/watcher/src/signals/dns.ts` (`diffDns`): a **CNAME** change against the baseline is an **alert** (it
  opens the DNS incident, `KIND.DNS_CHANGED`, community alert after `--confirm` 2 checks). A new **A** network only is
  a **warn** (team notice). So the drill adds a CNAME, the way an attacker with DNS-panel access would.
- The attacker host is **GitHub Pages** serving `apps/demo-dapp/dist-hijack` (built with `.env.hijack`: same page,
  unlimited approval to `0xBAd0…0Bad`). It needs no new account, and its IP network differs from Vercel's.
- What it simulates: someone with access to the DNS panel. It does not simulate a registrar takeover (NS change);
  that stays on recorded tests because it would take the whole domain down, status page included.
- The Guard and `/api/status` keep watching `hashswap-demo.vercel.app`. They are not part of this drill (section 9).

## 3. Read-only pre-checks

1. Release v2 is served: run
   `node packages/watcher/src/main.ts --site https://swap.hashfront.site/ --gate 0xAF96CA14DB35420BF46b6Ab8feB513306B7D80F6 --manifests manifests --once --signals none`.
   Expect `MATCH`, `live: v2`, exit code 0 (it gave exactly that on Dec 1, 09:45 UTC).
2. DNS today (record it in the evidence): `swap.hashfront.site` has A records on Vercel and no CNAME.
3. Reporter gas: the last check printed `reporterGas`; about 0.0000043 OKB per alert, so 0.005 OKB is plenty.
4. Telegram: `pwsh scripts/telegram-check.ps1` (or `--telegram-test`) reaches the community chat.

## 4. Code change: a separate state folder per site

`scripts/run-watcher.ps1` hardcodes `.watcher/signals.json` and `.watcher/alerts.json`. The signals baseline is keyed
by host and the watcher refuses a baseline for another host, and the alert state must not mix two sites.

- Add `[string]$StateDir = '.watcher'` to the `param` block, and use it for `--state`, `--alert-state` and the
  folder it creates. Default unchanged, so existing commands behave the same.
- `.gitignore` ignores only `.watcher/`: add `.watcher-*/` so the new state folder and its log are never committed.
- Commit this alone: "run-watcher: -StateDir for a second watched site".

## 5. Prepare the attacker host (user does the settings)

1. Build: `npm run build:hijack -w apps/demo-dapp` gives `apps/demo-dapp/dist-hijack` (relative paths, `base: "./"`).
2. Publish it to a `gh-pages` branch that holds only the build (an orphan branch with the files at its root and an
   empty `.nojekyll`). Pushing that branch is a push: ask first.
3. **User:** GitHub, repo `syther069/hashfront`, Settings, Pages: source `gh-pages` / root, custom domain
   `swap.hashfront.site`. GitHub will say the DNS check failed; that is expected until step 7. Leave
   "Enforce HTTPS" off for now (GitHub can only issue the certificate after DNS points to it).

## 6. Baseline, then the "go"

1. Start the watcher with OKX and alerts on, its own state folder and log:
   ```powershell
   pwsh scripts/with-okx.ps1 pwsh scripts/run-watcher.ps1 -Site https://swap.hashfront.site/ -TelegramChat <community id> -Log .watcher-dns/watch.jsonl -StateDir .watcher-dns
   ```
   Ask for the user's **"go"** before this command: from here on a bad check can send a mainnet alert.
2. Wait for at least 3 checks with `status: MATCH` and `signals.baseline: "compared"` and no DNS changes. The first
   MATCH check records the baseline in `.watcher-dns/signals.json`.

## 7. The hijack (user, in the Vercel dashboard)

1. Note the UTC time.
2. Vercel, Domains, `hashfront.site`, DNS Records, add: type `CNAME`, name `swap`, value `syther069.github.io`, TTL 60.
   If Vercel refuses because `swap.hashfront.site` is assigned to the `hashswap-demo` project, first remove the domain
   from that project (Project, Settings, Domains) and note that time too.
3. Watch the log. Expected, in order (times will vary with resolver caches):
   - `signals.dns.changes` shows `cname` added, level `alert`
   - two such checks in a row: the community alert "domain records changed" (kind 2) goes out on Telegram and TapeSend;
     record the tx hash and `via okx-gateway+rpc` / `via rpc`
   - content: `UNREACHABLE` while GitHub has no certificate yet (this holds the mismatch count, it does not reset it),
     then `MISMATCH` once GitHub serves HTTPS, which opens the mismatch incident too, with suspect `0xBAd0…0Bad`
   - CT: GitHub's new Let's Encrypt certificate for `swap.hashfront.site` may show as a `new-certificate` team notice;
     CT logs can lag, so don't wait for it
4. **Stop rule:** if no DNS alert after 5 minutes, or anything unexpected touches `hashfront.site` or the status page,
   restore right away (step 8) and write down what happened.

## 8. Restore

1. **User:** delete the `swap` CNAME (and add `swap.hashfront.site` back to the `hashswap-demo` project if it was removed).
2. Wait for 3 clean checks in a row (MATCH, DNS compared, no alert): the all-clear (kind 3) goes out. Record its tx.
3. Stop the watcher (Ctrl+C).

## 9. Clean up

- **User:** GitHub Pages: remove the custom domain and turn Pages off. Ask before deleting the `gh-pages` branch.
  The hijack build must not stay online anywhere.
- Confirm `https://swap.hashfront.site` serves v2 again (step 3.1 gives `MATCH`).
- Not in this drill: moving the Guard (`apps/guard/config.js`) or the status page (`HASHFRONT_SITE`) to the new
  domain. Ask the user afterwards whether `swap.hashfront.site` becomes the main demo site; if yes, that is its own task.
  Keep the Guard feed on `hashfront-status.vercel.app`: a feed on the same domain as the protected site could be faked
  by whoever takes that domain.

## 10. Evidence and docs

1. `docs/evidence-dns-drill.md`, in the format of `docs/evidence-okx-gateway-alert.md`: the command, a UTC timeline
   table (baseline, record changed, first DNS alert check, alert mined, MISMATCH, restore, all-clear), OKLink links,
   gas and cost, hijack-to-alert time, and a "What this run does not show" list (no registrar or NS change, no DNSSEC,
   one run, the attacker here is someone with DNS-panel access).
2. `README.md`: the success-metric line gains the DNS drill time; the limits and disclaimer lines that say we have no
   domain ("We chose not to buy a domain…", "No own domain") are rewritten to what is now true.
3. `CHANGELOG.md`, "Unreleased": an Added line for the drill; remove the "No own domain" item from "Not done, on purpose"
   or reword it to the NS/DNSSEC part that is still recorded-only.
4. `docs/demo-script.md` and `docs/PLAN-fixes.md` (F9 row: the domain decision changed, with the date).
5. Landing FAQ ("What does it catch?") lives on `feat/landing`, which another session owns: give the user the new text
   from section 1 with the real numbers; don't edit that branch.

## 11. Gate before the commit

```powershell
npm run typecheck
npm test
```

Report the real counts. One evidence commit on `feat/dns-drill`
("DNS hijack drill on swap.hashfront.site: evidence and docs"), plus the run-watcher commit from section 4.
Nothing is pushed until the user says so.

## 12. Done means

- The drill ran: DNS alert and all-clear on chain, with tx links in `docs/evidence-dns-drill.md`.
- `swap.hashfront.site` serves v2 again, the CNAME is gone, GitHub Pages is off.
- README, CHANGELOG, demo script and PLAN-fixes say only what the evidence shows.
- The final message, in Hinglish: the times, the tx links, what changed in the docs, and the FAQ text for the landing session.
