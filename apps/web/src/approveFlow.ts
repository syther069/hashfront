// The approve page as one state, and the list of reasons the Approve button is disabled. Pure functions, so every
// combination is tested without a browser (test/approveflow.test.ts). The page puts the state in `data-state`.
import type { TxState } from "./txFlow.ts";

export interface BlockerInputs {
  cancelled: boolean;
  activated: boolean;
  migrated: boolean;
  /** the loaded manifest recomputes to the onchain root */
  verified: boolean;
  isConnected: boolean;
  /** which maintainer slot (0..2) the connected wallet holds, if any */
  slot: number | undefined;
  /** the connected wallet's short form, for the message */
  shortAddress: string;
  alreadyApproved: boolean;
  /** set while the OKX scan flags the transaction and the maintainer has not acknowledged it */
  scanBlock: string | undefined;
  wrongChain: boolean;
  chainName: string;
  walletReady: boolean;
}

/** Why Approve is disabled, in the order they are shown. An empty list means the button can be used. */
export function approveBlockers(i: BlockerInputs): string[] {
  const out: string[] = [];
  if (i.cancelled || i.activated || i.migrated) out.push(i.cancelled ? "this release was cancelled" : i.activated ? "this release is already live" : "this gate was migrated");
  if (!i.verified) out.push("load the release's manifest.json and let it verify against the onchain root");
  if (!i.isConnected) out.push("connect a maintainer wallet");
  else if (i.slot === undefined) out.push(`the connected wallet ${i.shortAddress} is not a maintainer of this gate`);
  else if (i.alreadyApproved) out.push(`M${i.slot + 1} already approved this release`);
  if (i.scanBlock) out.push(i.scanBlock);
  if (i.wrongChain) out.push(`switch the wallet to ${i.chainName}`);
  else if (i.isConnected && !i.walletReady) out.push("waiting for the wallet");
  return out;
}

export type ApproveState =
  | { k: "loading" }
  | { k: "ready"; blockers: string[] } // blockers is empty when Approve can be used
  | { k: "needsAck"; warning: string }
  | { k: "signing" }
  | { k: "sent"; hash: string }
  | { k: "done"; text: string }
  | { k: "failed"; error: string };

/** One state for the whole page. A running or finished transaction wins; otherwise the blockers decide. */
export function approveState(i: { loading: boolean; blockers: string[]; scanBlock: string | undefined; tx: TxState }): ApproveState {
  if (i.loading) return { k: "loading" };
  switch (i.tx.k) {
    case "pending":
      return i.tx.hash ? { k: "sent", hash: i.tx.hash } : { k: "signing" };
    case "done":
      return { k: "done", text: i.tx.text };
    case "failed":
      return { k: "failed", error: i.tx.error };
    default: {
      const others = i.blockers.filter((b) => b !== i.scanBlock);
      if (others.length === 0 && i.scanBlock) return { k: "needsAck", warning: i.scanBlock };
      return { k: "ready", blockers: i.blockers };
    }
  }
}
