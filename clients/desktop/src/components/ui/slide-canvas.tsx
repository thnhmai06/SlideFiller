/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: slide-canvas.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { type ComponentProps, useState } from "react";
import { classNames } from "@/components/ui/class-names";
import { ShapeOverlay } from "@/components/ui/shape-overlay";
import { Skeleton } from "@/components/ui/skeleton";

/** A picture shape of a slide, placed in 0..1 coordinates. */
export type SlideShape = {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Shapes of one group are picked together, under this id. */
  group?: string;
};

export type SlidePick = {
  selected: string | null;
  /** The accessible name of the button over a picture shape. */
  label: (name: string) => string;
  onPick: (id: string) => void;
};

export type SlideCanvasProps = Omit<ComponentProps<"div">, "children"> & {
  shapes: SlideShape[];
  label: string;
  /** The picture of the slide, under the shapes. */
  picture?: string;
  /** The picture is still on its way. */
  loading?: boolean;
  /** Said in place of a picture that cannot be drawn. */
  failed?: string;
  /** Makes each picture shape a button. */
  pick?: SlidePick;
};

const place = ({ x, y, w, h }: SlideShape) => ({
  left: `${x * 100}%`,
  top: `${y * 100}%`,
  width: `${w * 100}%`,
  height: `${h * 100}%`,
});

/** The picture of a slide with the frames of its picture shapes. A skeleton stands for one on its way. */
export function SlideCanvas(props: SlideCanvasProps) {
  const { shapes, label, pick, picture, loading = false, failed, className, ...rest } = props;
  // A picture stays until the next can be seen.
  const [pictured, setPictured] = useState(false);
  if (pictured && !picture) setPictured(false);
  const [broken, setBroken] = useState<string>();
  if (broken && !picture) setBroken(undefined); // it is drawn again, under the same address
  const waiting = !pictured && (picture ? broken !== picture : loading);
  return (
    // An image may not hold buttons, so a canvas that is picked from is a group.
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: both roles take a name.
    <div
      className={classNames("sg-canvas", className)}
      role={pick ? "group" : "img"}
      aria-label={failed ? `${label}: ${failed}` : label}
      aria-busy={waiting || undefined}
      {...rest}
    >
      {picture && broken !== picture ? (
        <img
          className="sg-canvas__picture"
          src={picture}
          alt=""
          draggable={false}
          decoding="async"
          onLoad={() => setPictured(true)}
          onError={() => {
            setPictured(false);
            setBroken(picture);
          }}
        />
      ) : null}
      {failed ? <span className="sg-canvas__failed">{failed}</span> : null}
      {waiting ? <Skeleton className="sg-canvas__wait" height="100%" radius={0} /> : null}
      {waiting ? null : shapes.map((shape) => <div key={shape.id} className="sg-canvas__shape" style={place(shape)} />)}
      {pick
        ? shapes.map((shape) => {
            const key = shape.group ?? shape.id;
            const selected = key === pick.selected;
            return (
              <button
                key={shape.id}
                type="button"
                aria-label={pick.label(shape.name)}
                aria-pressed={selected}
                className="sg-canvas__pick"
                style={place(shape)}
                onClick={() => pick.onPick(key)}
              >
                <ShapeOverlay
                  state={selected ? "assigned" : "unassigned"}
                  style={{
                    position: "absolute",
                    inset: 0,
                    background: selected ? "color-mix(in oklch,var(--accent) 18%,transparent)" : undefined,
                  }}
                />
              </button>
            );
          })
        : null}
    </div>
  );
}
