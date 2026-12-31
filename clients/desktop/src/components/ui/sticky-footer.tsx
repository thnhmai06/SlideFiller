/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: sticky-footer.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { classNames } from "@/components/ui/class-names";

/** How long the light takes to go round once, in milliseconds. */
export const ROUND = 750;

/* A stroke cannot fade along its path, so the light is many strokes that end at the same point, each a bit shorter. */
const TAILS = Array.from({ length: 24 }, (_, i) => 24 - i);

export type StickyFooterProps = ComponentProps<"div"> & {
  summary?: ReactNode;
  /** What the primary action started is being sent: a light goes round the footer until it is over. */
  busy?: boolean;
};

/** Totals at the left and the primary action at the right, pinned to the bottom of a scroll area. */
export function StickyFooter({ summary, busy = false, className, children, ...rest }: StickyFooterProps) {
  return (
    <div className={classNames("sg-footbar", className)} aria-busy={busy} {...rest}>
      {busy ? (
        <svg className="sg-footbar__beam" aria-hidden="true" style={{ "--round": `${ROUND}ms` } as CSSProperties}>
          {TAILS.map((tail) => (
            <rect key={tail} pathLength={100} style={{ "--tail": tail } as CSSProperties} />
          ))}
        </svg>
      ) : null}
      <div className="sg-footbar__sum">{summary}</div>
      <div className="sg-footbar__act">{children}</div>
    </div>
  );
}

/** The light that crosses the primary action while it is ready. It goes inside the button. */
export const Shine = () => <span className="sg-footbar__shine" aria-hidden="true" />;
