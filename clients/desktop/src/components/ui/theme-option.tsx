/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: theme-option.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { ComponentProps, ReactNode } from "react";
import { classNames } from "@/components/ui/class-names";

export type ThemeOptionProps = ComponentProps<"button"> & { checked?: boolean; preview: ReactNode };

/** A theme to choose, shown by a preview above its name. */
export function ThemeOption({ checked = false, preview, className, children, ...rest }: ThemeOptionProps) {
  return (
    <button type="button" aria-pressed={checked} className={classNames("sg-theme-option", className)} {...rest}>
      <span style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)", alignItems: "center" }}>
        {preview}
        <span className="small">{children}</span>
      </span>
    </button>
  );
}
