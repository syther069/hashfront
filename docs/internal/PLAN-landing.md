# Landing page plan

A self-contained plan for one session. Read this file and `CLAUDE.md` first. The component source is in `C:\near\_private\skiper-components.md`, which the user provides. Read it before you build anything.

## 0. Rules

- **Commits:**
  - authored only by `syther069 <191589705+syther069@users.noreply.github.com>`
  - no Claude attribution anywhere: no `Co-Authored-By`, no "Generated with Claude"
- **Branch:** work on `feat/landing`, cut from `main`. Don't push, merge or deploy without asking the user.
- **Dependencies:** list the packages in section 3 to the user and wait for their yes before running `npm install`.
- **Vercel:** the user creates or approves the new Vercel project. Never touch the `hashfront-status` or `hashswap-demo` projects, and never change the status page URL: the Guard, README and alerts all link to it.
- **Claims:** every number, link and claim on the page must already be in `README.md` or `docs/evidence-*.md`. Never invent testimonials, users, logos or metrics. Where real proof is missing, leave that slot out.
- **Talking to the user:** reply in Hinglish, short and step by step.
- **Writing files with Python on Windows:** always use `newline="\n"`.

## 1. Goal

One page that a judge understands in 30 seconds and can act on in one click. It becomes the "access link" in the submission form.

**Pitch, word for word everywhere:**
> Hijacked frontends drain users without touching a contract. Hashfront checks the site against the release its maintainers approved on X Layer, blocks the signature in the browser, and gives users a verified copy from chain.

**How it differs from other tools:**
- dAppling and Resonance alert the protocol's team. Hashfront also protects the user:
  - the Guard blocks signing on a hijacked site
  - users get a verified copy from chain (DeWEB)
  - releases are approved on chain (TapeOut circuit, 2-of-3 + timelock)
- Say this once on the page, in a short comparison or in the FAQ, without naming competitors in a negative way.

## 2. Where it lives

- **New app:** `apps/landing`, Vite + React + TypeScript, set up like `apps/web` and built as a static site.
- **Next.js parts:** the components file uses `next/link` and `next/image`. Replace them with plain `<a>` and `<img loading="lazy" decoding="async" width height>`.
- **Hosting:** a new Vercel project. Ask the user for the name; `hashfront.vercel.app` if it is free, otherwise `hashfront-xlayer.vercel.app`.
- **Root scripts:** add `npm run build -w apps/landing` to the root build and CI only if that stays green. Don't change `vercel.json` at the root, because it belongs to the status project. The landing project gets its own Root Directory, `apps/landing`.

## 3. Packages (ask first)

**Needed:**
- `framer-motion`
- ~~`gsap`, `@gsap/react`, `lenis`~~: dropped on Dec 1 (bundle 573 kB to 439 kB). The card stack is framer-motion `useScroll` plus a sticky frame; scrolling is native.
- `iconoir-react`: every icon comes from Iconoir, https://iconoir.com
- `clsx` and `tailwind-merge` (for `cn`)
- `tailwindcss@4` and `@tailwindcss/vite` (the components are written in Tailwind classes)

**Not needed:**
- `@radix-ui/react-tooltip`: the page needs no tooltip
- `next`

Pin exact versions, as the repo already does (see `apps/web/package.json`).

## 4. Look: the status page's design system

Copy the tokens from `apps/web/src/style.css` into `apps/landing/src/index.css` as Tailwind 4 `@theme` variables.

**Colours:**

| Token | Value | Use |
|---|---|---|
| `--base` | `#111114` | canvas, about 60 % of the page |
| `--surface` | `#2e2e33` | cards, about 30 % |
| `--accent` | `#9a9aa3` | the primary action and key facts, about 10 % |
| `--ink`, `--text`, `--muted` | the same `color-mix` formulas as the status page | text |
| `--bad` | `#ff6b5e` | alerts and the hijack only, never decoration |
| `--good` | `#3fbf95` | ok / verified only |

The theme is dark only, like the status page.

**Type and spacing:**
- Font: Space Grotesk. Copy `apps/web/src/fonts/SpaceGrotesk-Variable.ttf` and use the same `@font-face`.
- Type scale: 1.25, the status page's `--fs-*`. Hero headings may go up to `clamp(2.5rem, 7vw, 5rem)`.
- Spacing: 8 px scale. Radius: 8 px for controls, 16 px for panels, 24 px for large cards.

**Adapting the components:**
- The components use Memeora tokens (`--brand-blue`, `--surface-card`, `--ink-inverse`, …). Map every one to the Hashfront tokens above. Memeora's blue fills become `--surface` / `--raised` with `--ink` text, and the "active" state uses `--accent`.
- Keep the reference site's rhythm, https://memeora-wal-l.vercel.app/: a big heading ending with a full stop, a one-line lede, then a real screen or demo, and text and screens alternating.
- **Contrast:** every text pair must pass WCAG AA. Reuse the method of `apps/web/test/design.test.ts` in a small `apps/landing/test/design.test.ts`.

