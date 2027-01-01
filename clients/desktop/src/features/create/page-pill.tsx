/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: page-pill.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { ComponentProps } from "react";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { WHOLE_ONLY } from "@/components/ui/whole-only";
import { formatNumber } from "@/lib/format";
import { useWords } from "@/services/services";

type PagePillProps = Omit<ComponentProps<"input">, "type" | "min" | "max"> & {
  total: number;
  /** `undefined`: there is no slide to go to on that side. */
  onPrevious?: () => void;
  onNext?: () => void;
};

/** The number of a slide between the buttons to its neighbours. The other props are those of the field. The
 * buttons keep the focus at the first and last slide, as those of the zoom do. */
export function PagePill({ total, onPrevious, onNext, ...field }: PagePillProps) {
  const text = useWords().rules.peek;
  return (
    <span className="kit-peek__pill kit-peek__pages">
      <IconButton label={text.previous} size={28} aria-disabled={!onPrevious || undefined} onClick={onPrevious}>
        <Icon name="chevron-left" size={16} />
      </IconButton>
      <input
        {...WHOLE_ONLY}
        className="kit-num"
        type="number"
        min={1}
        max={total}
        onFocus={(event) => event.target.select()}
        {...field}
      />
      <span className="small">/ {formatNumber(total)}</span>
      <IconButton label={text.next} size={28} aria-disabled={!onNext || undefined} onClick={onNext}>
        <Icon name="chevron-right" size={16} />
      </IconButton>
    </span>
  );
}
