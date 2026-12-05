// Copy to clipboard as a small state machine: idle -> copied | failed -> idle (after RESET_MS). One timer per button,
// so quick repeated clicks never reset each other early. The page shows the state in `data-copy`, for agents and tests.
import { useCallback, useEffect, useRef, useState } from "react";

export type CopyState = "idle" | "copied" | "failed";
export const RESET_MS = 2000;

/** Writes the text; "failed" when there is no clipboard (an http page, an old browser) or the browser refuses. */
export async function copyText(text: string, clipboard: Pick<Clipboard, "writeText"> | undefined = globalThis.navigator?.clipboard): Promise<Exclude<CopyState, "idle">> {
  if (!clipboard) return "failed";
  try {
    await clipboard.writeText(text);
    return "copied";
  } catch {
    return "failed";
  }
}

export function useCopy(): [CopyState, (text: string) => void] {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = useCallback((text: string) => {
    void copyText(text).then((next) => {
      clearTimeout(timer.current);
      setState(next);
      timer.current = setTimeout(() => setState("idle"), RESET_MS);
    });
  }, []);
  return [state, copy];
}
