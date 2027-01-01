/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: slide-thumb.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { ComponentProps } from "react";
import { classNames } from "@/components/ui/class-names";
import { SlideCanvas, type SlideShape } from "@/components/ui/slide-canvas";

export type SlideThumbProps = Omit<ComponentProps<"button">, "children" | "onSelect"> & {
  index: number;
  /** The accessible name of the picture, such as the slide and its number. */
  label: string;
  shapes: SlideShape[];
  picture?: string;
  loading?: boolean;
  failed?: string;
  selected?: boolean;
  /** Why it cannot be chosen. It is greyed then, and still reached by keyboard, so it can be read. */
  note?: string;
  onSelect?: () => void;
};

/** One slide of the template picker: its picture and its number. */
export function SlideThumb(props: SlideThumbProps) {
  const { index, label, shapes, picture, loading, failed, selected, note, onSelect, className, ...rest } = props;
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-disabled={note ? true : undefined}
      className={classNames("sg-thumb", selected && "is-selected", className)}
      onClick={onSelect}
      {...rest}
    >
      <SlideCanvas shapes={shapes} label={label} picture={picture} loading={loading} failed={failed} />
      <span className="sg-thumb__n">{index}</span>
      {note ? <span className="sg-thumb__note">{note}</span> : null}
    </button>
  );
}
