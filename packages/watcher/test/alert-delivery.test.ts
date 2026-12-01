// Delivery paths of the audit fixes (F16): team notices must pass the no-link filter, a broadcast alert is never
// resent because its receipt is slow, and the watch loop does not pile up abort listeners.
import { test } from "node:test";
import assert from "node:assert/strict";
import { getEventListeners } from "node:events";
import type { Context } from "@hashfront/cli/context";
import { observationOf } from "../src/alerts/index.ts";
import { findLink } from "../src/alerts/telegram.ts";
import { sendTapeSend } from "../src/alerts/tapesend.ts";
import { watchLoop, type CheckResult } from "../src/watch.ts";
import type { SignalsReport } from "../src/signals/index.ts";

const H = (n: number) => `0x${n.toString(16).padStart(64, "0")}` as const;
const GATE = "0x00000000000000000000000000000000000000aa";

test("certificate and registry notices carry domain names that Telegram will still send", () => {
  const signals = {
    level: "alert",
    baseline: "compared",
    ct: { level: "alert", findings: [{ severity: "alert", message: "new certificate from an unknown issuer (Shady CA)", issuer: "Shady CA", hosts: ["app.hashswap.test", "*.evil.example"] }] },
    registry: { level: "alert", errors: [], findings: [{ severity: "alert", field: "nameservers", message: "registry nameservers changed: ns1.cloudflare.com -> ns1.evil.net" }] },
  } as unknown as SignalsReport;
  const o = observationOf({ verdict: { status: "MATCH", observed: H(1) }, checkedAt: new Date(), signals } as unknown as CheckResult);
  assert.equal(findLink(o.ctNotice ?? "link.example"), undefined, o.ctNotice);
  assert.equal(findLink(o.registryNotice ?? "link.example"), undefined, o.registryNotice);
  assert.match(o.ctNotice ?? "", /app\[\.\]hashswap\[\.\]test/, "names stay readable");
  assert.match(o.registryNotice ?? "", /ns1\[\.\]evil\[\.\]net/);
});

function fakeCtx(receipt: () => Promise<unknown>) {
  let sends = 0;
  const ctx = {
    gate: GATE,
    account: { address: "0x00000000000000000000000000000000000000bb" },
    publicClient: { simulateContract: async () => ({ request: {} }), waitForTransactionReceipt: receipt },
    walletClient: { writeContract: async () => (sends++, H(9)) },
  } as unknown as Context;
  return { ctx, sends: () => sends };
}

test("a broadcast alert whose receipt times out counts as sent, so it is never sent twice", async () => {
  const { ctx, sends } = fakeCtx(async () => {
    throw new Error("timed out");
  });
  const r = await sendTapeSend(ctx, 1, H(2), [H(3)]);
  assert.equal(r.tx, H(9));
  assert.equal(r.route, "rpc");
  assert.equal(r.delivered, undefined, "no counts without a receipt");
  assert.equal(sends(), 1);
});

test("a mined revert is a failure, so the next check retries it", async () => {
  const { ctx } = fakeCtx(async () => ({ status: "reverted", logs: [] }));
  await assert.rejects(sendTapeSend(ctx, 1, H(2), [H(3)]), /reverted/);
});

test("the watch loop keeps at most one abort listener however many checks run", async () => {
  const stop = new AbortController();
  let checks = 0;
  let most = 0;
  await watchLoop({} as Context, { site: new URL("https://x.test/"), manifestsDir: "does-not-exist" }, {
    intervalMs: 1,
    signal: stop.signal,
    onResult: () => {},
    onError: () => {
      most = Math.max(most, getEventListeners(stop.signal, "abort").length);
      if (++checks === 20) stop.abort();
    },
  });
  assert.equal(checks, 20);
  assert.ok(most <= 1, `abort listeners held: ${most}`);
});
