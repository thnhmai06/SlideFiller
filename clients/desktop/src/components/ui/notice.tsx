/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: notice.tsx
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

const ICONS = { info: "info", ok: "checkmark-circle", warn: "warning", danger: "error-circle" } as const;

export type NoticeProps = ComponentProps<"div"> & { tone?: keyof typeof ICONS; action?: ReactNode };

/** A message that stays in the flow; it does not time out. */
export function Notice({ tone = "info", action, className, children, ...rest }: NoticeProps) {
  return (
    <div
      className={classNames("sg-notice", `sg-notice--${tone}`, className)}
      role={tone === "danger" ? "alert" : "status"}
      {...rest}
    >
      <Icon name={ICONS[tone]} size={18} filled={tone !== "info"} />
      <span className="sg-notice__text">{children}</span>
      {action}
    </div>
  );
}
