/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: slide-stage.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { CSSProperties, PointerEvent } from "react";
import { classNames } from "@/components/ui/class-names";
import { ShapeOverlay } from "@/components/ui/shape-overlay";
import { SlideCanvas, type SlideShape } from "@/components/ui/slide-canvas";
import type { SlideSummary } from "@/daemon/contract";
import { formatCount } from "@/lib/format";
import { useWords } from "@/services/services";
import { shapeNames } from "./draft";

const known = new WeakMap<SlideSummary, SlideShape[]>();
/** The picture shapes of a slide as the canvas draws them, from back to front. */
export function framesOf(slide: SlideSummary): SlideShape[] {
  let frames = known.get(slide);
  if (!frames) {
    frames = slide.shapes.map(({ name, x, y, width, height }, index) => {
      // A shape may reach past the slide; its frame stops at the edge.
      const left = Math.max(0, x / slide.width);
      const top = Math.max(0, y / slide.height);
      return {
        id: String(index),
        group: name,
        name,
        x: left,
        y: top,
        w: Math.max(0, Math.min(1, (x + width) / slide.width) - left),
        h: Math.max(0, Math.min(1, (y + height) / slide.height) - top),
      };
    });
    known.set(slide, frames);
  }
  return frames;
}
export const slideRatio = ({ width, height }: SlideSummary) => `${width} / ${height}`;

const percent = (value: number) => `${value * 100}%`;
const boxOf = ({ x, y, w, h }: SlideShape) => ({
  left: percent(x),
  top: percent(y),
  width: percent(w),
  height: percent(h),
});

/** What the canvas and the list of shapes beside it share: the chosen name and the one under the pointer. */
export type ShapeMarks = {
  hot: string | null;
  /** Without it the shapes only light up under the pointer. */
  setHot?: (name: string | null) => void;
  over: string | null;
  setOver: (name: string | null) => void;
  /** The shapes with a rule. */
  ruled?: ReadonlySet<string>;
};

type StageProps = ShapeMarks & {
  slide: SlideSummary;
  picture?: string;
  loading: boolean;
  failed?: string;
  label: string;
  className?: string;
  style?: CSSProperties;
};

/**
 * A slide whose picture shapes can be picked, each with its name. Where shapes overlap, each click on the same spot
 * goes one deeper, then none, then the top again. A keyboard activation names its shape itself.
 */
export function SlideStage(props: StageProps) {
  const { slide, picture, loading, failed, label, className, style, hot, setHot, over, setOver, ruled } = props;
  const words = useWords().rules.shapes;
  // One that lies wholly beside the slide has no frame on it, only its name in the list.
  const frames = framesOf(slide).filter((f) => f.w > 0 && f.h > 0);
  /** The names under the pointer, topmost first. */
  const under = (event: PointerEvent<HTMLElement> | React.MouseEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    const hits = frames.filter((f) => x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.h);
    return [...new Set(hits.reverse().map((f) => f.name))];
  };
  return (
    <div
      className={classNames("kit-slide", className)}
      style={{ "--slide-ratio": slideRatio(slide), ...style } as CSSProperties}
      title={over ?? undefined}
      onClickCapture={(event) => {
        if (!setHot || !event.detail) return;
        const hits = under(event);
        if (!hits.length) return;
        event.stopPropagation();
        setHot(hits[hot === null ? 0 : hits.indexOf(hot) + 1] ?? null);
      }}
      onPointerMove={(event) => setOver(under(event)[0] ?? null)}
      onPointerLeave={() => setOver(null)}
    >
      <SlideCanvas
        shapes={frames}
        picture={picture}
        loading={loading}
        failed={failed}
        label={label}
        pick={setHot && { selected: hot, label: words.pick, onPick: (name) => setHot(hot === name ? null : name) }}
      />
      {/* A canvas that is picked from draws these itself, on its buttons. */}
      {setHot ? null : frames.map((f) => <ShapeOverlay key={f.id} className="kit-slide__frame" style={boxOf(f)} />)}
      {frames.map((f) => (
        <span
          key={f.id}
          className={classNames("kit-peek__name", hot === f.name && "is-hot", over === f.name && "is-over")}
          aria-hidden="true"
          style={
            {
              left: percent(f.x),
              top: percent(f.y),
              maxWidth: ruled?.has(f.name) ? `calc(${percent(f.w)} - 1.5em)` : percent(f.w),
              "--frame": Math.min(f.w, f.h),
            } as CSSProperties
          }
        >
          {f.name}
        </span>
      ))}
      {frames.map((f) =>
        ruled?.has(f.name) ? (
          <span key={f.id} className="kit-slide__ruled" aria-hidden="true" style={boxOf(f)} />
        ) : null,
      )}
      {frames.map((f) =>
        over === f.name ? <span key={f.id} className="kit-slide__over" aria-hidden="true" style={boxOf(f)} /> : null,
      )}
    </div>
  );
}

/** The picture shapes of a slide by name, one per line. A state sign stands before the name, where no ellipsis cuts it. */
export function ShapeList({
  slide,
  hot,
  setHot,
  over,
  setOver,
  ruled,
  bad,
}: ShapeMarks & { slide: SlideSummary; bad?: ReadonlySet<string> }) {
  const words = useWords().rules.shapes;
  const names = shapeNames(slide.shapes);
  return (
    <>
      <strong className="kit-sec">{words.title(formatCount(names.length))}</strong>
      {names.length ? (
        <div className="kit-chips">
          {names.map((name) => {
            const chip = {
              title: name,
              className: classNames(
                "sg-chip",
                hot === name && "is-checked",
                bad?.has(name) && "is-invalid",
                over === name && "is-over",
                ruled?.has(name) && "is-ruled",
              ),
              "data-issue": bad?.has(name) ? "warn" : undefined,
              onPointerEnter: () => setOver(name),
              onPointerLeave: () => setOver(null),
            };
            const label = (
              <>
                {bad?.has(name) ? "! " : ruled?.has(name) ? <span className="sr-only">{words.ruled} </span> : null}
                {name}
              </>
            );
            return setHot ? (
              <button
                key={name}
                type="button"
                {...chip}
                aria-pressed={hot === name}
                onFocus={() => setOver(name)}
                onBlur={() => setOver(null)}
                onClick={() => setHot(hot === name ? null : name)}
              >
                {label}
              </button>
            ) : (
              <span key={name} {...chip}>
                {label}
              </span>
            );
          })}
        </div>
      ) : (
        <p className="small muted">{words.none}</p>
      )}
    </>
  );
}
