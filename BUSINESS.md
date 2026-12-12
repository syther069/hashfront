# Business model

How Hashfront makes money, who pays, and why the paid plans exist. Prices and costs marked **(est.)** are our estimates. They are not validated: there are no paying customers yet and no team interviews were completed (see "Open questions" at the end).

## The problem in money

| Incident | Reported loss | Sites hit |
|---|---|---|
| Name.com registrar hijack, Oct 30-31, 2026 | about $138K | 12 (Name.com later confirmed 15 domains) |
| Aerodrome / Velodrome, Nov 21-22, 2025 | one report: about $700K | 2 |

Sources are linked in the README table "The problem, with numbers". One incident costs a protocol more than years of a paid plan, before counting refunds and lost trust.

## Who pays, and who is protected

- **The protocol team pays.** It owns the frontend and the domain, and it is the one that loses users and reputation in a hijack.
- **Its users are protected for free.** They read the status page, open the pinned verified copy, and can install the Guard. Nobody asks them for money or an account.

## Plans

The core of Hashfront is open source and free to run. What we sell is **running the watcher for the team, always on**, because that is what costs money and attention.

| | **Free** | **Hosted** (est.) | **Protected** (est.) |
|---|---|---|---|
| Price | $0 | $99 per month | $299 per month |
| Who runs the watcher | the team, on its own machine or its own GitHub Actions (our workflow is a template) | **we do**, on a dedicated cloud instance for that protocol | **we do**, on dedicated instances |
| Uptime | best effort: depends on the team's machine; a GitHub Actions schedule can leave gaps | always on, with a restart if it stops and an alert to us if it goes silent | same as Hosted, plus a second instance that takes over |
| Vantage points | one (the team's network) | one, in our cloud | two networks (planned: the second instance runs in another region) |
| Alerts | Telegram and onchain TapeSend, sent by the team's own reporter key | the same, with gas kept topped up by us | the same |
| Signals | content, DNS, certificate, Certificate Transparency, registry/DNSSEC, OKX dapp-scan | all of them | all of them |
| Release gate, status page, verified copy on DeWEB, CLI, Guard | yes | yes | yes |
| Help during an incident | community (GitHub issues) | priority email or Telegram during business hours | priority, with an incident review and attacker-address report afterwards |
| Monthly report (uptime, checks, time to alert) | the team runs `scripts/metrics-report.ts` | sent by us | sent by us |

### Why the free plan is self-hosted

An always-on watcher is a server that has to run every 30 seconds, all day, for every protocol. Running it for free for everyone would mean paying for:
- cloud instances, and a second region for the Protected plan
- RPC and API quota (X Layer RPC, OKX Onchain OS, Certificate Transparency and registry lookups)
- gas for onchain alerts from a reporter wallet we keep funded
- someone who watches the watchers: restarts, upgrades, and a page when one goes silent

That is a fixed cost per protocol, so it is in the paid plans. The free plan gives the same software and the same onchain guarantees; the team provides the machine. Anyone can start free and move to a paid plan when they want "always on, not our problem".

### What a hosted watcher costs us (est., per protocol per month)

| Item | Est. cost | Note |
|---|---|---|
| Small cloud instance (1 vCPU, 1 GB) | $6 to $12 | one per protocol; Protected adds a second one in another region |
| RPC and API quota | $0 to $30 | public X Layer RPC and the free OKX tier cover light use; a paid RPC for reliability |
| Onchain alerts | under $0.01 | one alert cost about 0.0000043 OKB on mainnet (Nov 30 and Dec 1 runs) |
| Operations (monitoring, upgrades, on-call) | most of the cost | shared across customers; this is what the price mainly pays for |

At $99 per month the instance and quota are a small part of the price; the rest pays for operations and support. Margins improve as one operations setup serves more protocols.

## How we reach teams

1. **X Layer and TapeOut first.** Teams building on X Layer already meet in the TapeOut and Build X community. Hashfront is free for them to self-host and uses the same TapeOut and DeWEB stack they know.
2. **Public lists of protocols.** X Layer DeFi teams listed on DefiLlama, contacted through their public channels.
3. **After an incident.** Teams hit by registrar or hosting hijacks (the README table) know the pain best; we offer a free setup call.
4. **The badge.** Protected sites can show a "Protected by Hashfront" badge that links to their status page, so other teams see it in use.
5. **Wallets.** The status feed is public JSON; a wallet that reads it can warn its users on any protected site, which makes each protocol's setup worth more.

The way in is the free plan: `hashfront init` sets up the gate in one command, and the 15-minute onboarding guide (`docs/onboarding-15min.md`) walks a team through it.

## Why they pay and keep using it

- **Prevention is cheap next to one incident.** One avoided hijack is worth years of the Protected plan (est., from the table above).
- **It is hard to build alone.** It needs content comparison against an onchain release, DNS, certificate logs, registry data, a verified copy on DeWEB and alerts that can't be phished.
- **It is part of every release.** Each new frontend version goes through the release gate, so the gate is used every week, not only during an incident.
- **The watch has to be continuous.** A hijack can happen on any night; the value is in the watcher never stopping, which is exactly what the paid plans run.
- **Users learn the habit.** Once a community pins the status page and the verified link, the team keeps them.

## Talk to us

Protocol teams that want a free pilot, a hosted watcher, or help setting up the gate:

- **X:** send a DM to [@hashfront_site](https://x.com/hashfront_site)
- **Email:** [sytherrhere12@gmail.com](mailto:sytherrhere12@gmail.com)

## Open questions

- **Willingness to pay is untested.** No team interviews were completed and there are no paying customers. The prices above are a hypothesis based on loss per incident, not on replies.
- **Hosting costs are estimates.** They will be replaced with measured numbers once a hosted watcher runs for a paying team.
- **The Protected plan's second vantage point is planned, not built.** Today the watcher runs from one network.
