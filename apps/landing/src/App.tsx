import type { ReactNode } from "react";
import { BellNotification, DatabaseCheck, Eye, Github, Prohibition, ShieldCheck, Undo } from "iconoir-react";
import { AnimatedLink } from "./components/animated-link.tsx";
import { CardStack, type StackCard } from "./components/card-stack.tsx";
import { ExpandGroup } from "./components/expand-group.tsx";
import { FrameZoom } from "./components/frame-zoom.tsx";
import { RemembersList } from "./components/remembers-list.tsx";
import { Shot } from "./components/shot.tsx";
import { WhereList, type WhereItem } from "./components/where-list.tsx";
import { BUILT_ON, INCIDENTS, INCIDENT_CAUTION, LINKS, PITCH, PLANS, PROBLEM_RULES, UNIT_TESTS } from "./content.ts";

const TEST_RUN = "From our test run (mock data)";

function Cta({ href, children, kind = "primary" }: { href: string; children: ReactNode; kind?: "primary" | "secondary" }) {
  const external = /^https?:/.test(href);
  return (
    <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className={`btn ${kind === "primary" ? "btn-primary" : "btn-secondary"}`}>
      {children}
    </a>
  );
}

function Heading({ children, lede }: { children: ReactNode; lede?: ReactNode }) {
  return (
    <div className="max-w-3xl">
      <h2 className="text-[clamp(2rem,5vw,3.5rem)] font-bold leading-[1.08] tracking-[-0.03em] text-[var(--ink)]">{children}</h2>
      {lede && <p className="mt-4 text-lg text-[var(--text)]">{lede}</p>}
    </div>
  );
}

function Header() {
  return (
    <header className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-4 sm:flex-nowrap sm:px-8">
      <a href="#top" className="order-1 inline-flex items-center gap-2 text-[var(--ink)] no-underline">
        <img src={`${import.meta.env.BASE_URL}hashfront-mark-256.png`} alt="" width={36} height={36} className="size-9" />
        <span className="text-xl font-semibold tracking-tight">
          hash<span className="text-[var(--muted)]">front</span>
        </span>
      </a>
      <nav aria-label="Main" className="order-3 flex w-full items-center gap-x-5 text-sm sm:order-2 sm:ml-auto sm:w-auto">
        <AnimatedLink href="#how" className="py-2 text-[var(--text)]">How it works</AnimatedLink>
        <AnimatedLink href="#faq" className="py-2 text-[var(--text)]">FAQ</AnimatedLink>
        <AnimatedLink href={LINKS.github} className="py-2 text-[var(--text)]">GitHub</AnimatedLink>
      </nav>
      <div className="order-2 ml-auto sm:order-3 sm:ml-0">
        <Cta href={LINKS.status}>See it live</Cta>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <>
      <section id="top" className="mx-auto max-w-6xl px-4 pb-12 pt-12 sm:px-8 md:pt-20">
        <h1 className="max-w-4xl text-[length:var(--fs-hero)] font-bold leading-[1.04] tracking-[-0.04em] text-[var(--ink)]">
          Your users sign on the site they trust. Make sure it's the one you approved.
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-[var(--text)] sm:text-xl">
          Hashfront catches a hijacked DeFi frontend in about a minute, blocks the signature in your users' browsers, and points them to a verified copy served from X Layer.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Cta href={LINKS.status}>See it live</Cta>
          <Cta href={LINKS.guard} kind="secondary">Install the Guard</Cta>
          <Cta href={LINKS.protect} kind="secondary">Protect your protocol</Cta>
        </div>
      </section>
      <FrameZoom
        shot={
          <picture>
            <source media="(min-width: 768px)" srcSet={`${import.meta.env.BASE_URL}shots/guard-overlay.webp`} width={1600} height={1000} />
            <img
              src={`${import.meta.env.BASE_URL}shots/guard-overlay-card.webp`}
              alt="The Hashfront Guard on a hijacked site: a red warning reads 'This site does not match its approved release. Signing and transactions are blocked here', lists a suspected attacker address, and offers a link to the verified copy."
              width={640}
              height={600}
              loading="eager"
              decoding="async"
              className="h-full w-full object-contain md:object-cover"
            />
          </picture>
        }
      >
        <p className="mx-auto max-w-xl text-sm text-[var(--text)] sm:text-base">The Guard blocks signing on a hijacked site. Screen: the real extension loaded against our local hijack build.</p>
      </FrameZoom>
    </>
  );
}

