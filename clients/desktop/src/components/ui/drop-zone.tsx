/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: drop-zone.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { type ComponentProps, type ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { classNames } from "@/components/ui/class-names";

export type DropZoneProps = ComponentProps<"div"> & {
  label: string;
  hint?: string;
  /** What the button that picks files says, or a control of its own when there is no `onPick`. */
  action: ReactNode;
  onPick?: () => void;
  /** Gets file names only: files never travel through the app, the daemon reads them by path. */
  onFiles?: (names: string[]) => void;
};

/** A drop target for files with a button for the same job. */
export function DropZone({ label, hint, action, onPick, onFiles, className, ...rest }: DropZoneProps) {
  const [over, setOver] = useState(false);
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: dropping is the pointer way; the button is the keyboard one.
    <div
      className={classNames("sg-drop", over && "is-over", className)}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        onFiles?.(Array.from(event.dataTransfer.files, (file) => file.name));
      }}
      {...rest}
    >
      <div className="sg-drop__text">
        <strong>{label}</strong>
        {hint ? <span className="small muted">{hint}</span> : null}
      </div>
      {onPick ? (
        <Button variant="primary" onClick={onPick}>
          {action}
        </Button>
      ) : (
        action
      )}
    </div>
  );
}
