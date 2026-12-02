# Hashfront Guard

A Manifest V3 browser extension (Chrome, Edge, Brave) that stops a wallet signature on a protected site while Hashfront says the site is hijacked. It exists because users do not check status pages: the warning has to appear on the hijacked page, before they sign.

## What it does

- Reads `GET /api/status` of the protected protocol (cached 20 s). The feed says `ok`, `warn`, `alert` or `unknown`, plus the approved hash of `index.html`. `alert` means the status server sees the host serving a mismatch right now; `warn` means an onchain alert is open but the host serves the approved release.
- On `warn`, it shows a small bar at the top ("An alert is open for this site; the page currently matches its approved release") and blocks nothing, unless its own hash check of the page fails. The same bar shows when an alert is open and the feed is `unknown` (the server could not verify the site), so making the server's fetch fail does not silence the Guard. So a stale alert, or a false one sent with a stolen reporter key, can warn users but never lock them out of the real site.
- On `alert`, it shows a full-page warning with the verified-copy link and the suspected attacker addresses, and rejects `eth_sendTransaction`, `eth_signTypedData*`, `personal_sign`, `eth_sign` and `wallet_sendCalls` with error 4001 (user rejected). Reads such as `eth_chainId` still work.
- It checks the page on its own, so a watcher or status server that was shown a clean page does not decide for the user:
  - **DOM check:** every `<script>` and every stylesheet or preload link on the page must be a file of the approved release (the feed's `assets` list). A file that is not in the release, a file from another origin, a `data:` or `blob:` script, or an inline script with code blocks signing. It reads the page the user is looking at, so a host that answers the Guard's own request with the approved page (cloaking) is still caught. Scripts or links added after load are checked too, and the first one that is not approved blocks signing from then on.
  - **Hash check:** it fetches `index.html` again and compares its sha256 with the approved one. That second request can be cloaked, so it is only a second signal.
- "I understand the risk" lifts the block for that page, with a real click only.

## Limits (read these)

- It protects only people who installed it. The real scale path is wallets reading the same `/api/status` feed; this extension is the reference for that.
- It defends against generic drainers. An attacker who builds a page to beat the Guard (for example by unwrapping the provider, or using a wallet that bypasses `window.ethereum`, `window.okxwallet` and EIP-6963) is not stopped.
- If the feed is down or unclear, it never blocks (fail open). A feed that says `unknown` (host behind, CDN changes) disables the hash check to avoid false alarms.
- The feed must live on a different registrable domain than the protected site, so a registrar takeover can't fake both. `siteFor` ignores a config entry whose feed shares the site's registrable domain (local addresses excepted, for the e2e test).
- Legacy `send` and `sendAsync` are wrapped like `request` (reads pass, signing is rejected with 4001), on `window.ethereum`, `window.okxwallet`, EIP-6963 providers, and `phantom.ethereum`, `bitkeep.ethereum`, `coinbaseWalletExtension` and `trustwallet` when they appear within 30 s. A Guard-aware attacker can still use a wallet API the Guard does not know; it is a reference for wallets to read the same feed.
- The DOM check needs a build without inline scripts (the Vite default). Code a page loads with `import()` or `eval`, without a new `<script>` or `<link>`, is not seen, and neither are changed bytes in a file with an approved name (the file names are content-hashed, and the status server checks the bytes). Files that other browser extensions (wallets) add from their own `chrome-extension://` origin are ignored; an inline script another extension leaves on the page would cause a block, which "I understand the risk" lifts.
- The two content scripts hand a secret to each other at start. This works whichever script the browser runs first (tested both orders in Edge); other browsers are untested.

## Install (unpacked)

1. `npm run pack:guard`, or use `dist/hashfront-guard.zip` from the GitHub Release; unzip it.
2. Open `chrome://extensions` (or `edge://extensions`), turn on Developer mode, choose "Load unpacked" and pick the folder.

It is not on the Chrome Web Store.

## Protect another site

The protected sites are a list in `config.js`. Each entry has the site's exact origin, the protocol's Hashfront feed (`/api/status`), its verified copy and its status page:

```js
{ name: "Your protocol", origin: "https://app.example.org", statusUrl: "https://your-status.example/api/status", verifiedCopyUrl: "https://<n>-<c>-<p>.tapekit.org/", statusPageUrl: "https://your-status.example/" }
```

Then run `npm run guard:manifest`. It writes the same sites into `manifest.json`, because the browser only runs the Guard on pages it lists there. A unit test fails while the two lists differ, and `npm run pack:guard` refuses to pack.

The background script picks the feed by the page's origin. A page whose origin is not listed is never touched. The popup says "not protected" on any other tab.

## Tests

```bash
npm test -w apps/guard          # request filter, verdict logic, DOM check, hash, site list and manifest sync
npm run test:e2e -w apps/guard  # loads the real extension in Edge/Chrome against local good and hijack builds
```
