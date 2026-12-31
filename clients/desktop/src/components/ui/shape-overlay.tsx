/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: shape-overlay.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { ComponentProps } from "react";
import { classNames } from "@/components/ui/class-names";

export type ShapeOverlayProps = ComponentProps<"div"> & { state?: "assigned" | "unassigned" };

/** The outline over a shape of a slide, saying whether it has a rule. */
export function ShapeOverlay({ state = "unassigned", className, ...rest }: ShapeOverlayProps) {
  return <div className={classNames("sg-shape-overlay", `sg-shape-overlay--${state}`, className)} {...rest} />;
}
