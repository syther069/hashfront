import { test } from "node:test";
import assert from "node:assert/strict";
import { copyText } from "../src/copy.ts";

test("copying: copied when the clipboard takes it, failed when there is none or it refuses", async () => {
  let got = "";
  assert.equal(await copyText("0xabc", { writeText: async (t: string) => void (got = t) }), "copied");
  assert.equal(got, "0xabc");
  assert.equal(await copyText("0xabc", undefined), "failed");
  assert.equal(await copyText("0xabc", { writeText: async () => Promise.reject(new Error("NotAllowedError")) }), "failed");
});