function StatCard({ title, children, href, linkLabel }: { title: string; children: ReactNode; href?: string; linkLabel?: string }) {
  return (
    <li className="flex flex-col rounded-[var(--r-card)] bg-[var(--surface)] p-6">
      <h3 className="text-xl font-bold leading-tight tracking-tight text-[var(--ink)]">{title}</h3>
      <div className="mt-3 flex-1 space-y-2 text-[var(--text)]">{children}</div>
      {href && linkLabel && <AnimatedLink href={href} className="mt-4 text-[var(--ink)]">{linkLabel}</AnimatedLink>}
    </li>
  );
}

function Proof() {
  return (
    <section aria-labelledby="proof" className="mx-auto max-w-6xl px-4 py-20 sm:px-8">
      <Heading lede="No testimonials and no logos: the proof is on chain and in the repository, and each card links to its source.">
        <span id="proof">Proof, not promises.</span>
      </Heading>
      <ul className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <StatCard title="Live on X Layer mainnet" href={LINKS.gate} linkLabel="ReleaseGate on OKLink">
          <p>ReleaseGate <code className="font-mono text-sm">0xAF96…80F6</code></p>
          <p>TapeOut circuit #4 on processor #409</p>
          <p><AnimatedLink href={LINKS.verifiedCopy} className="text-[var(--ink)]">The verified copy on DeWEB</AnimatedLink></p>
        </StatCard>
        <StatCard title="Hijack to onchain alert in about a minute" href={LINKS.evidenceGateway} linkLabel="Read the evidence">
          <p className="text-3xl font-bold tracking-tight text-[var(--accent)]">51 s · 44 s · 65 s</p>
          <p>Measured on mainnet in three runs. Worst case by design is about 70 s.</p>
        </StatCard>
        <StatCard title="Sent through the OKX Onchain Gateway" href={LINKS.alertTx} linkLabel="The alert transaction">
          <p>Nov 30, 2026: the alert went on chain through the OKX Gateway, tx <code className="font-mono text-sm">0x82b65f3a…</code></p>
          <p>OKX order <code className="font-mono text-sm">b0e92c89…</code></p>
        </StatCard>
        <StatCard title="8 h, 960 checks, 0 false alerts outside the drill" href={LINKS.metrics} linkLabel="Read the metrics">
          <p>100 % schedule uptime. One run and one declared drill are too little to claim a false-alarm rate, so we don't.</p>
        </StatCard>
        <StatCard title="Open source, MIT, tested" href={LINKS.github} linkLabel="Source on GitHub">
          <p>{UNIT_TESTS} unit tests and 53 Foundry tests (41 without the fork tests).</p>
          <p>End-to-end: watcher 7, web 15, Guard 11.</p>
        </StatCard>
        <StatCard title="Built on">
          <ul className="flex flex-wrap gap-2">
            {BUILT_ON.map((name) => (
              <li key={name} className="rounded-[var(--r-ctl)] border border-[var(--line-strong)] bg-[var(--raised)] px-3 py-1 text-sm text-[var(--ink)]">{name}</li>
            ))}
          </ul>
        </StatCard>
      </ul>
    </section>
  );
}

