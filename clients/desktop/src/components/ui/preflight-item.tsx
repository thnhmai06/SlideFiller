/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: preflight-item.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { ComponentProps, ReactNode } from "react";
import { classNames } from "@/components/ui/class-names";
import { Icon } from "@/components/ui/icon";

const ICONS = { ok: "checkmark-circle", warn: "warning", block: "error-circle" } as const;

export type PreflightItemProps = ComponentProps<"div"> & {
  /** `warn` runs but replaces a file, `block` cannot run until fixed. */
  level?: keyof typeof ICONS;
  /** The accessible name of the icon. */
  levelLabel: string;
  path: string;
  /** A few words on what is wrong. */
  problem?: string;
  /** What the file is made from. */
  source?: ReactNode;
  hint?: ReactNode;
  /** Stands at the right, such as the number of slides. */
  aside?: ReactNode;
};

/** One planned output file and what is wrong with it. */
export function PreflightItem({
  level = "ok",
  levelLabel,
  path,
  problem,
  source,
  hint,
  aside,
  className,
  ...rest
}: PreflightItemProps) {
  return (
    <div className={classNames("sg-preflight", `sg-preflight--${level}`, className)} {...rest}>
      <span className="sg-preflight__icon">
        <Icon name={ICONS[level]} size={18} filled={level !== "ok"} title={levelLabel} />
      </span>
      <span className="sg-preflight__body">
        <span className="sg-preflight__path">
          {path}
          {problem ? <span className="sg-preflight__code">{problem}</span> : null}
        </span>
        {source ? <span className="sg-preflight__hint">{source}</span> : null}
        {hint ? <span className="sg-preflight__hint">{hint}</span> : null}
      </span>
      {aside ? <span className="sg-preflight__aside">{aside}</span> : null}
    </div>
  );
}
