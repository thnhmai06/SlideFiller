/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: file-menu.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { classNames } from "@/components/ui/class-names";
import { Icon } from "@/components/ui/icon";
import { fileName, folderOf, shortFolder } from "@/lib/paths";
import { useWords } from "@/services/services";

type FileMenuProps = {
  label: string;
  /** The files that can be chosen here. With none the button opens the file dialog at once. */
  loaded: string[];
  onChoose: (path: string) => void;
  onBrowse: () => void;
  className?: string;
};

/** A button that adds a file: one the run has loaded, or another from the file dialog. */
export function FileMenu({ label, loaded, onChoose, onBrowse, className }: FileMenuProps) {
  const text = useWords().create;
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = () => root.current?.querySelector<HTMLElement>(":scope > .sg-btn");
  const items = () => [...(root.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
  const shown = open && loaded.length > 0;
  useEffect(() => {
    if (shown) root.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }, [shown]);

  const close = () => {
    setOpen(false);
    button()?.focus();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (!shown) {
      if (event.key === "ArrowDown" && loaded.length) {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }
    const all = items();
    const at = all.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1 + all.length, Home: 0, End: all.length - 1 }[event.key];
    if (event.key === "Escape") close();
    else if (to !== undefined) all[to % all.length]?.focus();
    else return;
    event.preventDefault();
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the keys come from the button and the items inside.
    <div
      ref={root}
      className={classNames("sg-dropdown kit-addfile", className)}
      onKeyDown={onKeyDown}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <Button
        variant="primary"
        aria-haspopup={loaded.length ? "menu" : undefined}
        aria-expanded={loaded.length ? shown : undefined}
        // WebKit focuses no clicked button: the menu would lose the focus, close, and open again with the click.
        onMouseDown={(event) => shown && event.preventDefault()}
        onClick={() => {
          if (shown) close();
          else if (loaded.length) setOpen(true);
          else onBrowse();
        }}
      >
        <Icon name="add" size={16} />
        <span>{label}</span>
        {loaded.length ? <Icon name="chevron-down" size={16} /> : null}
      </Button>
      {shown ? (
        <div className="sg-dropdown__menu" role="menu" aria-label={label}>
          {loaded.map((path) => (
            <button
              key={path}
              type="button"
              role="menuitem"
              tabIndex={-1}
              className="sg-dropdown__opt"
              title={path}
              onClick={() => {
                close();
                onChoose(path);
              }}
            >
              <span className="mono">{fileName(path)}</span>
              <span className="kit-addfile__folder small muted">{shortFolder(folderOf(path))}</span>
            </button>
          ))}
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            className="sg-dropdown__opt kit-addfile__other"
            onClick={() => {
              close();
              onBrowse();
            }}
          >
            <Icon name="add" size={16} />
            <span>{text.otherFile}</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
