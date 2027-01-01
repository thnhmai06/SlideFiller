/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: page-head.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import type { IconName } from "@/components/ui/icon-data";

export type PageHeadProps = { icon: IconName; title: string; subtitle: string; children?: ReactNode };

/** The heading of a page, with its actions at the right. */
export function PageHead({ icon, title, subtitle, children }: PageHeadProps) {
  return (
    <header className="kit-pagehead">
      <div className="kit-pagehead__text">
        <h2>
          <Icon name={icon} size={22} />
          {title}
        </h2>
        <span className="small muted">{subtitle}</span>
      </div>
      {children ? <div className="kit-pagehead__actions">{children}</div> : null}
    </header>
  );
}
