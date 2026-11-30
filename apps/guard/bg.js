// Background service worker: reads the Hashfront status feed of each protected site (cached 20 s) for the content
// scripts and the popup, and shows OK, WARN or ALERT on the toolbar icon. The pages never fetch a feed themselves.
importScripts("config.js", "lib.js");

const G = self.HashfrontGuard;
const ttl = () => (typeof self.HF_CONFIG.cacheMs === "number" ? self.HF_CONFIG.cacheMs : 20_000);
const cache = new Map(); // statusUrl -> { at, status }

async function readStatus(site) {
  const hit = cache.get(site.statusUrl);
  if (hit && Date.now() - hit.at < ttl()) return hit.status;
  let status = null;
  try {
    const res = await fetch(site.statusUrl, { cache: "no-store" });
    if (res.ok) status = await res.json();
  } catch {
    // feed unreachable: callers treat null as "unknown" and never block on it
  }
  cache.set(site.statusUrl, { at: Date.now(), status });
  return status;
}

function originOf(url) {
  try {
    return new URL(url).origin;
  } catch {
    return "";
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || msg.type !== "status") return false;
  // A content script asks for its own page (the browser says which); the popup names the active tab's origin.
  const origin = sender.tab ? sender.origin || originOf(sender.url) : typeof msg.origin === "string" ? msg.origin : "";
  const site = G.siteFor(self.HF_CONFIG, origin);
  if (!site) {
    sendResponse({ status: null, config: null, protected: false, sites: self.HF_CONFIG.sites.map((s) => s.name || s.origin) });
    return false;
  }
  readStatus(site).then((status) => {
    sendResponse({ status, config: site, protected: true });
    const s = status && (status.status !== "alert" && status.alertOpen === true ? "warn" : status.status);
    const tabId = sender.tab && sender.tab.id;
    if (tabId !== undefined) {
      chrome.action.setBadgeText({ tabId, text: status ? (s === "alert" ? "ALERT" : s === "warn" ? "WARN" : s === "ok" ? "OK" : "?") : "" });
      chrome.action.setBadgeBackgroundColor({ tabId, color: s === "alert" ? "#c62828" : s === "warn" ? "#b26a00" : "#2e7d32" });
    }
  });
  return true; // async response
});
