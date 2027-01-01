/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: sheet-place.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { memo, useState } from "react";
import { keyOf } from "./runs";
import { SheetItem, type SheetItemProps } from "./sheet-item";

/**
 * The place of a worksheet in its list. A workbook can have thousands, so each is an empty row of the same height until it
 * comes near, and stays drawn from then on. The empty row takes part in dragging like any other.
 */
export const SheetPlace = memo(function SheetPlace({ near, ...props }: SheetItemProps & { near: boolean }) {
  const [drawn, setDrawn] = useState(near);
  if (near && !drawn) setDrawn(true);
  if (near || drawn) return <SheetItem {...props} />;
  return (
    <div
      className="kit-run__item kit-run__file"
      data-drag={props.draggable ? "" : undefined}
      data-sheet={keyOf({
        run: props.run,
        template: props.template,
        workbook: props.workbook,
        worksheet: props.worksheet.name,
      })}
    >
      <div className="kit-run__head" data-level={3} />
    </div>
  );
});
