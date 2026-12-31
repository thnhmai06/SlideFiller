/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: icon-button.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { ComponentProps } from "react";
import { classNames } from "@/components/ui/class-names";

export type IconButtonProps = ComponentProps<"button"> & { label: string; size?: number; active?: boolean };

/** A square button that shows only an icon; `label` is its name and tooltip. */
export function IconButton({ label, size = 36, active = false, className, ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active ? true : undefined}
      className={classNames("sg-iconbtn", active && "is-active", className)}
      style={{ width: size, height: size }}
      {...rest}
    />
  );
}
