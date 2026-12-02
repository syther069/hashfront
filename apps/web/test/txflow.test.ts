import { test } from "node:test";
import assert from "node:assert/strict";
import { IDLE, isPending, txReducer, type TxEvent, type TxState } from "../src/txFlow.ts";

const run = (events: TxEvent[], from: TxState = IDLE) => events.reduce(txReducer, from);

test("the happy path: idle, start, sent, mined", () => {
  assert.deepEqual(run([{ t: "start", label: "revoke" }]), { k: "pending", label: "revoke" });
  assert.deepEqual(run([{ t: "start", label: "revoke" }, { t: "sent", hash: "0xabc" }]), { k: "pending", label: "revoke", hash: "0xabc" });
  assert.deepEqual(run([{ t: "start", label: "revoke" }, { t: "sent", hash: "0xabc" }, { t: "mined", text: "Revoked" }]), { k: "done", text: "Revoked" });
});

test("a failure ends the flow, and the user can start again", () => {
  const failed = run([{ t: "start", label: "approve" }, { t: "failed", error: "the gate refused: NotMaintainer" }]);
  assert.deepEqual(failed, { k: "failed", error: "the gate refused: NotMaintainer" });
  assert.deepEqual(txReducer(failed, { t: "start", label: "approve" }), { k: "pending", label: "approve" }, "retry after a failure");
});

test("progress changes the label of a running flow only", () => {
  const p = run([{ t: "start", label: "Revoking 0 of 3…" }, { t: "progress", label: "Revoking 2 of 3…" }]);
  assert.deepEqual(p, { k: "pending", label: "Revoking 2 of 3…" });
  assert.deepEqual(txReducer(IDLE, { t: "progress", label: "x" }), IDLE);
});

test("confirm is offered from idle, done and failed, and start goes on from it", () => {
  for (const from of [IDLE, { k: "done", text: "t" } as TxState, { k: "failed", error: "e" } as TxState]) {
    assert.deepEqual(txReducer(from, { t: "confirm" }), { k: "confirm" });
  }
  assert.deepEqual(run([{ t: "confirm" }, { t: "start", label: "cancel" }]), { k: "pending", label: "cancel" });
  assert.deepEqual(run([{ t: "confirm" }, { t: "reset" }]), IDLE, "Keep it");
});

test("impossible events are ignored: no busy-and-done, no result without a start", () => {
  const pending = run([{ t: "start", label: "a" }]);
  assert.deepEqual(txReducer(pending, { t: "start", label: "b" }), pending, "a second start while running");
  assert.deepEqual(txReducer(pending, { t: "confirm" }), pending, "no confirm while running");
  assert.deepEqual(txReducer(IDLE, { t: "mined", text: "x" }), IDLE);
  assert.deepEqual(txReducer(IDLE, { t: "failed", error: "x" }), IDLE);
  assert.deepEqual(txReducer(IDLE, { t: "sent", hash: "0x1" }), IDLE);
  const done: TxState = { k: "done", text: "t" };
  assert.deepEqual(txReducer(done, { t: "failed", error: "late" }), done, "a late failure cannot overwrite a finished flow");
  assert.deepEqual(txReducer(done, { t: "mined", text: "again" }), done);
  assert.deepEqual(txReducer(IDLE, { t: "confirm" }), { k: "confirm" });
  assert.deepEqual(txReducer({ k: "confirm" }, { t: "mined", text: "x" }), { k: "confirm" });
});

test("reset returns every state to idle, and only pending counts as pending", () => {
  for (const s of [{ k: "confirm" }, { k: "pending", label: "x" }, { k: "done", text: "t" }, { k: "failed", error: "e" }] as TxState[]) {
    assert.deepEqual(txReducer(s, { t: "reset" }), IDLE);
  }
  assert.equal(isPending({ k: "pending", label: "x" }), true);
  assert.equal(isPending(IDLE), false);
  assert.equal(isPending({ k: "done", text: "t" }), false);
});
