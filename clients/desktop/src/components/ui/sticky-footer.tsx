import type { ComponentProps, ReactNode } from "react";
import { classNames } from "@/components/ui/class-names";

export type StickyFooterProps = ComponentProps<"div"> & {
  summary?: ReactNode;
  /** What the primary action started is being sent: a light runs round the footer. */
  busy?: boolean;
};

/** Totals at the left and the primary action at the right, pinned to the bottom of a scroll area. */
export function StickyFooter({ summary, busy = false, className, children, ...rest }: StickyFooterProps) {
  return (
    <div className={classNames("sg-footbar", className)} aria-busy={busy} {...rest}>
      {busy ? (
        <svg className="sg-footbar__beam" aria-hidden="true">
          <rect pathLength={100} />
          <rect pathLength={100} />
          <rect pathLength={100} />
        </svg>
      ) : null}
      <div className="sg-footbar__sum">{summary}</div>
      <div className="sg-footbar__act">{children}</div>
    </div>
  );
}
