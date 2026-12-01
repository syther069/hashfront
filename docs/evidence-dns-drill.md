# Evidence: DNS drill on `swap.hashfront.site` (Dec 1, 2026)

A DNS-level change on a host we own, caught by the watcher and announced on chain through the OKX Onchain Gateway. Times are UTC. They come from the watcher log ([`docs/evidence/dns-drill-watch.jsonl`](evidence/dns-drill-watch.jsonl)) and the block timestamps.

The watcher was started with the OKX keys loaded, using `pwsh scripts/with-okx.ps1 pwsh scripts/run-watcher.ps1 -Site https://swap.hashfront.site/ … -StateDir .watcher-dns` (the other arguments are the chat id and log path; the keys are typed at hidden prompts and never logged). It ran against the live X Layer deployment (gate `0xAF96…80F6`, release v2). The `-StateDir` option keeps this watcher's alert state apart from the one watching `hashswap-demo.vercel.app`.

| UTC | What happened |
|---|---|
| 09:55:05 | Baseline recorded, content `MATCH`, DNS ok |
| 09:57:35 | Last check before the change (DNS `info`) |
| 09:58:05 | First DNS `alert` check: the CNAME `syther069.github.io` is seen by a resolver |
| 09:58:35 | Second alert check, so the incident is confirmed. Telegram `ok` |
| 09:58:41 | **DNS alert (kind 2) mined**, block 77350085: tx [`0x42948d08…d9f7f`](https://www.oklink.com/xlayer/tx/0x42948d088856d85bf485d59354a1dca828de5cee874a1b1e6e5cb09fd86d9f7f), `via okx-gateway+rpc`, OKX order `300d1abdcad25acbd9b331f011bd1991efc18724` |
| 09:58–10:05 | Content check still `MATCH`: the watcher's resolver still had the old record, so only the DNS signal saw the change |
| 10:05–10:28 | Content `UNREACHABLE` (GitHub had no certificate for the name yet) |
| 10:29:36 | DNS back to baseline, content `MATCH` |
| 10:30:36 | Clean checks done, so the watcher sends the all-clear |
| 10:30:41 | **All-clear (kind 3) mined**, block 77352005: tx [`0xc13936c1…2ccc`](https://www.oklink.com/xlayer/tx/0xc13936c1bf13de08bf8aa6de634874c458e60efbf4614df07915b56509492ccc), `via okx-gateway+rpc`, OKX order `2377db79701fcc13babb715f9a7f45bad487573a` |

**What the chain shows** (read with a read-only `getTransactionReceipt`):
- **Both transactions succeeded.**
- **Gas used:** 196,775 and 195,348.
- **Gas price:** 22,000,001 wei for both.
- **Cost:** 0.0000043291 OKB and 0.0000042977 OKB, together 0.0000086 OKB.

**Time to alert:** the change happened between the last clean check (09:57:35) and the first alert check (09:58:05), and the alert was mined at 09:58:41. So the time from the change to the onchain alert was **36 to 66 s**.

## What this run shows

- The DNS signal caught a repointed record while the content check still saw the old site, because the watcher's resolver had cached it.
- The alert went through the OKX Gateway (order ids above) and was mined within the same minute as the confirming check.
- The all-clear followed the clean checks after the record was restored.

## What this run does not show

- **Not a registrar takeover.** We changed the record ourselves in our own DNS panel. It simulates an attacker with DNS-panel access, nothing more.
- **The exact change time is only bounded** (between 09:57:35 and 09:58:05), which is why the time to alert is a range.
- **The content never reached `MISMATCH`**, because GitHub had no certificate for the name, so the hijack page was never served over HTTPS.
- **The drill ended unplanned.** It was left half done in another session and closed by the user (record deleted, GitHub Pages turned off, `gh-pages` branch removed). There is no video of it.
- **Certificate Transparency did not fire.**
- **Nameserver change and DNSSEC removal** were not exercised here; they are tested on recorded responses only.
