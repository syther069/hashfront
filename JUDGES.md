# Hashfront for judges: a 3-minute walkthrough

**X Layer TapeOut Accelerate (Build X Series) · live on X Layer mainnet · open source (MIT)**

Hashfront protects DeFi users from **frontend hijacks**: an attacker takes over a protocol's domain or hosting and serves a perfect copy of the app that asks for an unlimited approval. Every release is approved on chain through a **TapeOut circuit**, stored on **DeWEB**, and watched every 30 seconds. When the live site stops matching, Hashfront alerts on chain (**TapeSend**) and on Telegram in about a minute, blocks the signature in the browser, and sends users to a copy that the attacker can't touch.

Everything below is on X Layer mainnet or in this repository. Nothing needs a wallet or a key.

---

## Minute 1: see it working (no install)

| # | Open | What you should see |
|---|---|---|
| 1 | [hashfront.site](https://hashfront.site) | the landing page: problem, proof cards, how it works, roadmap, FAQ |
| 2 | [hashfront.site/status/](https://hashfront.site/status/) | the status page, read from X Layer in your browser: release v2 live, 3 of 3 approvals, no open alert, and the release policy with all 32 rows of the TapeOut circuit evaluated in the page |
| 3 | [4-2-409.tapekit.org](https://4-2-409.tapekit.org/) | the verified copy of the HashSwap demo, served from chain by DeWEB (`4.2.409.tape`); this is where users go during a hijack |
| 4 | [demo.hashfront.site](https://demo.hashfront.site) | the protected demo protocol ("HashSwap") that the watcher checks |
| 5 | Status page → "Am I affected?" → paste any X Layer address | its token approvals from the OKX security API, risky ones first, with a revoke button |

## Minute 2: verify it on chain

**The contracts** (all on OKLink):

| What | Address or id |
|---|---|
| ReleaseGate (our contract) | [`0xAF96CA14DB35420BF46b6Ab8feB513306B7D80F6`](https://www.oklink.com/xlayer/address/0xAF96CA14DB35420BF46b6Ab8feB513306B7D80F6) · [source verified on OKLink](https://www.oklink.com/xlayer/address/0xAF96CA14DB35420BF46b6Ab8feB513306B7D80F6/contract): read the code and call the read functions there |
| TapeOut processor #409 | [`0x39E44DbA62811E87fDe122CA4d6c082568a384D0`](https://www.oklink.com/xlayer/address/0x39E44DbA62811E87fDe122CA4d6c082568a384D0) |
| Circuit ID (our release policy, held by the gate) | **4** |
| DeWEB site container | `0x5D96417d287f6F10979b63b80504926DE4CE92bA`, name `4.2.409.tape` |
| DeWEB SiteRegistry / TapeSend hub (TapeOut's) | `0xd6EFb7adCc9c83dC4924Ad56f6a8E4e969b9ADB6` / `0xe61A9C7213a6Aa616C246a2B569e555B417b25ee` |

**Eight onchain alerts** (TapeSend, sent by `ReleaseGate.alert()` from the site's own container):

| Date (2026) | Run | Alert | All-clear | Sent through |
|---|---|---|---|---|
| Nov 20 | hijack rehearsal | [`0xc9d874f5…`](https://www.oklink.com/xlayer/tx/0xc9d874f5aa9fbf15640f2ff02987172fdc776782e5f9c3b3f6b326286296740b) | [`0xe40bbd20…`](https://www.oklink.com/xlayer/tx/0xe40bbd201b7757eee89080e30a53a670be6cbedb2d6e32c5bbfe086ad5939cb4) | RPC |
| Nov 27 | live hijack | [`0xba9c1079…`](https://www.oklink.com/xlayer/tx/0xba9c1079a9a0513a7a96eb4b49db8c2cdf41325d30962daa441a29211bf2bc6a) | [`0xf27133a0…`](https://www.oklink.com/xlayer/tx/0xf27133a0b3c6bc46ea552293c8df3727d721e7b798c4711c556da1fcaabd668c) | RPC |
| Nov 30 | live hijack | [`0x82b65f3a…`](https://www.oklink.com/xlayer/tx/0x82b65f3a619cbfa11fc8b7a9ebbd2dc304563cc26313f56132b0b243ec723a90) | [`0xa6573209…`](https://www.oklink.com/xlayer/tx/0xa65732091811ae9089835a93d1765389b2cd1efc913fd6e81d20a0d6f6b5a138) | OKX Onchain Gateway |
| Dec 1 | DNS drill (nameserver change) | [`0x42948d08…`](https://www.oklink.com/xlayer/tx/0x42948d088856d85bf485d59354a1dca828de5cee874a1b1e6e5cb09fd86d9f7f) | [`0xc13936c1…`](https://www.oklink.com/xlayer/tx/0xc13936c1bf13de08bf8aa6de634874c458e60efbf4614df07915b56509492ccc) | OKX Onchain Gateway |

Timelines and logs: [rehearsal](docs/evidence-hijack-rehearsal.md) · [live runs](docs/evidence-okx-gateway-alert.md) · [DNS drill](docs/evidence-dns-drill.md). A maintainer approved release v2 from a real OKX Wallet ([`0x1024923a…`](https://www.oklink.com/xlayer/tx/0x1024923ab8854aa45dcc44e10a7c56c2a5b1de77f7c868bacf9e9b576179df1b), with the X Layer Builder Code), and a user swapped from the verified copy ([`0xf8bbeef5…`](https://www.oklink.com/xlayer/tx/0xf8bbeef560e447e0806ebec63db293631078cb0862c930e80ef630f5da367d97)).

**Or check it yourself in 30 seconds** (Node 22.18+, no keys, reads mainnet):

```bash
git clone https://github.com/syther069/hashfront && cd hashfront && npm ci
node packages/cli/src/main.ts status --gate 0xAF96CA14DB35420BF46b6Ab8feB513306B7D80F6
```

Expect lines such as `circuit #4 on 0x39E44DbA…`, `live: v2`, `approvals M1, M2, M3` and `last alert  kind 3 (all clear)`. Add `--json` for machine-readable output.

## Minute 3: why it matters, and how it makes money

- **The problem is real and recent:** on Oct 30-31, 2026, 12 DeFi sites were hijacked at once through their registrar (about $138K stolen); Aerodrome and Velodrome in Nov 2025 (one report: about $700K). Sources: [README](README.md#the-problem-with-numbers).
- **Measured on mainnet:** hijack to onchain alert in 44 s, 51 s and 65 s; a nameserver change to alert in 36 to 66 s; 8 h of watching with 960 checks and no alert outside the declared drill ([metrics](docs/metrics.md)).
- **Business model** ([`BUSINESS.md`](BUSINESS.md)): the software is free to self-host; protocols pay us to run an always-on watcher on a dedicated cloud instance (est. $99 to $299 per month). One prevented hijack is worth years of fees.
- **What's next:** free pilots with X Layer protocols (with their permission), a watcher tuned to each product type, lower watcher costs with grant support, and improvements from the TapeOut team's feedback ([roadmap](README.md#roadmap)).
- **Demo video (under 3 minutes):** link follows once recorded.

---

## Hackathon requirements, one by one

| Requirement (from the official page) | Where it is met |
|---|---|
| Build in the TapeOut ecosystem: use TapeOut circuits, contracts or onchain data on X Layer, or run on DeWEB | our own circuit #4, a DeWEB container and site, TapeSend alerts, all on X Layer mainnet ([where TapeOut is used](README.md#where-tapeout-is-used)) |
| Circuit projects: processor contract address and circuit ID | processor `0x39E44DbA62811E87fDe122CA4d6c082568a384D0`, circuit **4** |
| Websites and tools: an access link and which TapeOut features they use | https://hashfront.site; circuit, DeWEB, TapeSend, the circuit NFT, the TapeKit gateway |
| Description: product, target users and how to reach them | [README](README.md#users-and-business-model) and [`BUSINESS.md`](BUSINESS.md) |
| Description: revenue model, why users pay and keep using it | [`BUSINESS.md`](BUSINESS.md) |
| New work during the event | all of it: the repository was started on Nov 18, 2026 ([`CHANGELOG.md`](CHANGELOG.md)) |
| Demo video, at most 3 minutes | link follows once recorded |

## Judging criteria, and where to look

| Criterion | Look at |
|---|---|
| **User value and commercial potential** | the incident table in the [README](README.md#the-problem-with-numbers); [`BUSINESS.md`](BUSINESS.md) for users, reach, pricing and why teams stay |
| **Innovation** | an onchain release policy as a TapeOut circuit, a verified copy on DeWEB, onchain alerts with fixed text, attacker addresses named from the approved bytes ([why a circuit](README.md#why-a-tapeout-circuit-not-just-a-safe)) |
| **Ecosystem integration** | circuit #4, DeWEB, TapeSend, the TapeKit gateway, plus OKX Onchain OS (security, gateway, market) and the X Layer Builder Code ([OKX table](README.md#built-on-okx-onchain-os)) |
| **Product readiness and UX** | the live status page, the verified copy, the Guard browser extension, `hashfront init` in one command; 300 unit tests and 41 Foundry tests in CI ([tests](README.md#tests)) |
| **Demo video** | link follows once recorded |

## What we do not claim

No external users yet and no interviews completed. Prices are estimates. A registrar takeover and DNSSEC removal are tested on recorded responses only. The Guard protects only people who installed it. The hosted watcher runs on GitHub Actions with short gaps between runs. Full list: [Honest limitations](README.md#honest-limitations).
