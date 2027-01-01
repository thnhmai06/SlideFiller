/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: button.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { ComponentProps } from "react";
import { classNames } from "@/components/ui/class-names";

export type ButtonProps = ComponentProps<"button"> & { variant?: "primary" | "tertiary" | "danger" };

/** A push button. */
export function Button({ variant = "tertiary", type = "button", className, ...rest }: ButtonProps) {
  return <button type={type} className={classNames("sg-btn", `sg-btn--${variant}`, className)} {...rest} />;
}
