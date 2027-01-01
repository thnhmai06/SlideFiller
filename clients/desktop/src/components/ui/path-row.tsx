/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: path-row.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

export type PathRowProps = {
  value: string;
  copyHint: string;
  doneLabel: string;
  openLabel: string;
  onOpen: () => void;
};

/** A path that a click copies. */
export function CopyPath({ value, copyHint, doneLabel }: Pick<PathRowProps, "value" | "copyHint" | "doneLabel">) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => setDone(false), 1500);
    return () => clearTimeout(timer);
  }, [done]);
  const copy = () =>
    navigator.clipboard.writeText(value).then(
      () => setDone(true),
      () => {}, // refused by the system
    );
  return (
    <span className="kit-pathrow__value">
      <button type="button" className="kit-pathrow__copy mono" title={copyHint} onClick={copy}>
        {value}
      </button>
      <span className="kit-pathrow__done" role="status">
        {done ? (
          <>
            <Icon name="checkmark" size={14} /> {doneLabel}
          </>
        ) : null}
      </span>
    </span>
  );
}

/** A path that a click copies, with a button that shows it in the file manager. */
export function PathRow({ openLabel, onOpen, ...path }: PathRowProps) {
  return (
    <div className="kit-pathrow">
      <CopyPath {...path} />
      <Button variant="tertiary" className="sg-btn--sm" onClick={onOpen}>
        <Icon name="folder-open" size={14} /> <span>{openLabel}</span>
      </Button>
    </div>
  );
}
