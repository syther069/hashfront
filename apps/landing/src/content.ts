// Every fact, number and link on the page lives here, copied from README.md and docs/*.md. Nothing is invented: if a
// claim is not in those files it does not belong on the page. test/design.test.ts checks that every GitHub file link
// points at a file that exists in this repository.

export const GITHUB = "https://github.com/syther069/hashfront";
// One number for the unit tests; test/design.test.ts checks it against the README.
export const UNIT_TESTS = 294;
export const blob = (path: string) => `${GITHUB}/blob/main/${path}`;

export const LINKS = {
  status: "https://hashfront.site/status/",
  verifiedCopy: "https://4-2-409.tapekit.org/",
  github: GITHUB,
  x: "https://x.com/hashfront_OKX",
  readme: `${GITHUB}#readme`,
  protect: `${GITHUB}#run-it-yourself`,
  onboarding: blob("docs/onboarding-15min.md"),
  watcherRuns: `${GITHUB}/actions/workflows/watcher.yml`,
  // there is no GitHub Release yet, so the Guard link goes to its README (install steps)
  guard: blob("apps/guard/README.md"),
  evidenceGateway: blob("docs/evidence-okx-gateway-alert.md"),
  evidenceRehearsal: blob("docs/evidence-hijack-rehearsal.md"),
  metrics: blob("docs/metrics.md"),
  business: blob("docs/business.md"),
  circuits: blob("circuits/README.md"),
  gate: "https://www.oklink.com/xlayer/address/0xAF96CA14DB35420BF46b6Ab8feB513306B7D80F6",
  alertTx: "https://www.oklink.com/xlayer/tx/0x82b65f3a619cbfa11fc8b7a9ebbd2dc304563cc26313f56132b0b243ec723a90",
  allClearTx: "https://www.oklink.com/xlayer/tx/0xa65732091811ae9089835a93d1765389b2cd1efc913fd6e81d20a0d6f6b5a138",
} as const;

export const PITCH =
  "Hijacked frontends drain users without touching a contract. Hashfront checks the site against the release its maintainers approved on X Layer, blocks the signature in the browser, and gives users a verified copy from chain.";

export interface Incident {
  when: string;
  what: string;
  loss: string;
  sources: { label: string; href: string }[];
}

// README "The problem, with numbers": only these rows and figures.
export const INCIDENTS: Incident[] = [
  {
    when: "Oct 30-31, 2026",
    what: "Name.com registrar hijack: 12 DeFi sites taken over at once and sent to a drainer (Name.com later confirmed 15 domains)",
    loss: "about $138K",
    sources: [
      { label: "The Block", href: "https://theblock.co/news/defi/2026-10-31-hackers-hijack-a-dozen-defi-websites-all-registered-with-name-com-and-steal-about-138000-432251" },
      { label: "Crypto Briefing", href: "https://cryptobriefing.com/name-com-restores-hijacked-defi-domains/" },
      { label: "Forklog", href: "https://forklog.com/en/news/hackers-hijack-domains-of-15-defi-projects" },
    ],
  },
  {
    when: "Nov 21-22, 2025",
    what: "Aerodrome and Velodrome domains hijacked; one preliminary report says DNSSEC was removed",
    loss: "one report: about $700K",
    sources: [
      { label: "The Block", href: "https://www.theblock.co/news/ecosystems/2025-11-22-top-dexs-aerodrome-velodrome-hit-with-front-end-compromise-urge-users-to-avoid-main-domains-380037" },
      { label: "Blockaid", href: "https://www.blockaid.io/blog/how-blockaids-customer-data-network-contained-the-aerodrome-dns-attack" },
    ],
  },
  {
    when: "Feb 16-23, 2026",
    what: "Five DeFi frontends compromised in one week (OpenEden, Curvance, Smithii, Avantis, Nerochain); OpenEden's domain was moved between registrars",
    loss: "not totalled",
    sources: [{ label: "Blockaid", href: "https://blockaid.io/blog/frontend-hijacking-and-the-web2-attack-surface-threatening-web3-protocols" }],
  },
  {
    when: "earlier",
    what: "eth.limo hijack through a social-engineering breach at EasyDNS",
    loss: "n/a",
    sources: [{ label: "The Block", href: "https://www.theblock.co/amp/post/398005/easydns-accepts-responsibility-for-eth-limo-hijack-its-first-social-engineering-breach-in-28-years" }],
  },
];

export const INCIDENT_CAUTION =
  "Figures are as the sources report them; the root causes are still partly unsettled in the press (for the Aerodrome case the DNSSEC detail comes from one preliminary account, and the $700K from one report). We state what they say and no more.";

export const PROBLEM_RULES = [
  "looks exactly like yours",
  "asks for an unlimited approval",
  "sends it to the attacker",
  "never touches your contracts",
  "is found by users first",
];

export const BUILT_ON = ["X Layer", "TapeOut", "DeWEB", "TapeSend", "OKX Onchain OS"];

export const PLANS = [
  { name: "Free (X Layer protocols)", price: "$0", detail: "You run the watcher on your own machine or GitHub Actions; CLI, status page, onchain alerts, verified copy on DeWEB" },
  { name: "Hosted (est.)", price: "$99 per month", detail: "We run an always-on watcher on a dedicated cloud instance for you, restarted if it stops; alert gas topped up; priority help" },
  { name: "Protected (est.)", price: "$299 per month", detail: "Hosted plus a second instance in another region (planned), incident review and attacker-address reports" },
];
