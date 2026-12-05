// The release lifecycle as one pure function, so the CLI, its JSON output and the status page name a release's state
// the same way and say what has to happen next. It mirrors ReleaseGate.sol: writeChunk needs 2 approvals under the
// current epoch, seal needs every chunk, activate needs a sealed, newer, uncancelled release that the policy circuit
// allows (not frozen, and timelock + 2 of 3, or 3 of 3).

export type ReleasePhase =
  | "awaiting-approvals"
  | "uploading"
  | "ready-to-seal"
  | "sealed"
  | "ready"
  | "live"
  | "retired"
  | "outdated"
  | "cancelled";

/** The fields of a release this needs (ReleaseState from ./gate.ts has them all). */
export interface PhaseInput {
  id: bigint;
  approvalCount: number;
  totalChunks: number;
  uploadedChunks: number;
  sealedAt: bigint;
  cancelled: boolean;
  activated: boolean;
}

export interface PhaseGate {
  liveRelease: bigint;
  frozen: boolean;
  migrated: boolean;
}

/**
 * `wouldAllow` is the gate's own answer for a sealed release (wouldAllow(id)); without it a sealed release stays
 * "sealed". `next` is one sentence for people and agents: what has to happen before the release moves on.
 */
export function releasePhase(r: PhaseInput, gate: PhaseGate, wouldAllow?: boolean): { phase: ReleasePhase; next: string } {
  if (r.cancelled) return { phase: "cancelled", next: "Cancelled by a maintainer; it can never go live." };
  if (r.activated) {
    return r.id === gate.liveRelease
      ? { phase: "live", next: "The website should serve exactly this release." }
      : { phase: "retired", next: "Was live; a newer release replaced it." };
  }
  if (gate.migrated) return { phase: "outdated", next: "The gate was migrated to a new holder; no release can go live here." };
  if (r.id <= gate.liveRelease) return { phase: "outdated", next: "Can't go live: a newer release is already live." };
  if (r.approvalCount < 2) {
    const missing = 2 - r.approvalCount;
    return { phase: "awaiting-approvals", next: `Needs ${missing} more maintainer approval${missing === 1 ? "" : "s"} before the files can be uploaded.` };
  }
  if (r.uploadedChunks < r.totalChunks) return { phase: "uploading", next: `The uploader writes the approved chunks (${r.uploadedChunks}/${r.totalChunks}).` };
  if (r.sealedAt === 0n) return { phase: "ready-to-seal", next: "Every chunk is on chain; the uploader seals the release, which starts the timelock." };
  if (gate.frozen) return { phase: "sealed", next: "The gate is frozen: unfreezing needs all 3 maintainers." };
  if (wouldAllow === true) return { phase: "ready", next: "The policy circuit allows it: anyone can activate it now." };
  return { phase: "sealed", next: "Waits for the timelock to end, or for a 3rd approval." };
}

/** A short label for a pill or a table cell. */
export function phaseLabel(r: PhaseInput, phase: ReleasePhase): string {
  switch (phase) {
    case "awaiting-approvals":
      return `needs approvals (${r.approvalCount}/2)`;
    case "uploading":
      return `uploading ${r.uploadedChunks}/${r.totalChunks}`;
    case "ready-to-seal":
      return "uploaded";
    case "ready":
      return "sealed · ready to go live";
    default:
      return phase;
  }
}
