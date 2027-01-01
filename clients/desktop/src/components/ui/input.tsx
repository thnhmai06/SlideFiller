/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: input.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { ComponentProps } from "react";
import { classNames } from "@/components/ui/class-names";

export type InputProps = ComponentProps<"input"> & { mono?: boolean };

/** A text input; `mono` for paths and other machine text. */
export function Input({ mono, className, ...rest }: InputProps) {
  return <input className={classNames("sg-input", mono && "sg-input--mono", className)} {...rest} />;
}
