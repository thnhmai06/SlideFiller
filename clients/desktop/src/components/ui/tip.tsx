/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: tip.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { Icon } from "./icon";

/** A small sign that explains the word beside it, while it has the pointer or the focus. */
export function Tip({ text }: { text: string }) {
  return (
    <button type="button" className="kit-tip" aria-label={text} data-tip={text}>
      <Icon name="info" size={14} />
    </button>
  );
}
