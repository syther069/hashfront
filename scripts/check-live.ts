// Fetches the status feed of each protected site in apps/guard/config.js and fails when the feed's `site` is not the
// site's origin (then the Guard never blocks: decide() returns "other-site"). Run it before recording or by hand.
import { readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";

const dir = path.resolve(import.meta.dirname, "../apps/guard");
const sandbox: { self: { HF_CONFIG?: { sites: { origin: string; statusUrl: string }[] } } } = { self: {} };
vm.runInNewContext(readFileSync(path.join(dir, "config.js"), "utf8"), sandbox);

let bad = 0;
for (const s of sandbox.self.HF_CONFIG?.sites ?? []) {
  try {
    const r = await fetch(s.statusUrl, { signal: AbortSignal.timeout(10_000) });
    const j = (await r.json()) as { site?: string; status?: string };
    const site = (j.site ?? "").replace(/\/$/, "");
    const ok = r.ok && site === s.origin;
    console.log(`${ok ? "ok  " : "FAIL"} ${s.statusUrl} -> site=${j.site} status=${j.status} (want ${s.origin})`);
    if (!ok) bad++;
  } catch (e) {
    console.log(`FAIL ${s.statusUrl} -> ${(e as Error).message}`);
    bad++;
  }
}
process.exitCode = bad ? 1 : 0;
