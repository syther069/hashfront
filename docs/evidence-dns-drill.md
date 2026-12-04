# Evidence: DNS drill on `swap.hashfront.site` (Dec 1, 2026)

A DNS-level change on a domain we own, caught by the watcher and announced on chain through the OKX Onchain Gateway.

**What changed, and what raised the alert.** The plan was to change one record: add a CNAME for `swap` pointing to GitHub Pages. During the drill we changed more than that ourselves: the nameservers, the A records and the CNAME. The alert was raised by the **nameserver change**, not by the CNAME. The watcher log shows the order: the first DNS difference was an A record (09:57:35, level `info`), the nameserver change came next (09:58:05, level `alert`: resolver 8.8.8.8 answered `ns53/ns54.domaincontrol.com` while 1.1.1.1 still answered `ns1/ns2.vercel-dns.com`), and the CNAME showed up only at 09:59:05, after the alert had gone out. An earlier version of this file said the 09:58:05 check saw the CNAME; the log does not show that. Times are UTC. They come from the watcher log ([`docs/evidence/dns-drill-watch.jsonl`](evidence/dns-drill-watch.jsonl)) and the block timestamps.

The watcher was started with the OKX keys loaded, using `pwsh scripts/with-okx.ps1 pwsh scripts/run-watcher.ps1 -Site https://swap.hashfront.site/ … -StateDir .watcher-dns` (the other arguments are the chat id and log path; the keys are typed at hidden prompts and never logged). It ran against the live X Layer deployment (gate `0xAF96…80F6`, release v2). The `-StateDir` option keeps this watcher's alert state apart from the one watching `hashswap-demo.vercel.app`.

| UTC | What happened |
|---|---|
| 09:55:05 | Baseline recorded, content `MATCH`, DNS ok |
| 09:57:35 | First DNS difference: an A record network gone (level `info`, no alert) |
| 09:58:05 | First DNS `alert` check: a **nameserver change** (8.8.8.8 answers `ns53/ns54.domaincontrol.com`, 1.1.1.1 answers the Vercel nameservers). No CNAME yet |
| 09:58:35 | Second alert check (same nameserver change), so the incident is confirmed. Telegram `ok` |
| 09:58:41 | **DNS alert (kind 2) mined**, block 77350085: tx [`0x42948d08…d9f7f`](https://www.oklink.com/xlayer/tx/0x42948d088856d85bf485d59354a1dca828de5cee874a1b1e6e5cb09fd86d9f7f), `via okx-gateway+rpc`, OKX order `300d1abdcad25acbd9b331f011bd1991efc18724` |
| 09:59:05 | The CNAME `syther069.github.io` is seen for the first time. The DNS incident is already open, so no second alert (by design) |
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

**Time to alert:** the nameserver change first showed up between 09:57:35 and 09:58:05, and the alert was mined at 09:58:41: **36 to 66 s** from that change to the onchain alert. The first DNS difference of any kind (the A record) showed up between 09:57:05 and 09:57:35, so counted from there it was **66 to 96 s**. We have no time to alert for the CNAME on its own: it appeared after the alert.

## What this run shows

- The DNS signal caught a nameserver change on our own domain while the content check still saw the old site, because the watcher's resolver had cached it.
- The two public resolvers disagreed for a while (one saw the new nameservers, one the old). The watcher treats a disagreement as a change, which is why it alerted that early.
- The alert went through the OKX Gateway (order ids above) and was mined within the same minute as the confirming check.
- The all-clear followed the clean checks after the record was restored.

## What this run does not show

- **Not a registrar takeover.** We made the changes ourselves, with our own access. It simulates an attacker with that access, nothing more.
- **Not a clean single-record test.** Three kinds of record changed at once, against the plan. This run does not show that a CNAME change alone raises an alert; that is still tested on recorded responses only.
- **The exact change time is only bounded** (one check every 30 s), which is why the time to alert is a range. We did not write down the minute of each change.
- **The content never reached `MISMATCH`**, because GitHub had no certificate for the name, so the hijack page was never served over HTTPS.
- **The drill ended unplanned.** It was left half done in another session and closed by the user (record deleted, GitHub Pages turned off, `gh-pages` branch removed). There is no video of it.
- **Certificate Transparency did not fire.**
- **The nameserver change was not planned** and was seen by one of the two resolvers only, in three checks (09:58:05, 09:58:35, 10:02:05). It is one live data point, not a tested scenario.
- **DNSSEC removal** was not exercised here; it is tested on recorded responses only.
