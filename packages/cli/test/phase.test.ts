import { test } from "node:test";
import assert from "node:assert/strict";
import { phaseLabel, releasePhase, type PhaseInput } from "../src/phase.ts";

const gate = { liveRelease: 1n, frozen: false, migrated: false };
const base: PhaseInput = { id: 2n, approvalCount: 0, totalChunks: 4, uploadedChunks: 0, sealedAt: 0n, cancelled: false, activated: false };
const at = (over: Partial<PhaseInput>, g = gate, allow?: boolean) => releasePhase({ ...base, ...over }, g, allow);

test("a release moves through the phases in the gate's order", () => {
  assert.equal(at({}).phase, "awaiting-approvals");
  assert.match(at({ approvalCount: 1 }).next, /1 more maintainer approval /);
  assert.equal(at({ approvalCount: 2 }).phase, "uploading");
  assert.equal(at({ approvalCount: 2, uploadedChunks: 4 }).phase, "ready-to-seal");
  assert.equal(at({ approvalCount: 2, uploadedChunks: 4, sealedAt: 100n }).phase, "sealed");
  assert.equal(at({ approvalCount: 2, uploadedChunks: 4, sealedAt: 100n }, gate, true).phase, "ready");
});

test("no upload without 2 approvals, even if chunks were counted (the gate refuses writeChunk)", () => {
  assert.equal(at({ approvalCount: 1, uploadedChunks: 2 }).phase, "awaiting-approvals");
});

test("live, retired, cancelled and outdated releases", () => {
  assert.equal(at({ id: 1n, activated: true }).phase, "live");
  assert.equal(at({ id: 1n, activated: true }, { ...gate, liveRelease: 3n }).phase, "retired");
  assert.equal(at({ cancelled: true, approvalCount: 3 }).phase, "cancelled");
  // never activated and not newer than the live one: activate() would revert with NotNewer
  assert.equal(at({ id: 1n, approvalCount: 3, uploadedChunks: 4, sealedAt: 5n }, { ...gate, liveRelease: 1n }).phase, "outdated");
});

test("a frozen or migrated gate blocks the release, and says why", () => {
  const sealed = { approvalCount: 3, uploadedChunks: 4, sealedAt: 100n };
  const frozen = at(sealed, { ...gate, frozen: true }, true);
  assert.equal(frozen.phase, "sealed");
  assert.match(frozen.next, /frozen/);
  const moved = at(sealed, { ...gate, migrated: true }, true);
  assert.equal(moved.phase, "outdated");
  assert.match(moved.next, /migrated/);
});

test("labels keep the words the status page used before (sealed, uploading n/m)", () => {
  const r = { ...base, approvalCount: 2, uploadedChunks: 1 };
  assert.equal(phaseLabel(r, "uploading"), "uploading 1/4");
  assert.equal(phaseLabel(r, "sealed"), "sealed");
  assert.match(phaseLabel(r, "ready"), /^sealed/);
});
