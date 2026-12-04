# Demo video script v4 (3 minutes at most)

The rules recommend no more than three minutes. Record at 1080p with the browser zoom at 110 % so small text stays readable. Speak slowly. Every claim on screen must be something the viewer can see.

**Words we do not use:** "first", "guaranteed", "audited", "safe", "catches every". Say "about a minute", not a number of seconds.

## Tabs to open before you start

1. https://hashfront.site/landing/ (5 s opener)
2. https://demo.hashfront.site (the protected site)
3. https://hashfront.site/status/
4. https://4-2-409.tapekit.org/ (load it once beforehand, the first load installs a service worker)
5. Telegram, the alert chat
6. The terminal with the watcher running (`scripts/run-watcher.ps1`), large font
7. OKLink on the gate: https://www.oklink.com/xlayer/address/0xAF96CA14DB35420BF46b6Ab8feB513306B7D80F6

## Pre-flight checklist (do all of it, on the day of recording)

- [ ] `https://hashfront.site/api/status` says `"status":"ok"` and `"site":"https://demo.hashfront.site"` (`npm run check:live` does this)
- [ ] No open alert on chain (the status page says "matches the approved release")
- [ ] The reporter balance can pay at least 10 alerts (it held about 0.0052 OKB on Dec 1; one alert costs about 0.0000043 OKB)
- [ ] The Guard is loaded (Edge or Chrome, "Load unpacked" from `apps/guard`) and its popup says "protected" on `demo.hashfront.site`
- [ ] Telegram is open on the alert chat
- [ ] The browser is at 110 % zoom
- [ ] Notifications are off (system and browser)
- [ ] Only one watcher alerts: disable the hosted watcher (GitHub > Actions > Hosted watcher > `...` > Disable workflow) while the PC watcher records, and enable it again afterwards. Otherwise one hijack sends two onchain alerts and two Telegram messages
- [ ] Rehearse twice on the same day, with the real deploys, and read the time of the second rehearsal's alert

## Shots

| Time | On screen | Voice-over |
|---|---|---|
| 0:00-0:05 | Tab 1, the landing page | "Hashfront: frontend-hijack detection for DeFi, on X Layer." |
| 0:05-0:20 | Headlines about frontend hijacks (the README problem table) | "Frontend hijacks drain DeFi users without touching a contract. Users see the same page and sign an approval to the attacker." |
| 0:20-0:45 | Tab 3 status page: live release, 3 of 3 approvals, the 32-row policy; tab 7 OKLink on the gate | "A release goes live only when the maintainers approve it on chain, under a policy circuit that is our own, number 4 on TapeOut." |
| 0:45-1:00 | Tab 6 terminal: the watcher printing MATCH | "The watcher compares every file the site serves with the approved bytes, every 30 seconds." |
| 1:00-1:20 | Deploy `deploy/hashswap-hijack`, then reload tab 2: the Swap approval now goes to `0xBAd0…0Bad` | "Now someone deploys a bad build to the protocol's host. It looks the same, but the approval goes to an attacker." |
| 1:20-1:50 | Terminal: MISMATCH twice, then the alert with an OKX order id; Telegram; the tx on OKLink | "The watcher sees it and alerts on the second check, about a minute after the deploy: on Telegram and on chain, through the OKX Gateway, with fixed text and no links." |
| 1:50-2:15 | Tab 2 with the Guard: the overlay, then Swap: the wallet signature is rejected with 4001 | "The Guard reads the same feed and blocks the signature in the browser, before the user signs." |
| 2:15-2:30 | Tab 3: open alert and the suspected attacker address; "Am I affected?" then "Revoke all risky" | "The status page names the address that appears only in the hijacked build, and a user can revoke risky approvals." |
| 2:30-2:40 | Tab 4 verified copy | "The verified copy comes from chain. The attacker cannot touch it." |
| 2:40-2:50 | A 10-second card: the Dec 1 DNS drill tx on OKLink, caption "DNS drill, Dec 1, real tx" (https://www.oklink.com/xlayer/tx/0x42948d088856d85bf485d59354a1dca828de5cee874a1b1e6e5cb09fd86d9f7f) | "On Dec 1 we changed our own domain's DNS, nameservers included. The watcher's DNS signal raised the alert on chain within about a minute. It was our own domain, not a registrar takeover." |
| 2:50-3:00 | The restore deploy, the all-clear on Telegram, then the end card | "One all-clear when it is fixed." |

**End card:** the three links (https://hashfront.site, the GitHub repo, the status page) and the line "Built on X Layer · TapeOut · DeWEB · TapeSend · OKX Onchain OS".

**Do not re-run the DNS drill.** The card uses the Dec 1 tx and says so.

## Recording the hijack live

Both deploys go to our own `hashswap-demo` Vercel project only. That project serves `demo.hashfront.site` too, because both domains are on it. Run from the repo root:

```powershell
cd ..\deploy\hashswap-hijack; vercel deploy --prod --yes; cd ..\..\hashfront   # hijack
cd ..\deploy\hashswap-demo;   vercel deploy --prod --yes; cd ..\..\hashfront   # restore
```

Each live run sends 2 onchain alerts (about 0.0000086 OKB from the reporter wallet). **This is a mainnet step: wait for the user's "go" before the hijack deploy.**

If you would rather not run it live, use the Nov 20 and Nov 30 recordings; every step has a timestamp and an OKLink link in [`evidence-hijack-rehearsal.md`](evidence-hijack-rehearsal.md) and [`evidence-okx-gateway-alert.md`](evidence-okx-gateway-alert.md).

## After recording

Upload the video (YouTube unlisted, or X), then link it at the top of the README (replace "video not recorded yet, link follows" in the first-screen row) and on the landing page.
