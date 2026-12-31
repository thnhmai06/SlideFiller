/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: empty-state.tsx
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
import type { IconName } from "@/components/ui/icon-data";

export type EmptyStateProps = Omit<ComponentProps<"div">, "title"> & {
  icon?: IconName;
  title: string;
  action?: ReactNode;
};

/** A short sentence and the action that fills an empty space. */
export function EmptyState({ icon, title, action, className, children, ...rest }: EmptyStateProps) {
  return (
    <div className={classNames("sg-empty", className)} {...rest}>
      {icon ? (
        <span className="sg-empty__icon">
          <Icon name={icon} size={32} />
        </span>
      ) : null}
      <h3>{title}</h3>
      {children ? <p className="small muted">{children}</p> : null}
      {action}
    </div>
  );
}
