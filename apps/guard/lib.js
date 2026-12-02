// Pure helpers of the Hashfront Guard. Plain JS, no build step. It loads as a classic script in the extension
// (exposes globalThis.HashfrontGuard) and as a CommonJS module under `node --test`.
(function (root) {
  "use strict";

  /** lowercase hex sha256 with a 0x prefix, the same notation as the release manifest */
  async function sha256Hex(bytes) {
    const digest = await root.crypto.subtle.digest("SHA-256", bytes);
    return "0x" + Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  }

  /**
   * The verdict for one page load.
   * @param status the /api/status feed (or null when it could not be read)
   * @param origin location.origin of the page
   * @param localRootHash sha256 of the index.html this browser just fetched (or null when that failed)
   * @returns {{block: boolean, reason: string}} reason is "alert" | "hash" | "warn" | "ok" | "unknown" | "other-site".
   *   "warn" never blocks: an onchain alert is open but the server sees the approved release, so the page shows a
   *   banner only. A stale or false alert (a stolen reporter key) can warn users, never lock them out of the real site.
   */
  function decide(status, origin, localRootHash, dom) {
    if (!status || typeof status !== "object" || typeof status.site !== "string") return { block: false, reason: "unknown" };
    if (status.site !== origin) return { block: false, reason: "other-site" };
    if (status.status === "alert") return { block: true, reason: "alert" };
    // Our own checks only count when the server saw a clean match (ok, or warn: an alert is open but the site
    // matches). While the host is merely behind a release or a CDN, the two legitimately differ and blocking would
    // be a false alarm.
    const matched = status.status === "ok" || status.status === "warn";
    // The DOM check looks at what this page actually loads, so a host that answers the Guard's own fetch with the
    // approved page (cloaking) is still caught.
    if (matched && dom && dom.ok === false) return { block: true, reason: "dom" };
    if (matched && typeof status.rootHash === "string" && status.rootHash && localRootHash && localRootHash !== status.rootHash.toLowerCase()) {
      return { block: true, reason: "hash" };
    }
    // An open onchain alert always shows the banner, also when the server could not verify the site (unknown): a
    // hijacker who makes the status server's fetch fail must not get a quiet Guard.
    if (status.status === "warn" || status.alertOpen === true) return { block: false, reason: "warn" };
    return { block: false, reason: status.status === "ok" ? "ok" : "unknown" };
  }

  /** Addresses from the feed that are safe to show: only well-formed ones, so a bad feed cannot inject text. */
  function safeSuspects(status) {
    const list = status && Array.isArray(status.suspects) ? status.suspects : [];
    return list.filter((a) => typeof a === "string" && /^0x[0-9a-fA-F]{40}$/.test(a)).slice(0, 5);
  }

  /**
   * Checks the code and styles this page loads against the files of the approved release.
   * @param page {{scripts: {src: string|null, code: string}[], styles: string[]}} what the page holds: every <script>
   *   (src, or its inline text) and every href of <link rel=stylesheet|modulepreload|preload>
   * @param origin location.origin of the page
   * @param assets the feed's approved files, {path: sha256}
   * @returns {{ok: boolean, unknown: string[]}} or null when the feed lists no files (nothing to compare with)
   *
   * Not approved: a same-origin file whose path is not in the release, any file from another origin, a data: or blob:
   * script, and an inline script with code (the approved builds have none; Vite emits none). Non-executable script
   * types (JSON, import maps) are ignored.
   */
  function checkDom(page, origin, assets) {
    if (!assets || typeof assets !== "object" || Object.keys(assets).length === 0) return null;
    const unknown = [];
    // other browser extensions (wallets) add their own files to pages; those are not the site's
    const EXTENSION = /^(chrome|moz|safari-web)-extension:$/;
    const fileOk = (ref) => {
      let u;
      try {
        u = new URL(ref, origin + "/");
      } catch {
        return false;
      }
      if (EXTENSION.test(u.protocol)) return true;
      if (u.origin !== origin) return false;
      let p;
      try {
        p = decodeURIComponent(u.pathname).replace(/^\/+/, "");
      } catch {
        return false;
      }
      return Object.prototype.hasOwnProperty.call(assets, p);
    };
    for (const s of (page && page.scripts) || []) {
      if (s.type && !/^(module|text\/javascript|application\/javascript)$/i.test(s.type)) continue;
      if (s.src) {
        if (!fileOk(s.src)) unknown.push(s.src);
      } else if (typeof s.code === "string" && s.code.trim()) {
        unknown.push("inline script");
      }
    }
    for (const href of (page && page.styles) || []) if (!fileOk(href)) unknown.push(href);
    return { ok: unknown.length === 0, unknown: unknown.slice(0, 10) };
  }

  /**
   * Last two labels of a host ("hashfront.site"), or the host itself for an IP or localhost (local e2e only).
   * A shortcut, not the Public Suffix List: two different owners under one public suffix (a.vercel.app and
   * b.vercel.app, or x.co.uk and y.co.uk) count as one domain, so such a pair is refused. That errs on the safe side.
   */
  function registrableDomain(host) {
    if (/^[\d.]+$/.test(host) || host.includes(":") || host === "localhost") return host;
    return host.split(".").slice(-2).join(".");
  }

  /**
   * The protected site whose origin is `origin`, or null. An entry counts only when its origin is an exact origin
   * (no path) and its feed URL is http(s) (plain http only for the local e2e test), so a typo in config.js cannot point
   * a site at a wrong feed.
   */
  function siteFor(config, origin) {
    const sites = config && Array.isArray(config.sites) ? config.sites : [];
    for (const s of sites) {
      if (!s || typeof s.origin !== "string" || typeof s.statusUrl !== "string") continue;
      let o;
      try {
        o = new URL(s.origin);
      } catch {
        continue;
      }
      if (o.origin !== s.origin || s.origin !== origin) continue;
      if (!/^https?:\/\//.test(s.statusUrl)) continue;
      // The feed must not share a registrable domain with the site: a registrar takeover could fake both.
      // Exception: a local address (the e2e test), which has no registrar.
      let f;
      try {
        f = new URL(s.statusUrl);
      } catch {
        continue;
      }
      const local = /^[\d.]+$/.test(o.hostname) || o.hostname === "localhost" || o.hostname.includes(":");
      if (!local && registrableDomain(f.hostname) === registrableDomain(o.hostname)) continue;
      return s;
    }
    return null;
  }

  /** Match patterns for manifest.json: the protected pages, and the hosts the background script fetches feeds from. */
  function manifestPatterns(config) {
    const sites = config && Array.isArray(config.sites) ? config.sites : [];
    const pages = [];
    const feeds = [];
    for (const s of sites) {
      if (!siteFor(config, s && s.origin)) continue;
      pages.push(`${s.origin}/*`);
      feeds.push(`${new URL(s.statusUrl).origin}/*`);
    }
    const uniq = (a) => Array.from(new Set(a));
    return { matches: uniq(pages), hostPermissions: uniq([...pages, ...feeds]) };
  }

  const api = { sha256Hex, decide, safeSuspects, checkDom, siteFor, manifestPatterns };
  root.HashfrontGuard = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
