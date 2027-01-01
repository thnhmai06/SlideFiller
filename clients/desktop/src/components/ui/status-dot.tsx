/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: status-dot.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { ComponentProps } from "react";
import { classNames } from "@/components/ui/class-names";

export type StatusDotProps = ComponentProps<"span"> & {
  tone?: "neutral" | "accent" | "info" | "success" | "warning" | "danger";
  pulse?: boolean;
};

/** A small dot that reinforces a state said elsewhere. */
export function StatusDot({ tone = "neutral", pulse, className, ...rest }: StatusDotProps) {
  return <span className={classNames("sg-dot", `sg-dot--${tone}`, pulse && "sg-dot--pulse", className)} {...rest} />;
}
