/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: zoom-control.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { type CSSProperties, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { WHOLE_ONLY } from "@/components/ui/whole-only";
import { useWords } from "@/services/services";
import { clampZoom, FIT, MAX_ZOOM, MIN_ZOOM, stepZoom } from "./zoom";

type Zoom = number | ((now: number) => number);

/**
 * Any whole percent between the least and the most: dragged, stepped or typed. A button with nothing to do is only
 * `aria-disabled`: a disabled one drops the focus, and the keys of the preview with it.
 */
export function ZoomControl({ zoom, onZoom }: { zoom: number; onZoom: (zoom: Zoom) => void }) {
  const text = useWords().rules.peek;
  const percent = Math.round(zoom * 100);
  // What is being typed; the zoom is taken on Enter or when the field is left, unless it changed otherwise meanwhile.
  const [draft, setDraft] = useState<{ text: string; zoom: number } | null>(null);
  if (draft && draft.zoom !== zoom) setDraft(null);
  const typed = draft?.zoom === zoom ? draft.text : null;
  const take = () => {
    if (typed) onZoom(clampZoom(Number(typed) / 100));
    setDraft(null);
  };
  const step = (steps: number) => onZoom((now) => stepZoom(now, steps));

  return (
    <span className="kit-peek__pill kit-peek__zoom">
      <IconButton
        label={text.zoomOut}
        size={28}
        title={`${text.zoomOut} (-)`}
        aria-disabled={zoom === MIN_ZOOM || undefined}
        onClick={() => step(-1)}
      >
        <Icon name="zoom-out" size={16} />
      </IconButton>
      <input
        type="range"
        className="kit-peek__range"
        min={MIN_ZOOM * 100}
        max={MAX_ZOOM * 100}
        step={1}
        value={percent}
        aria-label={text.zoomMenu}
        aria-valuetext={`${percent}%`}
        style={{ "--fill": (zoom - MIN_ZOOM) / (MAX_ZOOM - MIN_ZOOM) } as CSSProperties}
        onChange={(event) => onZoom(Number(event.target.value) / 100)}
      />
      <IconButton
        label={text.zoomIn}
        size={28}
        title={`${text.zoomIn} (+)`}
        aria-disabled={zoom === MAX_ZOOM || undefined}
        onClick={() => step(1)}
      >
        <Icon name="zoom-in" size={16} />
      </IconButton>
      <span className="kit-peek__percent">
        <input
          {...WHOLE_ONLY}
          type="number"
          min={MIN_ZOOM * 100}
          max={MAX_ZOOM * 100}
          aria-label={text.zoomMenu}
          value={typed ?? percent}
          onFocus={(event) => event.target.select()}
          onChange={(event) => setDraft({ text: event.target.value, zoom })}
          onBlur={take}
          onKeyDown={(event) => event.key === "Enter" && take()}
        />
        %
      </span>
      <IconButton
        label={text.fit}
        size={28}
        title={text.fitTip}
        aria-disabled={percent === 100 || undefined}
        onClick={() => onZoom(FIT)}
      >
        <Icon name="arrow-reset" size={16} />
      </IconButton>
    </span>
  );
}
