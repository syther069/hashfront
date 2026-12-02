import { test } from "node:test";
import assert from "node:assert/strict";
import { approveBlockers, approveState, type BlockerInputs } from "../src/approveFlow.ts";
import { IDLE } from "../src/txFlow.ts";

const ok = (o: Partial<BlockerInputs> = {}): BlockerInputs => ({
  cancelled: false,
  activated: false,
  migrated: false,
  verified: true,
  isConnected: true,
  slot: 0,
  shortAddress: "0xA451…c59A",
  alreadyApproved: false,
  scanBlock: undefined,
  wrongChain: false,
  chainName: "X Layer",
  walletReady: true,
  ...o,
});

test("no blockers when a maintainer with a verified manifest is on the right chain", () => {
  assert.deepEqual(approveBlockers(ok()), []);
});

test("each blocker has its own text", () => {
  assert.deepEqual(approveBlockers(ok({ cancelled: true })), ["this release was cancelled"]);
  assert.deepEqual(approveBlockers(ok({ activated: true })), ["this release is already live"]);
  assert.deepEqual(approveBlockers(ok({ migrated: true })), ["this gate was migrated"]);
  assert.deepEqual(approveBlockers(ok({ verified: false })), ["load the release's manifest.json and let it verify against the onchain root"]);
  assert.deepEqual(approveBlockers(ok({ isConnected: false, slot: undefined, walletReady: false })), ["connect a maintainer wallet"]);
  assert.deepEqual(approveBlockers(ok({ slot: undefined })), ["the connected wallet 0xA451…c59A is not a maintainer of this gate"]);
  assert.deepEqual(approveBlockers(ok({ alreadyApproved: true, slot: 1 })), ["M2 already approved this release"]);
  assert.deepEqual(approveBlockers(ok({ scanBlock: "acknowledge the OKX security warning" })), ["acknowledge the OKX security warning"]);
  assert.deepEqual(approveBlockers(ok({ wrongChain: true })), ["switch the wallet to X Layer"]);
  assert.deepEqual(approveBlockers(ok({ walletReady: false })), ["waiting for the wallet"]);
});

test("blockers keep their order, and a wrong chain hides the 'waiting for the wallet' line", () => {
  const all = approveBlockers(ok({ cancelled: true, verified: false, slot: undefined, scanBlock: "scan", wrongChain: true, walletReady: false }));
  assert.deepEqual(all, [
    "this release was cancelled",
    "load the release's manifest.json and let it verify against the onchain root",
    "the connected wallet 0xA451…c59A is not a maintainer of this gate",
    "scan",
    "switch the wallet to X Layer",
  ]);
});

test("a cancelled release wins over a live one in the closed message", () => {
  assert.deepEqual(approveBlockers(ok({ cancelled: true, activated: true })), ["this release was cancelled"]);
});

test("the page state: loading, ready with blockers, ready with none", () => {
  assert.deepEqual(approveState({ loading: true, blockers: [], scanBlock: undefined, tx: IDLE }), { k: "loading" });
  assert.deepEqual(approveState({ loading: false, blockers: ["connect a maintainer wallet"], scanBlock: undefined, tx: IDLE }), { k: "ready", blockers: ["connect a maintainer wallet"] });
  assert.deepEqual(approveState({ loading: false, blockers: [], scanBlock: undefined, tx: IDLE }), { k: "ready", blockers: [] });
});

test("needsAck only when the scan warning is the one thing in the way", () => {
  assert.deepEqual(approveState({ loading: false, blockers: ["scan"], scanBlock: "scan", tx: IDLE }), { k: "needsAck", warning: "scan" });
  assert.deepEqual(approveState({ loading: false, blockers: ["connect a maintainer wallet", "scan"], scanBlock: "scan", tx: IDLE }).k, "ready");
});

test("a running or finished transaction decides the state", () => {
  const base = { loading: false, blockers: [], scanBlock: undefined };
  assert.deepEqual(approveState({ ...base, tx: { k: "pending", label: "approve" } }), { k: "signing" });
  assert.deepEqual(approveState({ ...base, tx: { k: "pending", label: "approve", hash: "0x1" } }), { k: "sent", hash: "0x1" });
  assert.deepEqual(approveState({ ...base, tx: { k: "done", text: "Approved in 0x1" } }), { k: "done", text: "Approved in 0x1" });
  assert.deepEqual(approveState({ ...base, tx: { k: "failed", error: "the gate refused: NotMaintainer" } }), { k: "failed", error: "the gate refused: NotMaintainer" });
  assert.deepEqual(approveState({ ...base, tx: { k: "confirm" } }), { k: "ready", blockers: [] }, "asking to cancel does not change the page state");
});
