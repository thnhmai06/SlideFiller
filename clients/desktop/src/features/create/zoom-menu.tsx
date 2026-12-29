import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { formatPercent } from "@/lib/format";
import { useWords } from "@/services/services";
import { FIT, ZOOM_CHOICES } from "./zoom";

/** The zoom in percent. It opens the zooms that can be chosen at once. */
export function ZoomMenu({ zoom, onChoose }: { zoom: number; onChoose: (zoom: number) => void }) {
  const text = useWords().rules.peek;
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const items = () => [...(root.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
  useEffect(() => {
    if (open) root.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }, [open]);

  const close = () => {
    setOpen(false);
    root.current?.querySelector<HTMLElement>(":scope > .sg-btn")?.focus();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (!open) return;
    const all = items();
    const at = all.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1 + all.length, Home: 0, End: all.length - 1 }[event.key];
    if (event.key === "Escape") {
      event.stopPropagation(); // the dialog around the menu stays open
      close();
    } else if (to !== undefined) all[to % all.length]?.focus();
    else return;
    event.preventDefault();
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the keys come from the button and the items inside.
    <div
      ref={root}
      className="sg-dropdown kit-peek__zoom"
      onKeyDown={onKeyDown}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <Button
        className="sg-btn--sm"
        aria-label={`${text.zoomMenu}: ${formatPercent(zoom)}`}
        title={text.zoomMenu}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {formatPercent(zoom)}
      </Button>
      {open ? (
        <div className="sg-dropdown__menu" role="menu" aria-label={text.zoomMenu}>
          {ZOOM_CHOICES.map((choice) => (
            <button
              key={choice}
              type="button"
              role="menuitem"
              tabIndex={-1}
              className="sg-dropdown__opt"
              title={choice === FIT ? text.fitTip : undefined}
              onClick={() => {
                close();
                onChoose(choice);
              }}
            >
              {choice === FIT ? text.fit : formatPercent(choice)}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