## 5. Real screens to capture first

Capture these at 1600×1000, dark, using Playwright or by hand. Save them to `apps/landing/public/shots/` as `.webp`.

| File | What it shows | Source |
|---|---|---|
| `guard-overlay.webp` | the Guard's red overlay on the hijacked HashSwap | the Guard e2e (`apps/guard/test/guard.e2e.mjs`) already renders it; add a screenshot step or take it by hand |
| `status-ok.webp` | status page, "matches approved release" | https://hashfront-status.vercel.app |
| `status-alert.webp` | status page with an open alert and the suspect address | the web e2e fixture, or a screenshot from the Nov 30 run if one exists |
| `telegram-alert.webp` | the Telegram alert | the user provides it (there's no token in the code) |
| `oklink-alert.webp` | the alert tx `0x82b65f3a…` on OKLink | https://www.oklink.com/xlayer/tx/0x82b65f3a619cbfa11fc8b7a9ebbd2dc304563cc26313f56132b0b243ec723a90 |
| `verified-copy.webp` | the verified copy on DeWEB | https://4-2-409.tapekit.org/ |
| `approve-scan.webp` | the approve page with the OKX tx scan | the web e2e |
| `revoke.webp` | "Am I affected?" with "Revoke all risky" | the web e2e |

- Crop away the browser chrome.
- Give every `<img>` a real `alt`. Images in decorative galleries get `alt=""` and `aria-hidden`.

## 6. Sections, components and copy

Each section names the component it uses from the `.md` file. The copy is a draft: keep the facts and tighten the words.

### 6.1 Hero, with `FrameZoom`
- **Headline:** "Your users sign on the site they trust. Make sure it's the one you approved."
- **Lede:** "Hashfront catches a hijacked DeFi frontend in about a minute, blocks the signature in your users' browsers, and points them to a verified copy served from X Layer."
- **Primary CTA:** "See it live" → https://hashfront-status.vercel.app
- **Secondary CTAs:**
  - "Install the Guard" → the GitHub Release zip, or `apps/guard/README.md` if there is no release yet
  - "Protect your protocol" → the README setup section on GitHub
- **Visual:** `guard-overlay.webp` inside `FrameZoom`. It draws back from full screen into a frame as the user scrolls.
- **Nav:** logo (`hashfront-mark-256.png` from `apps/web/public`), How it works, FAQ, GitHub, and the "See it live" button.

### 6.2 Proof: verified evidence, no testimonials

There are no customer quotes or logos. Show these instead, each linked to its source:
- **"Live on X Layer mainnet":**
  - ReleaseGate `0xAF96…80F6`
  - TapeOut circuit #4 on processor #409
  - the verified copy on DeWEB
- **"Hijack to onchain alert in about a minute":**
  - measured 51 s, 44 s and 65 s
  - link to `docs/evidence-okx-gateway-alert.md` on GitHub
- **"Sent through the OKX Onchain Gateway":** the alert tx and OKX order id (Nov 30)
- **"8 h, 960 checks, 0 false alerts outside the drill":** link to `docs/metrics.md`
- **"Open source, MIT, tested":** the unit and e2e counts from the README test table, copied exactly
- **"Built on":** X Layer · TapeOut · DeWEB · TapeSend · OKX Onchain OS, as **text badges**. Don't use other companies' logos unless their brand kit allows it.

Layout: a row of stat cards. Optional: `ParallaxGallery` with the real screens from section 5, never stock images.

### 6.3 Problem, with `RemembersList`
- **Lead line, fixed:** "A hijacked frontend…"
- **Rows that scroll past it:**
  - "looks exactly like yours"
  - "asks for an unlimited approval"
  - "sends it to the attacker"
  - "never touches your contracts"
  - "is found by users first"
- **Below it, a small incident table copied from the README "The problem, with numbers":**
  - only the rows and figures that are there, with their source links
  - the README's caution line about unsettled figures
- **Close with one sentence:** "Contract audits don't cover the website. Most teams find out from their users."

### 6.4 Solution, with `WhereList`

Use 6 features. Each row has a title, a one-line benefit and a real screen.

| # | Title | Benefit | Screen |
|---|---|---|---|
| 1 | Releases approved on chain | 2 of 3 maintainers and a timelock, enforced by a TapeOut policy circuit on X Layer. A stolen deploy key can't ship a release. | `approve-scan.webp` |
| 2 | Watched every 30 seconds | Every file the site serves is compared with the approved bytes on chain. A changed file opens an incident on the second check. | `status-ok.webp` |
| 3 | Alerts users, not just the team | Telegram plus an onchain TapeSend alert with fixed text and no links, so the alert itself can't be phished. | `telegram-alert.webp` / `oklink-alert.webp` |
| 4 | Blocks the signature | The Hashfront Guard extension checks each page file by file and rejects wallet signing on a hijacked site. | `guard-overlay.webp` |
| 5 | A copy the attacker can't touch | The last approved release is served from DeWEB on X Layer, so users can keep going safely. | `verified-copy.webp` |
| 6 | Am I affected? | Names the attacker's address and revokes risky approvals in one step, using OKX's security API. | `revoke.webp` |

### 6.5 How it works, with `CardStack`

Three cards stack as the user scrolls:
1. **Approve:** the team runs `hashfront init`, then maintainers approve each release on chain.
2. **Watch:** the watcher compares the live site with the approved release, and the Guard checks every page in the user's browser.
3. **Warn and recover:** a mismatch sends alerts on Telegram and on chain, the Guard blocks signing, and users open the verified copy. When the site is restored, one all-clear goes out.

Each card holds its real screen.

### 6.6 FAQ, with `ExpandGroup`

These are real questions. Keep the answers honest and short, taken from the README limits.
1. **Does Hashfront touch our contracts?** No. It never pauses or calls your contracts. It warns users and blocks signing in the Guard.
2. **What does it catch?** A host or domain serving a changed app. Say that the live demo is a hosting compromise on `vercel.app`, and that DNS, certificate and registry signals need your own domain.
3. **What if a user doesn't have the Guard?** They still get the Telegram and onchain alerts, and the verified copy link. The Guard only protects people who installed it.
4. **Can a false alarm lock users out?** No. An open alert on a site that matches its release only shows a warning banner (F5).
5. **What does it cost?** The free tier is a self-hosted watcher. Copy the paid plans and prices from `docs/business.md`, marked (est.) exactly as they are there.
6. **Is the Guard in the Chrome Web Store?** Not yet. Install it from the GitHub Release (load unpacked).
7. **Which chain?** X Layer: release approvals, alerts and the verified copy all live there.
8. **Is it open source?** Yes, MIT, on GitHub.

### 6.7 Final CTA
- **Headline:** "Know before your users do."
- **Buttons:** "See it live" (primary) and "Protect your protocol" (secondary).

### 6.8 Footer
- One line: "Hashfront is a hackathon project for X Layer TapeOut Accelerate. Figures are measured on our own demo protocol."
- Links: status page, verified copy, GitHub, README.
- Credits: "Some motion adapted from Skiper UI (skiper-ui.com), free version" and "Icons: Iconoir (MIT)".

## 7. Motion and accessibility

**Which components to use:**
- **Use:** `FrameZoom`, `RemembersList`, `WhereList`, `CardStack`, `ExpandGroup`, `AnimatedLink` and `SmoothScroll`, all from the `.md` file and adapted.
- **Skip:**
  - `Preloader`: it delays the first view, and judges are impatient
  - `Tooltip` and `Input`: the page needs neither
  - `ExpandCards`: optional, only if a section needs it

**Rules every section must follow:**
- Every effect turns off under `prefers-reduced-motion`. Keep each component's existing reduced-motion branches.
- No layout shift: images have a fixed `width`/`height` or `aspect-ratio`.
- Works at 375 px with no horizontal scroll.
- One `<h1>`; sections use `<h2>`.
- Visible focus rings; all buttons and links reachable by keyboard.
- `<title>Hashfront — frontend integrity for X Layer</title>`, a meta description with the pitch, and an Open Graph image (`guard-overlay.webp` cropped to 1200×630).
- Performance:
  - lazy-load every image below the hero
  - JS bundle under about 250 KB gzip
  - Lighthouse mobile scores of at least 90 for Performance and Accessibility (the user checks once, or Claude checks with the browser)

## 8. Gate

Run from `hashfront/`:
```powershell
npm run typecheck
npm test
npm run build -w apps/landing
```

Then:
- Open the built page with `npx vite preview` in `apps/landing`.
- Check at 375 px and at 1440 px, with reduced motion on and off.
- Click every link and confirm none is broken.

## 9. Done means

- `apps/landing` builds; all 7 sections are there in order with real screens; every claim links to its source.
- The contrast test passes; reduced motion works; mobile works.
- One commit on `feat/landing`, authored by `syther069`, with no attribution.
- `docs/internal/PLAN-fixes.md` gets one row, "Landing page", and README gets a "Website" link once it is deployed.
- Nothing is deployed or pushed until the user says yes.
- **The final message, in Hinglish, tells the user:**
  1. the packages added
  2. which screenshots they must supply (the Telegram one)
  3. the Vercel steps: New Project → import the repo → Root Directory `apps/landing` → Framework Vite → Deploy
