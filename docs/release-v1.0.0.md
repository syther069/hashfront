# Hashfront v1.0.0

Frontend-hijack detection for DeFi on X Layer: onchain-approved releases (TapeOut), a verified copy on DeWEB, onchain alerts (TapeSend). Built during the Build X Series TapeOut Accelerate (Nov 18 to Dec 7, 2026).

**Attached file:** `hashfront-guard.zip`, the Hashfront Guard browser extension (Manifest V3). Unzip it, open `chrome://extensions` in Edge or Chrome, turn on Developer mode, choose "Load unpacked" and pick the folder. It protects `https://demo.hashfront.site` and reads the feed on `https://hashfront-status.vercel.app/api/status`. Limits: [`apps/guard/README.md`](../apps/guard/README.md).

## What is in it
- **Contracts:** `ReleaseGate` on X Layer, [`0xAF96CA14DB35420BF46b6Ab8feB513306B7D80F6`](https://www.oklink.com/xlayer/address/0xAF96CA14DB35420BF46b6Ab8feB513306B7D80F6), release v2 live, policy circuit #4 on processor #409.
- **CLI** (`packages/cli`): `init`, `preflight`, the release flow, `status`, `verify`.
- **Watcher** (`packages/watcher`): content, DNS, certificate, Certificate Transparency, registry and OnchainOS signals; Telegram and TapeSend alerts.
- **Web** (`apps/web`): status page, approve page, badge, and the API (`/api/status`, `/api/suspects`, `/api/approvals`, `/api/tx-scan`, `/api/price`).
- **Guard** (`apps/guard`): the browser extension above.

## Evidence
Six onchain alert transactions (Nov 20, Nov 30, Dec 1), four of them through the OKX Gateway, and a DNS drill. See "What is real" in the [README](../README.md) and [`docs/evidence-dns-drill.md`](evidence-dns-drill.md).

## Known limits
No external users yet. One watcher vantage point. The Guard protects only people who installed it. A registrar takeover is not tested live. Full list: "Honest limitations" in the README.

The full change history is in [`CHANGELOG.md`](../CHANGELOG.md).
