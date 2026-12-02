// Runs in the PAGE's JavaScript world at document_start, before any page script. It wraps wallet providers so that,
// while Hashfront says the site is hijacked, signing requests are rejected with EIP-1193 error 4001 (user rejected).
//
// Page scripts can read everything in this world, so the way back to "allowed" is guarded by a secret that guard.js
// (the isolated world) hands over in a single event before any page script has run. A hijacked page can ask for a
// block (harmless) but cannot lift one. It can still unwrap or avoid the wrap if it knows about the Guard and targets
// it; the Guard defends against generic drainers, not against an attacker built to beat it.
(function () {
  "use strict";
  // The only list of signing methods in the extension. It lives here because this script runs in the page's world, where
  // lib.js is not available (the browser loads a file only once per page, and lib.js is needed in the isolated world).
  // test/guard-main.test.js runs this very file against a fake wallet and states the expected methods itself.
  const SIGNING = new Set([
    "eth_sendTransaction", "eth_sendRawTransaction", "eth_sign", "personal_sign", "eth_signTypedData",
    "eth_signTypedData_v3", "eth_signTypedData_v4", "wallet_sendCalls", "wallet_sendTransaction",
  ]);
  const HOLD_MS = 4000; // how long a signing request waits for the verdict before it is let through

  let secret = null;
  let verdict = "pending"; // "pending" | "block" | "allow"
  let release = () => {};
  const decided = new Promise((resolve) => (release = resolve));

  window.addEventListener("hf-init", (e) => {
    if (secret === null && typeof e.detail === "string" && e.detail.length >= 32) {
      secret = e.detail;
      window.dispatchEvent(new CustomEvent("hf-ack"));
    }
  });
  window.addEventListener("hf-verdict", (e) => {
    let d;
    try {
      d = JSON.parse(e.detail);
    } catch {
      return;
    }
    if (d && d.block === true) verdict = "block";
    else if (d && d.block === false && secret !== null && d.secret === secret) verdict = "allow";
    else return;
    release(verdict);
  });

  async function currentVerdict() {
    if (verdict !== "pending") return verdict;
    const timeout = new Promise((resolve) => setTimeout(() => resolve("timeout"), HOLD_MS));
    const v = await Promise.race([decided, timeout]);
    return v === "timeout" ? verdict : v;
  }

  function blockError() {
    const err = new Error("Hashfront Guard: this site does not match its approved release. Signing is blocked.");
    err.code = 4001;
    return err;
  }

  // The methods a legacy call asks for: send("eth_x", params), send({method}), or a JSON-RPC batch [{method}, ...]
  function methodsOf(first) {
    if (typeof first === "string") return [first];
    if (Array.isArray(first)) return first.map((p) => p && p.method);
    return [first && first.method];
  }

  // Legacy send / sendAsync (MetaMask-style providers still support them): the same block as request(). Reads pass
  // straight through, unchanged. A blocked call fails through the callback when there is one, else as a rejection.
  function wrapLegacy(provider, name) {
    if (typeof provider[name] !== "function") return;
    const original = provider[name].bind(provider);
    const guarded = function legacy(...args) {
      if (!methodsOf(args[0]).some((m) => SIGNING.has(m))) return original(...args);
      const cb = typeof args[args.length - 1] === "function" ? args[args.length - 1] : null;
      const run = currentVerdict().then((v) => {
        if (v !== "block") return original(...args);
        const err = blockError();
        if (cb) return void cb(err);
        throw err;
      });
      if (!cb) return run;
      run.catch((e) => cb(e));
      return undefined;
    };
    try {
      Object.defineProperty(provider, name, { value: guarded, configurable: true, writable: true });
    } catch {
      // a frozen provider cannot be wrapped
    }
  }

  function wrap(provider) {
    if (!provider || typeof provider.request !== "function" || provider.__hashfrontGuard) return;
    wrapLegacy(provider, "send");
    wrapLegacy(provider, "sendAsync");
    const original = provider.request.bind(provider);
    const guarded = async function request(args) {
      if (args && SIGNING.has(args.method) && (await currentVerdict()) === "block") {
        throw blockError();
      }
      return original(args);
    };
    try {
      Object.defineProperty(provider, "request", { value: guarded, configurable: true, writable: true });
      Object.defineProperty(provider, "__hashfrontGuard", { value: true });
    } catch {
      // a frozen provider cannot be wrapped; the Guard then cannot protect that wallet
    }
  }

  // The isolated script may have started before this one and sent its secret into the void: say hello, and it answers.
  // Both content scripts run before any page script, so no page script can be listening for the answer.
  window.dispatchEvent(new CustomEvent("hf-hello"));

  // window.ethereum and window.okxwallet (the demo dapp prefers the latter): wrap what is there, what is assigned later,
  // and what appears by other means (polled for 30 s: other wallets inject under their own names)
  for (const name of ["ethereum", "okxwallet"]) {
    let current = window[name];
    wrap(current);
    try {
      Object.defineProperty(window, name, {
        configurable: true,
        get: () => current,
        set: (v) => {
          current = v;
          wrap(v);
        },
      });
    } catch {
      // the property is locked by something that ran before us
    }
  }
  let polls = 0;
  const poll = setInterval(() => {
    for (const name of ["ethereum", "okxwallet"]) {
      wrap(window[name]);
      if (Array.isArray(window[name] && window[name].providers)) window[name].providers.forEach(wrap);
    }
    // other known injected namespaces (not defined here, so a wallet's own feature checks stay untouched)
    wrap(window.phantom && window.phantom.ethereum);
    wrap(window.bitkeep && window.bitkeep.ethereum);
    wrap(window.coinbaseWalletExtension);
    wrap(window.trustwallet);
    if (++polls > 120) clearInterval(poll);
  }, 250);

  // EIP-6963: our listener is registered first, so the provider object is wrapped before the dapp sees the event
  window.addEventListener("eip6963:announceProvider", (e) => wrap(e.detail && e.detail.provider));
})();
