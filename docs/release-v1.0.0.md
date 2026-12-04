# Hashfront v1.0.0

Frontend-hijack detection for DeFi on X Layer: onchain-approved releases (TapeOut), a verified copy on DeWEB, onchain alerts (TapeSend). Built during the Build X Series TapeOut Accelerate (Nov 18 to Dec 7, 2026).

**Attached file:** `hashfront-guard.zip`, the Hashfront Guard browser extension (Manifest V3). Unzip it, open `chrome://extensions` in Edge or Chrome, turn on Developer mode, choose "Load unpacked" and pick the folder. It protects `https://demo.hashfront.site` and reads the feed on `https://hashfront-status.vercel.app/api/status`. Limits: [`apps/guard/README.md`](https://github.com/syther069/hashfront/blob/main/apps/guard/README.md).

## What is in it
- **Contracts:** `ReleaseGate` on X Layer, [`0xAF96CA14DB35420BF46b6Ab8feB513306B7D80F6`](https://www.oklink.com/xlayer/address/0xAF96CA14DB35420BF46b6Ab8feB513306B7D80F6), release v2 live, policy circuit #4 on processor #409.
- **CLI** (`packages/cli`): `init`, `preflight`, the release flow, `status`, `verify`.
- **Watcher** (`packages/watcher`): content, DNS, certificate, Certificate Transparency, registry and OnchainOS signals; Telegram and TapeSend alerts.
- **Web** (`apps/web`): status page, approve page, badge, and the API (`/api/status`, which also lists suspected attacker addresses, `/api/approvals`, `/api/tx-scan`, `/api/price`).
- **Guard** (`apps/guard`): the browser extension above.

## Evidence
Eight onchain alert transactions (alert and all-clear on Nov 20, Nov 27, Nov 30 and Dec 1), four of them through the OKX Gateway; the Dec 1 pair is the DNS drill. See "What is real" in the [README](https://github.com/syther069/hashfront/blob/main/README.md#what-is-real) and [`docs/evidence-dns-drill.md`](https://github.com/syther069/hashfront/blob/main/docs/evidence-dns-drill.md).

## Known limits
No external users yet. One watcher vantage point. The Guard protects only people who installed it. A registrar takeover is not tested live. Full list: "Honest limitations" in the [README](https://github.com/syther069/hashfront/blob/main/README.md#honest-limitations).

The full change history is in [`CHANGELOG.md`](https://github.com/syther069/hashfront/blob/main/CHANGELOG.md).
