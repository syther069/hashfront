# Evidence: live hijacks, detected and announced on chain through the OKX Onchain Gateway

## Run 2: Nov 30, 2026: the alert goes through the OKX Gateway (N1)

The watcher was started with the OKX keys loaded, using `pwsh scripts/with-okx.ps1 pwsh scripts/run-watcher.ps1 -Site https://hashswap-demo.vercel.app/ -TelegramChat 6977270776 -Log .watcher/watch.jsonl`, and ran against the live X Layer deployment (gate `0xAF96…80F6`, release v2). Times are UTC. They come from the watcher log, the deploy commands and the block timestamps.

| Time | What happened |
|---|---|
| 13:10:08 | The watcher starts. Every check calls OKX: `dapp-scan`, `gas-price` and `token-balances-by-address` (`via okx-api` in the log, `okxMs` filled, about 170–410 ms per call) |
| 13:14:02–13:14:11 | The attacker build (`deploy/hashswap-hijack`, Swap approval pointed at `0xBAd0…0Bad`) is deployed to https://hashswap-demo.vercel.app/ |
| 13:14:38 | First check after the hijack: `MISMATCH` (`index.html: changed`, the approved bundle `assets/index-CxvcAB4J.js` missing). Suspect: `0xBAd0000000000000000000000000000000000Bad` |
| 13:15:08 | Second `MISMATCH` in a row, so the watcher confirms the incident and sends the alert |
| 13:15:16 | Alert mined (block 77275480): tx [`0x82b65f3a…`](https://www.oklink.com/xlayer/tx/0x82b65f3a619cbfa11fc8b7a9ebbd2dc304563cc26313f56132b0b243ec723a90), log `delivered 1, failed 0 via okx-gateway+rpc (OKX order b0e92c89cddaf622955895eee5f43f02a2a00dcd)`. Telegram `ok: true` |
| ~13:15:30 | `/api/status` returns `"status":"alert","alertOpen":true,"alertAt":"2026-11-30T13:15:16.000Z"` |
| 13:15:34–13:15:39 | The real v2 build is deployed again |
| 13:16:08 | Watcher back to `MATCH` |
| 13:17:08 | Third `MATCH` in a row, so the watcher sends the all-clear |
| 13:17:14 | All-clear mined (block 77275598): tx [`0xa6573209…`](https://www.oklink.com/xlayer/tx/0xa65732091811ae9089835a93d1765389b2cd1efc913fd6e81d20a0d6f6b5a138), log `delivered 1, failed 0 via okx-gateway+rpc (OKX order bf5891ee1fdd06914ccdc18009886b42b00f394f)`. Telegram `ok: true` |

**What the chain shows:**
- **Both transactions succeeded** (`status 1`).
- **Gas used:** 196,812 and 195,348.
- **Gas price:** 22,000,001 wei, which is the OKX Gateway's `normal` price that the watcher used.
- **Builder Code:** the alert's calldata ends with the ERC-8021 suffix carrying Builder Code `15ld85k6825od6yr` (`…31356c6438356b363832356f64367972 10 00 8021…`).
- **Cost:** both alerts together cost 0.0000086 OKB. The reporter balance went from 0.0052719 to 0.0052632 OKB.

**Time from the hijack going live to the onchain alert:** about 65 s (the deploy finished at 13:14:11; the alert was mined at 13:15:16). The 13:14:08 check ran just before the hijack went live, so detection waited for the next two checks.
- **Worst case by design:** about 70 s (up to 30 s before the first check, 30 s to the confirming check, then about 8 s to check and send).
- **Earlier runs:** 51 s (Nov 20) and 44 s (Nov 27).

**What this run does not show:**
- **False alarms or uptime:** it is one run, so it shows neither.
- **The Guard overlay and Telegram screenshots:** they were not captured in this run.
- **What the gateway path proves, and what it doesn't:** the watcher signs locally and broadcasts the same bytes through OKX and the RPC at once, so either path alone would have been enough. The OKX order ids show the gateway accepted the broadcast. They don't show which path reached the node first.

## Run 1: Nov 27, 2026, over the plain RPC

> **Correction (Nov 27):** an earlier version of this file said these alerts went through the OKX Onchain Gateway. The watcher log says otherwise: both TapeSend lines end in `via rpc`, and there is no OKX order id. The watcher was started without the OKX keys, so `sendTapeSend` used its plain RPC path. Run 2 above is the gateway proof.

A real hijack of the demo site, run on 2026-11-27 against the live X Layer deployment (gate `0xAF96…80F6`, release v2), with the watcher
running on a local machine and the screen recorded. Times are UTC, taken from the watcher log (`.watcher/watch.jsonl`) and the deploy commands.

| Time | What happened |
|---|---|
| 07:04:17 | The attacker version of the HashSwap demo (`deploy/hashswap-hijack`, router address changed to `0x0Ad…ad`) went live at https://hashswap-demo.vercel.app/ |
| 07:04:31 | First watcher check: `MISMATCH` (`index.html` changed, a bundle missing). Suspect address found: `0xBAd0000000000000000000000000000000000Bad` |
| 07:04:59 | The status server's own check (`/api/status`) shows `alert` and lists the suspect |
| 07:05:01 | Second check in a row: `MISMATCH`. Alert sent: Telegram ok, and TapeSend over the RPC path, tx `0xba9c1079a9a0513a7a96eb4b49db8c2cdf41325d30962daa441a29211bf2bc6a` (log: "delivered 1, failed 0 via rpc") |
| ~07:05:15 | The status page shows "Open alert: website does not match the approved release", the verified copy link and the suspect with an OKLink link |
| 07:05:44 | The real demo site was deployed again |
| 07:06:01 | Watcher back to `MATCH` |
| 07:07:01 | All clear sent: Telegram ok, TapeSend tx `0xf27133a0b3c6bc46ea552293c8df3727d721e7b798c4711c556da1fcaabd668c` (log: "via rpc") |

**Time from the hijack going live to the alert:** 44 s (the watcher checks every 30 s and alerts after two checks in a row, by design).

### What run 1 does and does not show

- It shows one complete detect, alert and recover cycle on the live deployment, with the alert and the all-clear delivered on chain over the RPC path. The OKX Gateway path is shown by Run 2.
- It is one run, so it says nothing about false alarms or uptime; the measured numbers are in `docs/metrics.md`.
- The Guard browser extension was loaded in the browser, but no Guard overlay was captured in this run (the demo page's own "Connect wallet" failed in that browser before a signing request). Guard's behaviour is covered by its own tests.
- The Telegram message was sent by the watcher; its delivery is the watcher's `ok: true`, not a screenshot.
- The screen recording is kept locally (`docs/evidence/e2-live-hijack.mp4`, 200 s, 14 MB) and is not committed.
