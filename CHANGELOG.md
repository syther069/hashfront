# Changelog

Hashfront for X Layer TapeOut Accelerate. Dates are 2026. This is written for the v1.0.0 release notes; nothing here is claimed that is not in the repository and tested.

## Unreleased (Dec 1)
- Changed: hosts moved to hashfront.site (landing, status, demo).
- Added: DNS drill on mainnet (`docs/evidence-dns-drill.md`).
- Fixed: Guard feed site (`HASHFRONT_SITE`) and feed domain (`hashfront-status.vercel.app`, a different registrable domain).
- Fixed: README and landing claims (interviews, demo type, test count, "planned" second vantage point).

## Unreleased (fixes, Nov 30)

### Removed
- **Guardian pause (C2).** `DemoVault`, `--guardian-call` / `--guardian-account` and their tests. It was fork-only and never deployed; a false positive pausing a live protocol is a liability, so Hashfront only warns and blocks signing.

### Added
- **Daily OKX probe in CI** (`.github/workflows/okx-probe.yml`): runs `scripts/okx-probe.ts` read-only once a day, only when the repo has the OKX secrets.
- **Rate limit on the OKX-backed API (F11).** `/api/approvals` and `/api/tx-scan` answer 429 with `retry-after` above 30 requests a minute per IP (`RATE_LIMIT_PER_MIN`, `0` turns it off). The limiter is held in memory per instance, with a bounded key map; bad input is refused before it counts.

### Fixed (audit, Dec 1)
- **Certificate and registry team notices were never sent.** Their text holds domain names, which the no-link filter refuses; names are now written as `app[.]example[.]org`.
- **A slow receipt could send the onchain alert twice.** The alert counts as sent once it is broadcast; only a mined revert is retried, and the receipt wait no longer throws.
- **The watch loop kept one abort listener per check.** It is removed when each wait ends.

## Unreleased (Phase 9, Nov 25-26)

### Added
- **Suspected attacker addresses (B1).** After a content mismatch, the watcher and the status page list addresses that appear in the served files and in no file of the approved release (`packages/watcher/src/suspects.ts`, `triage.ts`; `/api/suspects`). Best-effort triage; obfuscated or runtime-fetched addresses are missed. The status page shows a card, "Am I affected?" ranks that spender first, and the team gets an `attacker-addresses` notice.
- **Hashfront Guard browser extension and `/api/status` (U1).** Manifest V3 extension that rejects wallet signatures (error 4001) on the protected site while the feed says `alert`, or when the page the browser received does not hash to the approved `index.html`. Tested in a real browser against the good and the hijack build. It protects only people who installed it. `npm run pack:guard` builds the zip.
- **Revoke all risky approvals (C1).** One wallet confirmation with EIP-5792 `wallet_sendCalls`, or one transaction per approval when the wallet cannot batch.
- **Certificate Transparency signal (A1).** CertSpotter with a crt.sh fallback; a certificate from an issuer the host never used is an alert and opens the DNS incident; renewals inside 30 days of expiry are info.
- **Registry and DNSSEC signal (A2).** RDAP nameservers, transfer and other locks, DNSSEC through Cloudflare DoH; DNSSEC turned off or changed nameservers is an alert.
- **Metrics (D1).** Per-call OKX latency ring, a `perf` field in every watcher JSON line, `scripts/metrics-report.ts` (uptime, p50/p95, incidents, time to alert, false alarms) and a watcher health card. The 24 hour run has not been done; `docs/metrics.md` says so.
- **Docs.** README for judges (verified incident sources, alternatives, limitations), `docs/business.md`, interview templates, demo script, E2 runbook, pull request and issue templates.

- **Guardian pause, fork only (C2).** `DemoVault` (the guardian can only pause, only the owner unpauses, both deposit and withdraw stop while paused) and `--guardian-call` / `--guardian-account` in the watcher: one pause per incident, sent through the OKX Gateway path when OKX is configured. Refused on X Layer mainnet. Tested in Foundry (9 tests, including a re-entrancy attempt and a fuzz test) and end to end on an anvil fork.

- **Audit fixes (Nov 26).** Certificate and registry lookups now run beside the other signals and are left alone for 5 minutes after a failure, so a dead public API no longer slows every check or the alert. `/api/approvals` no longer waits for the suspects lookup beyond 3 s. Approved files are read back from the chain 8 ranges at a time. The Guard's secret handshake works in either content-script order (the old order-dependent version made signing wait 4 s on a clean page and broke the override button; found by test), and its method list is tested as shipped. Added `hashfront.example.json`, `scripts/deploy-status.ps1`, a CI end-to-end job, and wording fixes in the README (the Gateway path is mock-tested, the minute is for content changes, one alert text covers several causes).

- **UI/UX redesign (Nov 26).** One dark design system for the status page, approve page, badge and the Guard overlay: three palette colours at 60/30/10, Space Grotesk, Iconoir icons, bouncing-dots loading, a status banner that leads with the one primary action, a user-first page order, retry on every failure, 44 px controls, stacked tables on phones, the Hashfront logo and favicon. Contrast, spacing, fonts and 320-1280 px reflow are tested. See `docs/design-system.md`.

### Changed
- `--signals` now defaults to `dns,cert,scan,ct,registry`.
- `ApprovalRisk` has a new top level, `attacker`.

### Not done, on purpose
- Registrar takeover, a CNAME change on its own and DNSSEC removal are not exercised live; they are tested on fixtures and read-only `example.org` lookups. A nameserver change was seen live once, unplanned, in the Dec 1 DNS drill (`docs/evidence-dns-drill.md`), which also explains why that drill is not a clean CNAME test.
- A second vantage point (A3) was cut after the review.
- The guardian pause (C2) is a fork-only experiment: it is not deployed anywhere and the watcher refuses it on mainnet.

## Before Phase 9

Release gate with the TapeOut policy circuit, DeWEB releases v1 and v2, watcher with Telegram and TapeSend alerts, status page, approve page, badge, CLI (`init`, `preflight`, release flow), OKX Onchain OS integration (approvals, transaction scan, gateway alerts, balance and price), mainnet hijack rehearsal on Nov 20 (alert 51 s after the hijack). See `docs/` for the evidence.
