// One transaction flow as a state machine. The pages used to keep it as separate flags ({busy, done, error}, three copies
// in Affected.tsx and busy + result + confirmCancel in Approve.tsx), which allowed impossible mixes such as "busy and done".
// Here a flow is in exactly one state, and an event that makes no sense in that state is ignored.
import { useReducer, type Dispatch } from "react";

export type TxState =
  | { k: "idle" }
  | { k: "confirm" }
  | { k: "pending"; label: string; hash?: string }
  | { k: "done"; text: string }
  | { k: "failed"; error: string };

export type TxEvent =
  | { t: "confirm" } // ask "are you sure?" before a destructive action
  | { t: "start"; label: string } // the user chose to go on; the wallet or the chain is now being waited for
  | { t: "progress"; label: string } // a longer action moves on (for example "Revoking 2 of 5…")
  | { t: "sent"; hash: string } // the wallet signed and broadcast
  | { t: "mined"; text: string } // the action finished
  | { t: "failed"; error: string }
  | { t: "reset" };

export const IDLE: TxState = { k: "idle" };

export function txReducer(s: TxState, e: TxEvent): TxState {
  switch (e.t) {
    case "confirm":
      return s.k === "idle" || s.k === "done" || s.k === "failed" ? { k: "confirm" } : s;
    case "start":
      return s.k === "pending" ? s : { k: "pending", label: e.label };
    case "progress":
      return s.k === "pending" ? { ...s, label: e.label } : s;
    case "sent":
      return s.k === "pending" ? { ...s, hash: e.hash } : s;
    case "mined":
      return s.k === "pending" ? { k: "done", text: e.text } : s;
    case "failed":
      return s.k === "pending" ? { k: "failed", error: e.error } : s;
    case "reset":
      return IDLE;
  }
}

export function useTxFlow(): [TxState, Dispatch<TxEvent>] {
  return useReducer(txReducer, IDLE);
}

export const isPending = (s: TxState): boolean => s.k === "pending";
