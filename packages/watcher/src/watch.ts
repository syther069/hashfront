// One check, and the polling loop around it.
import type { Context } from "@hashfront/cli/context";
import { readReleaseFile, readSnapshot } from "./chain.ts";
import { compare, sha256, type AllowList, type Verdict } from "./compare.ts";
import { fetchServed, type FetchOptions } from "./fetchSite.ts";
import { findSuspects } from "./triage.ts";
import { loadManifests } from "./manifests.ts";
import { checkSignals, type SignalConfig, type SignalsReport } from "./signals/index.ts";
import { errorText } from "./signals/util.ts";

export interface WatchConfig {
  site: URL;
  manifestsDir: string;
  allow?: AllowList;
  fetch?: FetchOptions;
  /** DNS, certificate and OnchainOS signals (step 8); omitted means off */
  signals?: SignalConfig;
}

export interface CheckResult {
  verdict: Verdict;
  checkedAt: Date;
  durationMs: number;
  /** releases near the live one that have no manifest, so "host behind" and similar can't be recognised */
  missingManifests: bigint[];
  rejectedManifests: { file: string; reason: string }[];
  signals?: SignalsReport;
  /** addresses in the served files that no approved file contains (only on MISMATCH; best-effort triage) */
  suspects?: string[];
  suspectsError?: string;
  /** time the chain reads took (gate, releases): the RPC part of the check */
  rpcMs: number;
}

/** Approved index.html bytes per live release id; releases never change once live. */
const indexCache = new Map<string, Uint8Array>();

export async function checkOnce(ctx: Context, cfg: WatchConfig): Promise<CheckResult> {
  const started = Date.now();
  const store = await loadManifests(cfg.manifestsDir);
  const rpcStarted = Date.now();
  const snap = await readSnapshot(ctx, store);
  const rpcMs = Date.now() - rpcStarted;

  // Fetch everything any candidate lists in one pass, so one check is one consistent view of the host.
  const paths = [snap.live, ...snap.others].flatMap((r) => r.files.map((f) => f.path));
  const served = await fetchServed(cfg.site, paths, cfg.fetch);

  let liveIndex: Uint8Array | undefined;
  const indexFile = snap.live.files.find((f) => f.path === "index.html");
  const servedRoot = served.get("index.html");
  if (indexFile && servedRoot?.ok && sha256(servedRoot.bytes) !== indexFile.sha256) {
    const key = `${ctx.gate}:${snap.live.id}`;
    liveIndex = indexCache.get(key);
    if (!liveIndex) {
      const bytes = await readReleaseFile(ctx, snap.info, snap.live.id, "index.html");
      // the registry does not check declared hashes, so only use bytes that hash to the approved value
      if (sha256(bytes) === indexFile.sha256) {
        liveIndex = bytes;
        indexCache.set(key, bytes);
      }
    }
  }

  const verdict = compare({
    siteOrigin: cfg.site.origin,
    live: snap.live,
    others: snap.others,
    served,
    ...(liveIndex ? { liveIndex } : {}),
    ...(cfg.allow ? { allow: cfg.allow } : {}),
  });
  // A signal failure must never discard the content verdict.
  let signals: SignalsReport | undefined;
  if (cfg.signals) {
    signals = await checkSignals(cfg.site, verdict.status === "MATCH", cfg.signals).catch(
      (err: unknown): SignalsReport => ({ level: "unknown", baseline: "not-recorded", baselineNote: `signals failed: ${errorText(err)}` }),
    );
  }
  let suspects: string[] | undefined;
  let suspectsError: string | undefined;
  if (verdict.status === "MISMATCH") {
    try {
      suspects = await findSuspects({ ctx, info: snap.info, live: snap.live, served, diffs: verdict.diffs, site: cfg.site, ...(cfg.fetch ? { fetch: cfg.fetch } : {}) });
    } catch (err) {
      suspectsError = errorText(err);
    }
  }
  return {
    verdict,
    checkedAt: new Date(started),
    durationMs: Date.now() - started,
    rpcMs,
    missingManifests: snap.missingManifests,
    rejectedManifests: store.rejected,
    ...(signals ? { signals } : {}),
    ...(suspects ? { suspects } : {}),
    ...(suspectsError ? { suspectsError } : {}),
  };
}

export interface LoopOptions {
  intervalMs: number;
  onResult: (r: CheckResult) => void | Promise<void>;
  /** chain or manifest problems; the loop keeps running */
  onError: (err: unknown) => void | Promise<void>;
  signal?: AbortSignal;
}

/** Runs checkOnce every interval until the signal aborts. Checks never overlap. */
export async function watchLoop(ctx: Context, cfg: WatchConfig, opts: LoopOptions): Promise<void> {
  while (!opts.signal?.aborted) {
    const started = Date.now();
    try {
      await opts.onResult(await checkOnce(ctx, cfg));
    } catch (err) {
      await opts.onError(err);
    }
    const wait = Math.max(0, opts.intervalMs - (Date.now() - started));
    await new Promise<void>((resolve) => {
      // the listener is removed when the wait ends, or a weeks-long run would pile one up per check
      const onAbort = () => (clearTimeout(t), resolve());
      const t = setTimeout(() => (opts.signal?.removeEventListener("abort", onAbort), resolve()), wait);
      opts.signal?.addEventListener("abort", onAbort, { once: true });
    });
  }
}
