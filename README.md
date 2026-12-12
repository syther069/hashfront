# Hashfront

[![CI](https://github.com/syther069/hashfront/actions/workflows/ci.yml/badge.svg)](https://github.com/syther069/hashfront/actions/workflows/ci.yml) [![Live on X Layer mainnet](https://img.shields.io/badge/X%20Layer-live%20on%20mainnet-1f6feb)](https://www.oklink.com/xlayer/address/0xAF96CA14DB35420BF46b6Ab8feB513306B7D80F6) [![Contract verified on OKLink](https://img.shields.io/badge/OKLink-contract%20verified-2ea043)](https://www.oklink.com/xlayer/address/0xAF96CA14DB35420BF46b6Ab8feB513306B7D80F6/contract) [![Circuit #4, processor #409](https://img.shields.io/badge/circuit-%234%20%C2%B7%20processor%20%23409-555)](https://www.oklink.com/xlayer/address/0x39E44DbA62811E87fDe122CA4d6c082568a384D0) [![For judges: 3-minute walkthrough](https://img.shields.io/badge/judges-3--minute%20walkthrough-2ea043)](JUDGES.md) · MIT · Built for X Layer TapeOut Accelerate (Build X Series) · [@hashfront_site](https://x.com/hashfront_site)

**Frontend integrity for DeFi: when the site users open stops matching the release its maintainers approved (a taken-over host or domain serving a changed app), Hashfront catches it in about a minute, warns users on Telegram and on chain, and keeps a copy of the approved app that the attacker cannot touch.**

**[For judges: the 3-minute walkthrough](JUDGES.md)** · **Demo video (3 min): link follows once recorded** · **[Live site](https://hashfront.site)** · **[Status page](https://hashfront.site/status/)** · **[Verified copy](https://4-2-409.tapekit.org/)** · **[Business model](BUSINESS.md)**

Every frontend release is approved by maintainers through a **TapeOut policy circuit on X Layer**. It is stored byte for byte on **DeWEB**, and a watcher compares the normal website with that onchain release around the clock. When the two differ, alerts go out over **TapeSend** (on chain) and Telegram, and users open the verified copy instead.

## At a glance

| | Measured on X Layer mainnet |
|---|---|
| Hijack to onchain alert | **about a minute**: 51 s in the [rehearsal](docs/evidence-hijack-rehearsal.md), 44 s and 65 s in the [live runs](docs/evidence-okx-gateway-alert.md); about 70 s at worst, because the watcher checks every 30 s and confirms on a second check |
| Domain change to onchain alert | 36 to 66 s after a nameserver change on our own domain ([DNS drill](docs/evidence-dns-drill.md)) |
| Watching | 8 h, 960 checks, 100 % schedule uptime, one declared drill, 0 alerts outside it ([`docs/metrics.md`](docs/metrics.md)); one run is too little to claim a false-alarm rate |
| Onchain alerts sent | 8 (alert and all-clear on Nov 20, 27, 30 and Dec 1), 4 of them through the OKX Onchain Gateway |
| Our own TapeOut circuit | #4 on processor #409, evaluated by the gate before every release |
| Without OKX | detection still works: every OKX call has a fallback |

The minute is for a **changed website**. Certificate and registry changes (new certificate, nameservers, DNSSEC) are polled about every 10 minutes, so those alerts can take that long; DNS changes are checked on every pass.

## For judges

[`JUDGES.md`](JUDGES.md) walks through Hashfront in 3 minutes: what to open, what you should see, every mainnet address and alert transaction, a 30-second CLI check with no keys, and each hackathon requirement and judging criterion mapped to where it is met. The [submission form answers](#submission-form-answers) are below.

## The problem, with numbers

An attacker doesn't need to touch the contracts. They take over the domain at the registrar or DNS host, or the hosting account, and serve an identical-looking app that asks the wallet for an unlimited approval to their address.

| When | What happened | Loss | Source |
|---|---|---|---|
| Oct 30-31, 2026 | Name.com registrar hijack: 12 DeFi sites taken over at once and sent to a drainer (Name.com later confirmed 15 domains) | about $138K | [The Block](https://theblock.co/news/defi/2026-10-31-hackers-hijack-a-dozen-defi-websites-all-registered-with-name-com-and-steal-about-138000-432251), [Crypto Briefing](https://cryptobriefing.com/name-com-restores-hijacked-defi-domains/), [Forklog](https://forklog.com/en/news/hackers-hijack-domains-of-15-defi-projects) |
| Nov 21-22, 2025 | Aerodrome and Velodrome domains hijacked; one preliminary report says DNSSEC was removed | one report: about $700K | [The Block](https://www.theblock.co/news/ecosystems/2025-11-22-top-dexs-aerodrome-velodrome-hit-with-front-end-compromise-urge-users-to-avoid-main-domains-380037), [Blockaid](https://www.blockaid.io/blog/how-blockaids-customer-data-network-contained-the-aerodrome-dns-attack) |
| Feb 16-23, 2026 | Five DeFi frontends compromised in one week (OpenEden, Curvance, Smithii, Avantis, Nerochain); OpenEden's domain was moved between registrars | not totalled | [Blockaid](https://blockaid.io/blog/frontend-hijacking-and-the-web2-attack-surface-threatening-web3-protocols) |
| earlier | eth.limo hijack through a social-engineering breach at EasyDNS | n/a | [The Block](https://www.theblock.co/amp/post/398005/easydns-accepts-responsibility-for-eth-limo-hijack-its-first-social-engineering-breach-in-28-years) |

Figures are as the sources report them; the root causes are still partly unsettled in the press (for the Aerodrome case the DNSSEC detail comes from one preliminary account, and the $700K from one report). We state what they say and no more.

Users can't see the difference, and teams usually find out from their users.

## What Hashfront does

Hashfront closes four gaps:

1. **Know:** a watcher compares every file the normal site serves with the release approved on chain. It also watches DNS, the TLS certificate, the registry (nameservers, transfer locks, DNSSEC through RDAP and DoH) and the OnchainOS phishing scan. Certificate Transparency (a new certificate for the domain) only works on a domain you own. On our own domain `hashfront.site` CT works normally (no CT alert has fired yet). In our earlier runs on `hashswap-demo.vercel.app` it was unavailable in 72 % (8 h) and 82 % (2 h) of checks. The cause was not a rate limit: CertSpotter refuses to search `vercel.app` (`not_allowed_by_plan`, a zone that is not publicly registrable). The watcher now asks for the watched host instead, so CT answers, but it can't see a hijack there: the host runs on Vercel's shared `*.vercel.app` certificate. The watcher also sends `CERTSPOTTER_API_KEY` when it is set, and skips CertSpotter for 30 min after a real rate limit ([`docs/metrics.md`](docs/metrics.md)).
2. **Warn:** one alert per incident on Telegram and as an onchain TapeSend message. The text is fixed in the contract and has no links, so a stolen alert key can't send anyone to a phishing page. The status page and the embeddable badge turn red, and the team gets the **suspected attacker addresses**: addresses that appear in the served files and in none of the approved release's files (best-effort triage).
3. **Stop the signature:** the [Hashfront Guard](apps/guard) browser extension reads the same status feed (`/api/status`) and blocks wallet signatures on the hijacked page, before the user signs. It also checks the page itself: every script and stylesheet the page loads must be a file of the approved release, so a host that shows the checkers a clean page is still caught in the user's browser. It only protects people who installed it; the feed is also what a wallet could read.
4. **Recover:** during a hijack, users open the pinned verified link and get the exact approved bytes from chain (DeWEB). "Am I affected?" lists their X Layer approvals, ranks the attacker's address first, and **Revoke all risky** removes them in one wallet confirmation when the wallet supports EIP-5792, or one by one when it does not.

## How it works

```mermaid
flowchart LR
  subgraph Release["Release (once per version)"]
    CI["CI: hashfront manifest + propose"] --> Gate
    M["2 of 3 maintainers approve<br/>(approve page or CLI)"] --> Gate
    Gate["ReleaseGate (X Layer)"] -->|"policy bits"| Circuit["TapeOut policy circuit<br/>22 NAND gates"]
    Circuit -->|"allow"| Gate
    Gate -->|"verified chunks"| DeWEB["DeWEB SiteRegistry<br/>https://4-2-409.tapekit.org"]
  end
  subgraph Watch["Watch (every 30 s)"]
    Site["normal website"] --> Watcher["hashfront-watch"]
    DeWEB -.->|"approved hashes"| Watcher
    DNS["DNS / TLS / OnchainOS dapp-scan"] --> Watcher
    CT["Certificate Transparency<br/>(CertSpotter, crt.sh)"] --> Watcher
    RDAP["Registry: RDAP + DNSSEC (DoH)"] --> Watcher
    Watcher -->|"MISMATCH x2"| Alert["ReleaseGate.alert(): TapeSend + Telegram<br/>(live on mainnet through the<br/>OKX Gateway, Nov 30)"]
    Watcher -->|"changed files"| Suspects["suspected attacker addresses"]
    Alert --> Status["status page + badge: ALERT"]
  end
  subgraph Users["Users"]
    API["/api/status, /api/approvals<br/>(Vercel Functions, compare site with chain)"]
    DeWEB -.->|"approved bytes"| API
    API --> Guard["Hashfront Guard extension:<br/>blocks signatures on the hijacked page"]
    API --> Status
    Suspects --> Status
    Status --> Revoke["Am I affected? + Revoke all risky<br/>(OKX approvals API)"]
  end
```

- **Release policy, enforced by a circuit on X Layer.** `allow = NOT frozen AND ((timelock passed AND 2 of 3 approved) OR 3 of 3 approved)`. The gate passes 5 input bits to the TapeOut processor and only activates a release if the circuit returns 1. The status page reads the stored netlist, evaluates all 32 rows in the browser, and cross-checks them against the gate.
- **Every byte is approved.** The manifest has one Merkle leaf per 24 KB chunk, binding path, content type, file hash, index and chunk hash. The gate recomputes `sha256(chunk)` on chain, so a leaked CI key can't upload anything the maintainers didn't approve.
- **The gate owns the site.** The policy circuit's NFT, and with it the DeWEB container, is held by `ReleaseGate`. Only an approved, activated release can change what the verified link serves.
- **Alerts come from the protocol's own identity.** `alert()` sends a TapeSend message from the site container. It also records `lastAlert`, so pages can show an open alert without scanning logs.

## TapeOut on X Layer mainnet

| | |
|---|---|
| **Status page** | https://hashfront.site/status/: live release, open alerts, and the full release policy, all read from chain in your browser |
| **Verified copy** (pin this) | https://4-2-409.tapekit.org/: HashSwap v1 served from chain by DeWEB; no server can change it |
| **Protected demo site** | https://demo.hashfront.site: "HashSwap", the normal website the watcher checks (release v2 live) |
| **ReleaseGate** | [`0xAF96CA14DB35420BF46b6Ab8feB513306B7D80F6`](https://www.oklink.com/xlayer/address/0xAF96CA14DB35420BF46b6Ab8feB513306B7D80F6) · [source verified on OKLink](https://www.oklink.com/xlayer/address/0xAF96CA14DB35420BF46b6Ab8feB513306B7D80F6/contract) |
| **Policy circuit** | #4 on TapeOut processor #409 (`0x39E4…84D0`), held by the gate |
| **Site container** | `0x5D96417d287f6F10979b63b80504926DE4CE92bA`, name `4.2.409.tape` |

### Where TapeOut is used

| Feature | TapeOut piece | Contract / ID (X Layer) | What breaks without it |
|---|---|---|---|
| A release goes live only under the policy | Policy circuit (TAP-02 netlist), evaluated by the processor | circuit #4 on processor #409 `0x39E4…84D0` | The rule would be contract code, not stored data that the status page and other projects run as is |
| The approved release, byte for byte | DeWEB SiteRegistry (TAP-10), written only by the gate | container `0x5D96…92bA` in registry `0xd6EF…ADB6` | The watcher has nothing trustworthy to compare with |
| The verified copy users open during a hijack | DeWEB gateway, canonical name | `4.2.409.tape` → https://4-2-409.tapekit.org/ | No safe place to send users |
| The onchain alert and all-clear | TapeSend (TAP-10 hub), sent as the site's own container with fixed text | hub `0xe61A…25ee` | Only Telegram: no public onchain record of the alert |
| Alerts in another project's inbox | TapeSend endpoint ids; up to 8 inboxes per alert, about 100k extra gas each (fork-measured) | `--tapesend-to self,<endpoint id>`; the status page computes the id from a container address | Other TapeOut projects would have to poll our status page |
| Who may change the site | The circuit NFT (one token: policy + container + TapeSend identity) | held by ReleaseGate `0xAF96…80F6` | The site owner key could bypass the gate |

Not TapeOut, but X Layer: the Builder Code `15ld85k6825od6yr` (ERC-8021) on our transactions, and the OKX Onchain OS APIs (see "Built on OKX Onchain OS").

TapeSend is an onchain record delivered to subscribed TapeSend identities. It is not a push to every user: reading an inbox needs your own DeWEB container.

## Why a TapeOut circuit, not just a Safe

- **The policy is inspectable data, not code you have to trust.** The 22-gate netlist is stored on chain, and the status page reads it and evaluates all 32 rows in your browser against the gate. Anyone can run `eval(4, bits)` from any address ([`circuits/README.md`](circuits/README.md), fork-tested in `contracts/test/fork/PolicyReuse.t.sol`).
- **The policy is reusable.** Any contract can evaluate circuit #4 with no TapeOut fee or permission (gas only). On a fork, a second gate shipped a release under #4's rule; its alerts and migration need its own circuit token, so `hashfront init` tapes out a byte-identical copy per project and checks all 32 inputs before it spends anything else.
- **One small circuit decides it.** Freeze, timelock and the 3-of-3 hotfix path are 5 inputs to one function, instead of flags spread across a contract.
- **It is the same token as the site.** The circuit NFT the gate holds also owns the DeWEB container, so the policy that allows a release is the only thing that can change the verified copy.
- **What it is not:** the same rule could be written in Solidity. The circuit adds no power Solidity lacks. What it adds is that the rule is public, stored data that the gate, the status page and other projects all run as is. The deployed gate can't swap its policy (`policyId` is immutable); the v2 design that separates the two is in [`circuits/README.md`](circuits/README.md).

## What is real

| Claim | Proof | Reproduce |
|---|---|---|
| Our own policy circuit is on X Layer | circuit #4 on processor #409 [`0x39E4…84D0`](https://www.oklink.com/xlayer/address/0x39E44DbA62811E87fDe122CA4d6c082568a384D0), held by the gate | `node packages/cli/src/main.ts status --gate 0xAF96CA14DB35420BF46b6Ab8feB513306B7D80F6`; [truth table](circuits/out/truth-table.md) |
| Release v2 is live, 3 of 3 approvals, 600 s timelock | the same `status` output, and the [gate](https://www.oklink.com/xlayer/address/0xAF96CA14DB35420BF46b6Ab8feB513306B7D80F6) | same command; or open https://hashfront.site/api/status |
| 8 onchain alert transactions | Nov 20 [alert](https://www.oklink.com/xlayer/tx/0xc9d874f5aa9fbf15640f2ff02987172fdc776782e5f9c3b3f6b326286296740b) and [all-clear](https://www.oklink.com/xlayer/tx/0xe40bbd201b7757eee89080e30a53a670be6cbedb2d6e32c5bbfe086ad5939cb4); Nov 27 [alert](https://www.oklink.com/xlayer/tx/0xba9c1079a9a0513a7a96eb4b49db8c2cdf41325d30962daa441a29211bf2bc6a) and [all-clear](https://www.oklink.com/xlayer/tx/0xf27133a0b3c6bc46ea552293c8df3727d721e7b798c4711c556da1fcaabd668c); Nov 30 [alert](https://www.oklink.com/xlayer/tx/0x82b65f3a619cbfa11fc8b7a9ebbd2dc304563cc26313f56132b0b243ec723a90) and [all-clear](https://www.oklink.com/xlayer/tx/0xa65732091811ae9089835a93d1765389b2cd1efc913fd6e81d20a0d6f6b5a138); Dec 1 [alert](https://www.oklink.com/xlayer/tx/0x42948d088856d85bf485d59354a1dca828de5cee874a1b1e6e5cb09fd86d9f7f) and [all-clear](https://www.oklink.com/xlayer/tx/0xc13936c1bf13de08bf8aa6de634874c458e60efbf4614df07915b56509492ccc) | open each tx; logs in [`docs/evidence-hijack-rehearsal.md`](docs/evidence-hijack-rehearsal.md), [`docs/evidence-okx-gateway-alert.md`](docs/evidence-okx-gateway-alert.md), [`docs/evidence-dns-drill.md`](docs/evidence-dns-drill.md) |
| Two alerts went through the OKX Gateway on Nov 30 and two on Dec 1 | OKX order ids in the Nov 30 and Dec 1 logs (`via okx-gateway+rpc`) | read the evidence docs above |
| The Guard blocks signing on a hijacked page | e2e test "open alert: overlay, and eth_sendTransaction is rejected with 4001 while reads still work" | `npm run build -w apps/demo-dapp && npm run build:hijack -w apps/demo-dapp && npm run test:e2e -w apps/guard` |
| The Guard's feed names the site the Guard protects (otherwise it never blocks) | `/api/status` reports `https://demo.hashfront.site`, from a feed on another domain | `npm run check:live` |
| 8 h of watching, 960 checks, 0 alerts outside the declared drill | [`docs/metrics.md`](docs/metrics.md) | read the file; the log tool is `scripts/metrics-report.ts` |
| A DNS change was caught on mainnet | [`docs/evidence-dns-drill.md`](docs/evidence-dns-drill.md) and the raw log [`docs/evidence/dns-drill-watch.jsonl`](docs/evidence/dns-drill-watch.jsonl) | open the doc; the limits are listed in it |
| 300 unit tests, 41 Foundry tests without the fork tests | CI on `main` | `npm test`; `cd contracts && forge test --no-match-path "test/fork/*"` |

## Proof: hijack rehearsal on mainnet (Nov 20, 2026)

We "hijacked" our own demo site. The copy looked the same, but the Swap approval went to `0xBAd0…0Bad`. Full timeline: [`docs/evidence-hijack-rehearsal.md`](docs/evidence-hijack-rehearsal.md).

| UTC | |
|---|---|
| 09:49:32 | hijacked build deployed to `hashswap-demo.vercel.app` |
| 09:49:53 | watcher: **MISMATCH** (21 s); `index.html` changed, approved bundle missing |
| 09:50:23 | alert confirmed on a second check: Telegram + TapeSend [`0xc9d874f5…`](https://www.oklink.com/xlayer/tx/0xc9d874f5aa9fbf15640f2ff02987172fdc776782e5f9c3b3f6b326286296740b) |
| 09:50:40 | status page: "Open alert: website mismatch"; badge: ALERT; verified copy still served the real router `0xA1DA…` |
| 09:51:30 | real build restored, no duplicate alerts in between |
| 09:52:53 | all-clear after 3 clean checks: Telegram + TapeSend [`0xe40bbd20…`](https://www.oklink.com/xlayer/tx/0xe40bbd201b7757eee89080e30a53a670be6cbedb2d6e32c5bbfe086ad5939cb4) |

Both alerts together cost 0.0000092 OKB.

**With a real wallet** ([`docs/evidence-wallet-pass.md`](docs/evidence-wallet-pass.md)): a maintainer approved release v2 from OKX Wallet on the approve page. That transaction is [`0x1024923a…`](https://www.oklink.com/xlayer/tx/0x1024923ab8854aa45dcc44e10a7c56c2a5b1de77f7c868bacf9e9b576179df1b) and carries Builder Code `15ld85k6825od6yr`. A user then sent a swap approval from the verified DeWEB copy: [`0xf8bbeef5…`](https://www.oklink.com/xlayer/tx/0xf8bbeef560e447e0806ebec63db293631078cb0862c930e80ef630f5da367d97).

## Built on OKX Onchain OS

Hashfront uses OKX's APIs on X Layer for the parts where a hijack hurts most. Details and live results: [`docs/evidence-okx-api.md`](docs/evidence-okx-api.md).

| | OKX API | What it does for users |
|---|---|---|
| **Am I affected?** | Security: approvals | During an alert, users paste their address and see every X Layer token approval. The ones not to the protocol's contracts are flagged (plain wallet, unlisted, or flagged by OKX), with a one-click revoke |
| **Approve with a second opinion** | Security: transaction scan | A maintainer sees OKX's pre-execution scan of the exact `approve` transaction before signing; a warning must be acknowledged |
| **Alerts that get through** | Onchain Gateway: simulate, gas price, broadcast, orders | The alert path simulates with OKX, prices with the gateway, and broadcasts the same signed bytes through OKX and the RPC (so never a double alert). **Proven live on mainnet (Nov 30):** a hijack of the demo site was announced on chain through the gateway: alert tx [`0x82b65f3a…`](https://www.oklink.com/xlayer/tx/0x82b65f3a619cbfa11fc8b7a9ebbd2dc304563cc26313f56132b0b243ec723a90) (OKX order `b0e92c89…`) and all-clear [`0xa6573209…`](https://www.oklink.com/xlayer/tx/0xa65732091811ae9089835a93d1765389b2cd1efc913fd6e81d20a0d6f6b5a138) (OKX order `bf5891ee…`), both priced with the gateway's gas price and carrying the Builder Code ([evidence](docs/evidence-okx-gateway-alert.md), [runbook](docs/RUNBOOK-hijack-e2.md)) |
| **Never out of gas** | Balance + Gateway gas price | The watcher warns the team before the reporter wallet can't pay for 3 alerts |
| **Phishing signal anywhere** | Security: dapp-scan | The domain blacklist check runs over REST, so it also works in GitHub Actions |
| **Costs in dollars** | Market: price | Fees on the status page, the approve page and `hashfront init` show OKB and USD |

Keys stay server side (Vercel encrypted env, GitHub secrets, or a hidden prompt), never in the browser. Every OKX call has a fallback, so an OKX outage never stops detection or alerts.

## Users and business model

- **Users:** a DeFi protocol team and the people who use its frontend. No interviews were completed and there are no external users yet; the problem evidence is the public incident reports above.
- **Payer:** the protocol. Its users are protected for free.
- **How it earns:** the software is free to self-host. The paid plans are an always-on watcher that we run for the protocol, because servers, API quota, alert gas and on-call cost money for every protocol.

| Plan | Price (est.) | Who runs the watcher |
|---|---|---|
| **Free** | $0 | the team, on its own machine or GitHub Actions |
| **Hosted** | $99 per month | we do, on a dedicated cloud instance, restarted if it stops, alert gas topped up |
| **Protected** | $299 per month | we do, on two instances (second region planned), with incident review |

Want a free pilot or a hosted watcher for your protocol? DM [@hashfront_site](https://x.com/hashfront_site) on X or email [sytherrhere12@gmail.com](mailto:sytherrhere12@gmail.com).

How we reach teams, why they pay and keep using it, and the cost of a hosted watcher: [`BUSINESS.md`](BUSINESS.md). Prices are a hypothesis, not validated by paying customers.

## Submission form answers

| Field | Answer |
|---|---|
| Processor contract address | `0x39E44DbA62811E87fDe122CA4d6c082568a384D0` |
| Circuit ID | 4 |
| Access link | https://hashfront.site |
| TapeOut features used | circuit, DeWEB, TapeSend and the circuit NFT; see [Where TapeOut is used](#where-tapeout-is-used) |
| Target users | DeFi protocol teams and the people who use their frontends |
| Users so far | no external users yet, and no interviews were completed |
| Revenue model | free: the team runs the watcher itself; paid: we run an always-on watcher on a dedicated cloud instance for the protocol (Hosted, about $99 per month) or two instances (Protected, about $299 per month, second region planned). Estimates, not validated; see [`BUSINESS.md`](BUSINESS.md) |
| How we reach them | X Layer and TapeOut builders first (free to self-host), X Layer DeFi teams from public lists, teams hit by past hijacks, the "Protected by Hashfront" badge on protected sites, and wallets that read the public status feed |
| Why they pay and keep using it | one avoided hijack is worth years of the paid plan; every release goes through the gate; the value is a watcher that never stops, which is what the paid plans run |
| New work during the event | all of it: the repository was started on Nov 18, 2026 |

## Alternatives vs Hashfront

| | Detects a hijack | Warns users | Gives a safe copy | Gap |
|---|---|---|---|---|
| **Blockaid** | at the wallet, per transaction | in the wallet | no | after the fact; the user must already use a protected wallet |
| **DNSspy, CertSpotter, Cloudflare notifications** | DNS or certificate changes only | the site owner only | no | no content check, no users, no safe copy |
| **Autark** (multisig, ENS/IPFS releases) | no watcher | no | yes (IPFS) | nobody compares the live site with the release |
| **IPFS CID verification** | only if the user checks | no | yes | users never check |
| **Hashfront** | content, DNS, certificate, phishing scan | Telegram and onchain TapeSend | yes, from chain (DeWEB) | detect, warn and recover in one flow |

## Roadmap

1. **Free pilots for X Layer protocols**, only with their permission, with the results published together.
2. **A watcher tuned to each product:** a DEX, a lending market and a bridge have different pages and risks; checks and alerts adapt to each category, built with the teams.
3. **Lower watcher costs, with grant support**, so more teams can afford an always-on watch.
4. **Shaped by the TapeOut team:** we fix and improve Hashfront with the TapeOut and X Layer teams' feedback first.

Also next: the Guard on the Chrome Web Store, a second vantage point, and wallets reading the public status feed.

## Honest limitations

- **Content-integrity monitoring is not new.** What is new here is the combination: an onchain release policy, a verified fallback copy on DeWEB, an onchain alert, and the attacker's addresses named from the approved bytes.
- **Two live demos on mainnet, neither is a registrar takeover.** A hosting compromise (a bad build on `hashswap-demo.vercel.app`, Nov 20, 27 and 30) and a DNS drill on `swap.hashfront.site` (Dec 1: we changed our own domain's nameservers, A records and a CNAME; the nameserver change raised the alert, mined 36 to 66 s after it showed up; see [`docs/evidence-dns-drill.md`](docs/evidence-dns-drill.md)). A registrar takeover, a CNAME change on its own and DNSSEC removal are tested on recorded responses only.
- **Address extraction is best-effort triage.** Addresses that are obfuscated or fetched at runtime are missed.
- **A user-side guard protects only users who installed it.** It is a reference for wallets to read the same feed.
- **The hosted watcher is not continuous.** During judging it runs on GitHub Actions ([`watcher.yml`](.github/workflows/watcher.yml)) in runs of about 5 h 40 min; each run starts the next one, and a schedule twice an hour is the fallback. Between two runs there is a gap of a minute or two, longer if GitHub delays a run (from Dec 2 to Dec 4 the old 6-hourly schedule alone left gaps of 11 and 26 hours, which is why it changed). The [run list](https://github.com/syther069/hashfront/actions/workflows/watcher.yml) shows the real coverage. Onchain alerts are on since Dec 2 (`WATCHER_MAINNET_ALERTS`).
- **One vantage point.** The watcher sees what its own network sees. A hijacker who serves the real page to the watcher is caught by the DNS and certificate signals when the hijack is at the DNS level; otherwise only in the browser of Guard users, whose page is checked file by file against the release.
- **One onchain alert text covers several causes.** A new certificate, a registry change and a DNS change all open the same incident and send alert kind 2, whose fixed onchain text says "domain records changed". The team's Telegram notice names the real cause. The text lives in the deployed gate and cannot change without a redeploy.
- **No automatic pause.** A guardian pause (the watcher pausing the protocol's own contract on an incident) was prototyped on a fork and removed, because one false positive pausing a live protocol is a liability. Hashfront warns users and blocks signing in the Guard; it never touches the protocol's contracts.
- **Batch revoke may ask for an EIP-7702 upgrade.** Tested with a real OKX Wallet on X Layer: it revoked two approvals in one confirmation, but only after the wallet asked to upgrade the account with EIP-7702 (with its own risk warning). The page says so, and the per-row Revoke button sends a plain approval of 0 with no upgrade. See [`docs/evidence-batch-revoke-okx-wallet.md`](docs/evidence-batch-revoke-okx-wallet.md).
- **Pricing is a hypothesis.** It is not validated by paying customers; see [`BUSINESS.md`](BUSINESS.md).

## Security model and limits

- **What a stolen key can do:**
  - **Uploader (CI):** it can only stage bytes the maintainers approved.
  - **Reporter (watcher):** it can raise a false alarm or a false all-clear, never send users anywhere. A stolen reporter key can raise a warning banner, never block signing on a matching site: the Guard blocks only when the status server sees a mismatch now, or its own check of the page fails.
  - **One maintainer:** it can freeze or cancel, but not ship a release alone.
- **Feed domain:** The feed must live on a different registrable domain than the protected site, so a registrar takeover can't fake both. The Guard refuses a config entry that breaks this (`siteFor` in `apps/guard/lib.js`, unit-tested).
- **Rotation:** two maintainers can replace the third, the uploader or the reporter. All three can migrate the site to a new gate.
- **Rate limit:** `/api/approvals` and `/api/tx-scan` are limited to 30 requests a minute per IP (`RATE_LIMIT_PER_MIN`; the IP comes from Vercel's `x-real-ip` header). The count is held per server instance, so it stops a single script, not a distributed one. A Vercel Firewall rule can add a global limit (`docs/internal/PLAN-f11.md` §5).
- **What the watcher can't do:** it sees one vantage point and needs the release manifests. "No open alert" means no alert was reported; it is not a live check, and a stopped watcher looks the same. A Cloudflare-modified page is reported as `CDN_MODIFIED` to the team and never shown as safe.
- **Trust assumptions:** TapeOut and DeWEB contracts are upgradeable by their operators, and the verified link depends on the tapekit.org gateway (or any TapeKit-compatible client) to render.

## Run it yourself

1. Open the [status page](https://hashfront.site/status/): live release, open alerts and the release policy, read from X Layer in your browser.
2. Open the [verified copy](https://4-2-409.tapekit.org/): the approved app, served from chain by DeWEB.
3. On the status page, paste any address into "Am I affected?" to see its token approvals.
4. Check the live gate from a terminal, no keys needed:
   ```bash
   npm ci
   node packages/cli/src/main.ts status --gate 0xAF96CA14DB35420BF46b6Ab8feB513306B7D80F6
   ```
5. Open two alert transactions on OKLink: the [Dec 1 DNS alert](https://www.oklink.com/xlayer/tx/0x42948d088856d85bf485d59354a1dca828de5cee874a1b1e6e5cb09fd86d9f7f) and the [Nov 30 hijack alert](https://www.oklink.com/xlayer/tx/0x82b65f3a619cbfa11fc8b7a9ebbd2dc304563cc26313f56132b0b243ec723a90).

Run the tests and the CLI locally:

```bash
npm install
npm run typecheck && npm test                  # TypeScript and unit tests (circuits, CLI, watcher, web)
cd contracts && forge test                     # unit, fuzz and compatibility tests, plus read-only X Layer fork tests
```

Check the live deployment, with no keys needed:

```bash
node packages/cli/src/main.ts status --gate 0xAF96CA14DB35420BF46b6Ab8feB513306B7D80F6
node packages/cli/src/main.ts verify --id 1 --manifest manifests/v1.json --gate 0xAF96CA14DB35420BF46b6Ab8feB513306B7D80F6
node packages/watcher/src/main.ts --site https://demo.hashfront.site/ --gate 0xAF96CA14DB35420BF46b6Ab8feB513306B7D80F6 --manifests manifests --once
```

Protect your own frontend (the [CLI README](packages/cli/README.md) has the details):

```bash
hashfront preflight dist                        # relative paths, index.html, no server code
hashfront init --site https://app.example.org --maintainers 0xM1,0xM2,0xM3 \
  --uploader 0xCI --reporter 0xWATCHER --timelock 24h --build dist --account deployer --broadcast
```

`init` simulates unless you pass `--broadcast`. On mainnet it also asks you to type `DEPLOY`, shows the live fees first (about 0.082 OKB for a new circuit and its container), and never deploys twice for the same site.

## Tests

| Suite | Count | Covers |
|---|---|---|
| `forge test` | 53 (41 without the fork tests) | gate lifecycle, policy, fuzzing, manifest compatibility with the CLI, alerts, plus X Layer fork tests (contract holder on the real SiteRegistry, real TapeSend hub, the live circuit #4 evaluated by an unrelated address, a second gate on #4, one alert delivered to a second project's inbox) |
| unit (`npm test`) | 300 | circuit truth table, Merkle and manifest, preflight, keystore, init input, template guards; watcher compare, CDN and adversarial cases, DNS, certificate, CT, registry and scan signals, suspects, incident state machine, metrics report; OKX client and latency ring; web handlers, revoke logic and the transaction and approve state machines; Guard request filter, verdict logic and DOM check; landing page design checks |
| end-to-end | CLI suites, watcher 7, web 15, Guard 11 (web and Guard also run in CI) | CLI on anvil and on a fork (`init`, Action sequence, demo release), watcher MATCH→MISMATCH, one alert per incident and the attacker address from a hijack build, Playwright on the status, approve and badge pages including suspects and revoke-all against a real anvil allowance, and the real extension loaded in Edge against the good and hijack builds, a cloaking host and a script added after load |

## Tech used

| | How Hashfront uses it |
|---|---|
| **X Layer** (chain 196) | all contracts and transactions; OKB gas (about 0.02 gwei); X Layer Builder Code `15ld85k6825od6yr` (ERC-8021) appended to every CLI, watcher and web transaction |
| **TapeOut** | the release policy is a taped-out NAND circuit (`circuits/`, TAP-02); the gate evaluates it for every activation |
| **DeWEB / TapeKit** | releases are stored in the SiteRegistry under the circuit's container; the `.tape` name serves the verified copy |
| **TapeSend** | onchain alerts through the DeWeb Hub, sent by the gate as the site's container |
| **OnchainOS** | `security dapp-scan` is one of the watcher's signals (phishing blacklist); approvals, transaction scan, gateway, balance and price are used as listed above |
| **Public data** | CertSpotter and crt.sh (Certificate Transparency), RDAP through rdap.org, and Cloudflare DNS over HTTPS for DNSSEC; each is asked only about the domain we watch, and a failure never blocks detection |
| **Stack** | Solidity 0.8.28 + Foundry · TypeScript on Node 24 (native type stripping) · viem, ox · React 19, wagmi, Vite · Playwright |

## Repository

| Path | What |
|---|---|
| [`contracts/`](contracts) | `ReleaseGate.sol` (approve → upload → seal → timelock → activate, freeze, cancel, key rotation, migrate, alerts) and the deploy scripts |
| [`circuits/`](circuits) | TAP-02 netlist builder and evaluator, and the policy circuit with its [truth table](circuits/out/truth-table.md) |
| [`packages/cli/`](packages/cli) | `hashfront`: `init` (one-command onboarding), `preflight`, the release flow, `status`, `verify`; signs with Foundry keystores; [GitHub Action template](packages/cli/templates/hashfront-release.yml) |
| [`packages/watcher/`](packages/watcher) | `hashfront-watch`: content comparison, DNS, certificate, Certificate Transparency, registry (RDAP, DNSSEC) and OnchainOS signals, suspected attacker addresses, incident state machine, Telegram and TapeSend alerts, per-check timings |
| [`docs/design-system.md`](docs/design-system.md) | the design system of the status page, approve page and Guard: tokens, rules and how they are measured |
| [`apps/web/`](apps/web) | status page (suspects card, watcher health, "Am I affected?" with batch revoke), maintainer approve page, the embeddable badge, and the Vercel Functions `/api/status` (with the suspected attacker addresses), `/api/approvals`, `/api/tx-scan`, `/api/price` |
| [`apps/guard/`](apps/guard) | Hashfront Guard: Manifest V3 extension that blocks wallet signatures on a hijacked site; protects any list of sites, each with its own feed ([add a site, limits](apps/guard/README.md)) |
| [`apps/demo-dapp/`](apps/demo-dapp) | HashSwap, the demo protocol frontend (plus the hijack copy used in the rehearsal) |
| [`scripts/`](scripts) | wallet and watcher runners, `metrics-report.ts` (watcher log to [`docs/metrics.md`](docs/metrics.md)), `pack-guard.ts` |
| [`docs/`](docs) | deploy runbook, rehearsal and wallet evidence, OKX API evidence, metrics, interviews, demo script (the business model is [`BUSINESS.md`](BUSINESS.md), the judge walkthrough [`JUDGES.md`](JUDGES.md)) |

## Contact

- **X:** DM [@hashfront_site](https://x.com/hashfront_site)
- **Email:** [sytherrhere12@gmail.com](mailto:sytherrhere12@gmail.com)

Third-party credits and licence notices (Skiper UI, Iconoir, Space Grotesk): [`CREDITS.md`](CREDITS.md).

Built by [syther069](https://github.com/syther069).