function Problem() {
  return (
    <section aria-labelledby="problem" className="py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <Heading>
          <span id="problem">The attack skips your contracts.</span>
        </Heading>
      </div>
      <RemembersList lead="A hijacked frontend…" rules={PROBLEM_RULES} />
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <div className="overflow-x-auto rounded-[var(--r-card)] bg-[var(--raised)] p-2 sm:p-4">
          <table className="w-full min-w-[40rem] border-collapse text-left text-sm sm:text-base">
            <caption className="px-3 pb-3 text-left text-xl font-bold text-[var(--ink)]">Incidents, with numbers</caption>
            <thead>
              <tr className="text-[var(--muted)]">
                <th scope="col" className="px-3 py-2 font-medium">When</th>
                <th scope="col" className="px-3 py-2 font-medium">What happened</th>
                <th scope="col" className="px-3 py-2 font-medium">Loss</th>
                <th scope="col" className="px-3 py-2 font-medium">Sources</th>
              </tr>
            </thead>
            <tbody>
              {INCIDENTS.map((row) => (
                <tr key={row.when} className="border-t border-[var(--line)] align-top">
                  <td className="whitespace-nowrap px-3 py-3 text-[var(--ink)]">{row.when}</td>
                  <td className="px-3 py-3">{row.what}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-[var(--ink)]">{row.loss}</td>
                  <td className="px-3 py-3">
                    <ul className="space-y-1">
                      {row.sources.map((source) => (
                        <li key={source.href}><AnimatedLink href={source.href} className="text-[var(--ink)]">{source.label}</AnimatedLink></li>
                      ))}
                    </ul>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 max-w-3xl text-sm text-[var(--muted)]">{INCIDENT_CAUTION}</p>
        <p className="mt-10 max-w-3xl text-[clamp(1.5rem,3vw,2.25rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--ink)]">
          Contract audits don't cover the website. Most teams find out from their users.
        </p>
      </div>
    </section>
  );
}

function FactPanel() {
  return (
    <div className="flex h-full flex-col justify-center gap-4 bg-[var(--base)] p-6 text-[var(--text)] sm:p-10">
      <p className="text-[length:var(--fs-2)] font-bold leading-tight text-[var(--ink)]">One alert, two places.</p>
      <ul className="space-y-3">
        <li>Telegram, for the team.</li>
        <li>An onchain TapeSend message with fixed text and no links.</li>
      </ul>
      <p className="text-sm text-[var(--muted)]">Real proof: the Nov 30 alert and all-clear transactions on OKLink (linked under the text).</p>
    </div>
  );
}

function shots(name: string, alt: string, label?: string, size: [number, number] = [1600, 1000]): Pick<WhereItem, "shot" | "inlineShot"> {
  const common = { name, width: size[0], height: size[1], className: "h-full w-full" };
  return {
    shot: <Shot {...common} alt="" decorative {...(label ? { label } : {})} />,
    inlineShot: <Shot {...common} alt={alt} className="aspect-[16/10]" {...(label ? { label } : {})} />,
  };
}

const ICON = "size-8";
const FEATURES: WhereItem[] = [
  {
    mark: <ShieldCheck aria-hidden className={ICON} />,
    title: "Releases approved on chain",
    body: "2 of 3 maintainers and a timelock, enforced by a TapeOut policy circuit on X Layer. A stolen deploy key can't ship a release.",
    ...shots("approve-scan", "The approve page for a release: a maintainer sees OKX's security scan of the exact approval transaction, and must acknowledge a warning before approving.", TEST_RUN),
  },
  {
    mark: <Eye aria-hidden className={ICON} />,
    title: "Watched every 30 seconds",
    body: "Every file the site serves is compared with the approved bytes on chain. A changed file opens an incident on the second check.",
    ...shots("status-ok", "The live Hashfront status page: 'Site matches approved release v2', with the live release, the latest alert and the website check.", "Live status page"),
  },
  {
    mark: <BellNotification aria-hidden className={ICON} />,
    title: "Alerts users, not just the team",
    body: "Telegram plus an onchain TapeSend alert with fixed text and no links, so the alert itself can't be phished.",
    shot: <FactPanel />,
    inlineShot: <div className="aspect-[16/10] min-h-64"><FactPanel /></div>,
    extra: (
      <>
        <AnimatedLink href={LINKS.alertTx} className="py-2">Alert tx on OKLink</AnimatedLink>
        <AnimatedLink href={LINKS.allClearTx} className="py-2">All-clear tx on OKLink</AnimatedLink>
      </>
    ),
  },
  {
    mark: <Prohibition aria-hidden className={ICON} />,
    title: "Blocks the signature",
    body: "The Hashfront Guard extension checks each page file by file and rejects wallet signing on a hijacked site.",
    ...shots("guard-overlay", "The Guard's warning on a hijacked site: signing and transactions are blocked, and a suspected attacker address is listed.", "Real extension, local hijack build"),
  },
  {
    mark: <DatabaseCheck aria-hidden className={ICON} />,
    title: "A copy the attacker can't touch",
    body: "The last approved release is served from DeWEB on X Layer, so users can keep going safely.",
    ...shots("verified-copy", "The verified copy of the HashSwap demo, served from chain by DeWEB.", "Live verified copy", [800, 500]),
  },
  {
    mark: <Undo aria-hidden className={ICON} />,
    title: "Am I affected?",
    body: "Names the attacker's address and revokes risky approvals in one step, using OKX's security API.",
    ...shots("revoke", "The 'Am I affected?' panel: approvals ranked by risk, the attacker address first, with a 'Revoke all risky' button.", TEST_RUN),
  },
];

function Solution() {
  return (
    <WhereList
      id="features"
      heading={<Heading lede="Six pieces, one flow: detect, warn, recover. Every screen below is real; the label on it says where it came from.">Approved on chain. Checked all day.</Heading>}
      items={FEATURES}
    />
  );
}

const STEPS: StackCard[] = [
  {
    id: "approve",
    title: "1. Approve",
    body: "The team runs hashfront init, then maintainers approve each release on chain.",
    shot: <Shot name="approve-scan" alt="The approve page, where a maintainer approves a release after OKX's transaction scan." width={1600} height={1000} label={TEST_RUN} className="h-full w-full" />,
  },
  {
    id: "watch",
    title: "2. Watch",
    body: "The watcher compares the live site with the approved release, and the Guard checks every page in the user's browser.",
    shot: <Shot name="status-ok" alt="The live status page showing the site matches the approved release v2." width={1600} height={1000} label="Live status page" className="h-full w-full" />,
  },
  {
    id: "warn",
    title: "3. Warn and recover",
    body: "A mismatch sends alerts on Telegram and on chain, the Guard blocks signing, and users open the verified copy. When the site is restored, one all-clear goes out.",
    shot: <Shot name="status-alert" alt="The status page during an open alert: the suspected attacker address, and the user's approvals with the attacker's ranked first." width={1600} height={1000} label={TEST_RUN} className="h-full w-full" />,
  },
];

function How() {
  return (
    <section id="how" aria-labelledby="how-title" className="scroll-mt-6 py-20">
      <div className="mx-auto mb-12 max-w-6xl px-4 sm:px-8">
        <Heading>
          <span id="how-title">Approve. Watch. Warn and recover.</span>
        </Heading>
      </div>
      <div className="px-4 sm:px-8">
        <CardStack cards={STEPS} />
      </div>
    </section>
  );
}

const FAQ = [
  {
    title: "Does Hashfront touch our contracts?",
    body: "No. It never pauses or calls your contracts. It warns users and blocks signing in the Guard.",
  },
  {
    title: "What does it catch?",
    body: "A host or domain serving a changed app. Two live demos on mainnet: a hosting compromise (a bad build on hashswap-demo.vercel.app) and a DNS drill on swap.hashfront.site on Dec 1, where we changed our own domain's DNS, nameservers included, and the onchain alert was mined within about a minute of the nameserver change. A registrar takeover and DNSSEC removal are tested on recorded responses only.",
  },
  {
    title: "How is this different from monitoring tools?",
    body: "DNS and certificate monitors such as DNSspy, CertSpotter and Cloudflare notifications tell the site owner. Hashfront also protects the user: the Guard blocks signing on a hijacked site, users get a verified copy from chain (DeWEB), and releases are approved on chain (a TapeOut circuit, 2-of-3 and a timelock).",
  },
  {
    title: "What if a user doesn't have the Guard?",
    body: "The Guard only protects people who installed it. Without it, the team's Telegram and the onchain TapeSend alert still go out (TapeSend is an onchain record for subscribed inboxes, not a push to every user), the status page and badge turn red, and users can pin the verified copy link.",
  },
  {
    title: "Can a false alarm lock users out?",
    body: "No. If an alert is open but the page matches its approved release, the Guard shows a warning bar and blocks nothing. It blocks signing only when the status server sees a mismatch now, or its own check of the page fails. If its feed is down it never blocks.",
  },
  {
    title: "What does it cost?",
    body: (
      <>
        <ul className="space-y-2">
          {PLANS.map((plan) => (
            <li key={plan.name}>
              <strong className="text-[var(--ink)]">{plan.name}: {plan.price}.</strong> {plan.detail}.
            </li>
          ))}
        </ul>
        <p className="mt-3">Pricing is a hypothesis, not validated by paying customers. <AnimatedLink href={LINKS.business} className="text-[var(--ink)]">The business case</AnimatedLink></p>
      </>
    ),
  },
  {
    title: "Is the Guard in the Chrome Web Store?",
    body: "Not yet. Install it unpacked from the repository: Developer mode, then Load unpacked. The steps are in the Guard README.",
  },
  {
    title: "Which chain?",
    body: "X Layer: release approvals, alerts and the verified copy all live there.",
  },
  {
    title: "Is it open source?",
    body: "Yes, MIT, on GitHub.",
  },
];

function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="mx-auto max-w-3xl scroll-mt-6 px-4 py-20 sm:px-8">
      <Heading>
        <span id="faq-title">Honest answers.</span>
      </Heading>
      <ExpandGroup items={FAQ} className="mt-10" />
    </section>
  );
}

function FinalCta() {
  return (
    <section aria-labelledby="final" className="mx-auto max-w-6xl px-4 py-20 sm:px-8">
      <div className="rounded-[var(--r-card)] bg-[var(--surface)] p-8 sm:p-14">
        <h2 id="final" className="text-[clamp(2.25rem,6vw,4.5rem)] font-bold leading-[1.04] tracking-[-0.035em] text-[var(--ink)]">Know before your users do.</h2>
        <p className="mt-4 max-w-2xl text-lg text-[var(--text)]">{PITCH}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Cta href={LINKS.status}>See it live</Cta>
          <Cta href={LINKS.protect} kind="secondary">Protect your protocol</Cta>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="mx-auto max-w-6xl px-4 pb-12 pt-4 text-sm text-[var(--muted)] sm:px-8">
      <p>Hashfront is a hackathon project for X Layer TapeOut Accelerate. Figures are measured on our own demo protocol.</p>
      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[var(--text)]">
        <li><AnimatedLink href={LINKS.status} className="py-2">Status page</AnimatedLink></li>
        <li><AnimatedLink href={LINKS.verifiedCopy} className="py-2">Verified copy</AnimatedLink></li>
        <li><AnimatedLink href={LINKS.github} className="py-2"><Github aria-hidden className="mr-1 size-4" />GitHub</AnimatedLink></li>
        <li><AnimatedLink href={LINKS.readme} className="py-2">README</AnimatedLink></li>
        <li><AnimatedLink href={LINKS.x} className="py-2">X</AnimatedLink></li>
      </ul>
      <p className="mt-6">Some motion adapted from <AnimatedLink href="https://skiper-ui.com" className="text-[var(--text)]">Skiper UI</AnimatedLink> (skiper-ui.com), free version. Icons: <AnimatedLink href="https://iconoir.com" className="text-[var(--text)]">Iconoir</AnimatedLink> (MIT).</p>
    </footer>
  );
}

export function App() {
  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <Header />
      <main id="main">
        <Hero />
        <Proof />
        <Problem />
        <Solution />
        <How />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
