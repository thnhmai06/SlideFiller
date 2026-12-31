/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: whole-only.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { ComponentProps } from "react";

/** For a number input that takes digits only: it would else take signs, dots and exponents. */
export const WHOLE_ONLY: ComponentProps<"input"> = {
  inputMode: "numeric",
  step: 1,
  onBeforeInput: (event) => {
    const { data } = event.nativeEvent as InputEvent;
    if (data && /\D/.test(data)) event.preventDefault();
  },
  onPaste: (event) => {
    if (/\D/.test(event.clipboardData.getData("text"))) event.preventDefault();
  },
};
