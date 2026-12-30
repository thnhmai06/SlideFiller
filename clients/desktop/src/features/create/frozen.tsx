import type { ReactNode } from "react";
import { useLocked } from "./draft-context";

/** The controls that edit the draft. They are disabled while it is locked, and the layout is as without it. */
export function Frozen({ children }: { children: ReactNode }) {
  return (
    <fieldset className="kit-frozen" disabled={useLocked()}>
      {children}
    </fieldset>
  );
}
