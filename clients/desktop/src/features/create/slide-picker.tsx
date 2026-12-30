import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { AtRoot } from "@/components/ui/at-root";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import type { SlideShape } from "@/components/ui/slide-canvas";
import { SlideThumb } from "@/components/ui/slide-thumb";
import { WHOLE_ONLY } from "@/components/ui/whole-only";
import type { SlideSummary } from "@/daemon/contract";
import { formatCount, formatNumber } from "@/lib/format";
import { useWords } from "@/services/services";
import { useDraft, useLocked } from "./draft-context";
import { usePeekZoom } from "./peek-zoom";
import { useInView, useSlidePreview } from "./slide-previews";
import { framesOf, ShapeList, SlideStage, slideRatio } from "./slide-stage";
import { FIT, MAX_ZOOM, stepZoom } from "./zoom";
import { ZoomMenu } from "./zoom-menu";

const inRange = (text: string, total: number) => {
  const number = Number(text);
  return Number.isInteger(number) && number >= 1 && number <= total ? number : null;
};

const NONE: SlideShape[] = [];

type ThumbProps = {
  path: string;
  modified: number | null;
  slide: SlideSummary;
  index: number;
  total: number;
  selected: boolean;
  /** Another box has it. */
  taken: boolean;
  /** The chosen one still opens the preview; no other can be chosen. */
  locked: boolean;
  onSelect: (slide: number) => void;
};
/** Asks for its picture while it is in view. */
const Thumb = memo(function Thumb({
  path,
  modified,
  slide,
  index,
  total,
  selected,
  taken,
  locked,
  onSelect,
}: ThumbProps) {
  const words = useWords().rules.template;
  const [ref, seen] = useInView();
  const [picture, failed] = useSlidePreview({ path, modified }, total, index, seen);
  return (
    <SlideThumb
      ref={ref}
      index={index}
      label={words.slide(index)}
      shapes={seen ? framesOf(slide) : NONE}
      picture={picture}
      loading={seen && !picture && !failed}
      failed={failed ? words.noPreview : undefined}
      // The canvas is 16:9 unless told otherwise.
      style={{ "--slide-ratio": slideRatio(slide) } as React.CSSProperties}
      selected={selected}
      title={selected ? words.previewThis : undefined}
      note={taken && !selected ? words.taken : undefined}
      onSelect={() => onSelect(index)}
      aria-disabled={!selected && (locked || taken) ? true : undefined}
    />
  );
});

type PickerProps = {
  path: string;
  modified: number | null;
  slides: SlideSummary[];
  /** 0: none yet. */
  chosen: number;
  /** The slides of this file that other boxes have. */
  taken: ReadonlySet<number>;
  onSelect: (slide: number) => void;
};

/**
 * Picks the slide by thumbnail or by number. The number applies on Enter or when the box is left, so typing 12 never
 * picks 1 first.
 */
export function SlidePicker({ path, modified, slides, chosen, taken, onSelect }: PickerProps) {
  const words = useWords().rules.template;
  const total = slides.length;
  const [text, setText] = useState(String(chosen || ""));
  const [of, setOf] = useState(chosen);
  const [peek, setPeek] = useState(false);
  const locked = useLocked();
  const draft = useDraft();
  if (of !== chosen) {
    setOf(chosen);
    setText(String(chosen || ""));
  }
  const typed = inRange(text, total);
  const used = typed !== null && typed !== chosen && taken.has(typed);
  const commit = () => {
    if (typed && typed !== chosen && !used) onSelect(typed);
    else if (!text) setText(String(chosen || ""));
  };

  const strip = useRef<HTMLDivElement>(null);
  /** A clicked slide stays where it is: the strip must not move under the pointer. */
  const clicked = useRef(false);
  useEffect(() => {
    const element = strip.current;
    const item = element?.children[chosen - 1] as HTMLElement | undefined;
    if (element && item && !clicked.current) {
      const from = item.getBoundingClientRect().left - element.getBoundingClientRect().left;
      element.scrollLeft += from - (element.clientWidth - item.offsetWidth) / 2;
    }
    clicked.current = false;
  }, [chosen]);
  useEffect(() => {
    const element = strip.current;
    if (!element) return;
    // React's wheel listener is passive: it cannot stop the page.
    const sideways = (event: WheelEvent) => {
      if (!event.deltaY || element.scrollWidth <= element.clientWidth) return;
      event.preventDefault();
      element.scrollLeft += event.deltaY;
    };
    element.addEventListener("wheel", sideways, { passive: false });
    return () => element.removeEventListener("wheel", sideways);
  }, []);

  const latest = useRef({ chosen, taken, onSelect });
  latest.current = { chosen, taken, onSelect };
  const press = useCallback(
    (slide: number) => {
      if (slide === latest.current.chosen) return setPeek(true);
      // Read from the store, so the thumbnails need not be drawn anew with another function.
      if (draft.store.getState().locked || latest.current.taken.has(slide)) return;
      clicked.current = true;
      latest.current.onSelect(slide);
    },
    [draft],
  );

  return (
    <>
      <div className="kit-slidepick">
        <strong className="kit-sec">{words.pick}</strong>
        <input
          {...WHOLE_ONLY}
          className="kit-num"
          type="number"
          min={1}
          max={total}
          disabled={locked}
          aria-label={words.number}
          aria-invalid={text ? !typed || used : !!chosen}
          value={text}
          onFocus={(event) => event.target.select()}
          onChange={(event) => setText(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => event.key === "Enter" && commit()}
        />
        <span className="muted">/ {formatNumber(total)}</span>
        {text && (!typed || used) ? (
          <span className="small kit-issues" role="alert">
            {used ? words.takenSlide(typed) : words.outOfRange(total)}
          </span>
        ) : null}
        <Button className="sg-btn--sm kit-slidepick__peek" onClick={() => setPeek(true)}>
          <Icon name="eye" size={14} />
          <span>{words.preview}</span>
        </Button>
      </div>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset brings a frame the strip does not have */}
      <div className="kit-thumbs" ref={strip} role="group" aria-label={words.strip}>
        {slides.map((slide, index) => (
          <Thumb
            // biome-ignore lint/suspicious/noArrayIndexKey: a slide is its place
            key={index}
            path={path}
            modified={modified}
            slide={slide}
            index={index + 1}
            total={total}
            selected={chosen === index + 1}
            taken={taken.has(index + 1)}
            locked={locked}
            onSelect={press}
          />
        ))}
      </div>
      {peek ? (
        <AtRoot>
          <SlidePeek
            path={path}
            modified={modified}
            slides={slides}
            chosen={chosen}
            taken={taken}
            onSelect={onSelect}
            onClose={() => setPeek(false)}
          />
        </AtRoot>
      ) : null}
    </>
  );
}

// #region Preview dialog

const AXES = {
  x: { pos: "scrollLeft", all: "scrollWidth", seen: "clientWidth", start: "left", size: "width", client: "clientX" },
  y: { pos: "scrollTop", all: "scrollHeight", seen: "clientHeight", start: "top", size: "height", client: "clientY" },
} as const;
const SIDES = ["x", "y"] as const;

/** Follows the pointer on the window until it is released. */
function follow(move: (event: PointerEvent) => void, done: () => void) {
  const end = () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", end);
    window.removeEventListener("pointercancel", end);
    done();
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", end);
  window.addEventListener("pointercancel", end);
}

function SlidePeek({
  path,
  modified,
  slides,
  chosen,
  taken,
  onSelect,
  onClose,
}: PickerProps & { onClose: () => void }) {
  const locked = useLocked();
  const words = useWords();
  const total = slides.length;
  const [at, setAt] = useState(Math.max(1, Math.min(chosen, total)));
  const [hot, setHot] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [page, setPage] = useState(String(at));
  const slide = slides[at - 1];
  const [picture, failed] = useSlidePreview({ path, modified }, total, at, true, true);

  // The wheel zooms around the pointer, and dragging moves the zoomed slide.
  const view = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const { zoom, zoomTo, settle, reset } = usePeekZoom(view, frame);
  const zoomBy = (steps: number) => zoomTo((now) => stepZoom(now, steps));

  const go = (to: number) => {
    if (to < 1 || to > total) return;
    setAt(to);
    setPage(String(to));
    setHot(null);
    reset();
  };
  const jump = () => {
    const wanted = inRange(page, total);
    if (wanted) go(wanted);
    else setPage(String(at));
  };

  const bars = { x: useRef<HTMLDivElement>(null), y: useRef<HTMLDivElement>(null) };
  const dragged = useRef(false);
  /** Scrollbars drawn over the slide: each shows while the pointer is on it. */
  const syncBars = () => {
    for (const side of SIDES) {
      const element = view.current;
      const bar = bars[side].current;
      if (!element || !bar) continue;
      const { pos, all, seen, start, size } = AXES[side];
      bar.hidden = element[all] <= element[seen];
      const thumb = bar.firstElementChild as HTMLElement;
      thumb.style[start] = `${(element[pos] / element[all]) * 100}%`;
      thumb.style[size] = `${(element[seen] / element[all]) * 100}%`;
    }
  };
  useLayoutEffect(syncBars);
  /** Both bars flash when the zoom changes. */
  const shown = useRef(zoom);
  useEffect(() => {
    if (shown.current === zoom) return;
    shown.current = zoom;
    const flash = SIDES.flatMap((side) => bars[side].current ?? []);
    for (const bar of flash) bar.classList.add("is-flash");
    const timer = setTimeout(() => {
      for (const bar of flash) bar.classList.remove("is-flash");
    }, 900);
    return () => clearTimeout(timer);
  });

  const hold = (on: boolean) => {
    for (const side of SIDES) bars[side].current?.classList.toggle("is-held", on);
  };
  const pan = (event: React.PointerEvent) => {
    dragged.current = false;
    // At once: the drag starts from where the sharp slide lies.
    flushSync(settle);
    const element = view.current;
    if (event.button !== 0 || !element) return;
    const from = { x: event.clientX, y: event.clientY, left: element.scrollLeft, top: element.scrollTop };
    follow(
      (moved) => {
        const dx = moved.clientX - from.x;
        const dy = moved.clientY - from.y;
        if (!dragged.current && Math.hypot(dx, dy) < 4) return; // a shaky click is still a click
        dragged.current = true;
        element.classList.add("is-dragging");
        hold(true);
        element.scrollLeft = from.left - dx;
        element.scrollTop = from.top - dy;
      },
      () => {
        element.classList.remove("is-dragging");
        hold(false);
      },
    );
  };
  const slideBar = (side: (typeof SIDES)[number]) => (event: React.PointerEvent<HTMLDivElement>) => {
    const element = view.current;
    if (event.button !== 0 || !element) return;
    const { pos, all, start, size, client } = AXES[side];
    const bar = event.currentTarget;
    const thumb = bar.firstElementChild as HTMLElement;
    const ratio = () => element[all] / bar.getBoundingClientRect()[size];
    const box = thumb.getBoundingClientRect();
    // A press on the track jumps there.
    if (event.target !== thumb) element[pos] += (event[client] - box[start] - box[size] / 2) * ratio();
    let last = event[client];
    bar.classList.add("is-held");
    event.preventDefault();
    follow(
      (moved) => {
        element[pos] += (moved[client] - last) * ratio();
        last = moved[client];
      },
      () => bar.classList.remove("is-held"),
    );
  };

  const texts = words.rules.peek;
  return (
    <Dialog
      className="kit-peek"
      title={texts.title}
      closeLabel={words.common.close}
      icon={<Icon name="eye" size={20} />}
      onDismiss={onClose}
      onKeyDown={(event) => {
        if (event.target instanceof HTMLInputElement) return;
        if (event.key === "ArrowLeft") go(at - 1);
        else if (event.key === "ArrowRight") go(at + 1);
        else if (event.key === "+" || event.key === "=") zoomBy(1);
        else if (event.key === "-") zoomBy(-1);
        else if (event.key === "0") zoomTo(FIT);
      }}
      actions={<Button onClick={onClose}>{words.common.close}</Button>}
    >
      <div className="kit-peek__body">
        <div className="kit-peek__stage">
          <div className="kit-peek__frame">
            <section
              className="kit-peek__view"
              ref={view}
              // biome-ignore lint/a11y/noNoninteractiveTabindex: the keyboard scrolls it
              tabIndex={0}
              aria-label={texts.view}
              data-zoomed={zoom > 1 || undefined}
              onScroll={syncBars}
              onPointerDown={pan}
              onDoubleClick={(event) => zoomTo((now) => (now > FIT ? FIT : 2), { x: event.clientX, y: event.clientY })}
              onClickCapture={(event) => {
                // The second click of a double click zooms, and picks no shape.
                if (event.detail > 1) return event.stopPropagation();
                if (!dragged.current) return;
                event.stopPropagation();
                dragged.current = false;
              }}
            >
              <div
                className="kit-peek__slide"
                ref={frame}
                style={{ "--zoom": zoom, "--slide-ratio": slideRatio(slide) } as React.CSSProperties}
              >
                <SlideStage
                  slide={slide}
                  picture={picture}
                  loading={!picture && !failed}
                  failed={failed ? words.rules.template.noPreview : undefined}
                  label={words.rules.template.slide(at)}
                  hot={hot}
                  setHot={setHot}
                  over={over}
                  setOver={setOver}
                />
              </div>
            </section>
            {SIDES.map((side) => (
              <div
                key={side}
                className={`kit-peek__bar kit-peek__bar--${side}`}
                ref={bars[side]}
                aria-hidden="true"
                onPointerDown={slideBar(side)}
              >
                <span />
              </div>
            ))}
          </div>
          <div className="kit-peek__nav">
            <span className="kit-peek__tools">
              <Button
                className="sg-btn--sm"
                aria-label={texts.zoomOut}
                title={`${texts.zoomOut} (-)`}
                disabled={zoom === FIT}
                onClick={() => zoomBy(-1)}
              >
                <Icon name="zoom-out" size={16} />
              </Button>
              <ZoomMenu zoom={zoom} onChoose={zoomTo} />
              <Button
                className="sg-btn--sm"
                aria-label={texts.zoomIn}
                title={`${texts.zoomIn} (+)`}
                disabled={zoom === MAX_ZOOM}
                onClick={() => zoomBy(1)}
              >
                <Icon name="zoom-in" size={16} />
              </Button>
            </span>
            <Button variant="primary" disabled={locked || at === chosen || taken.has(at)} onClick={() => onSelect(at)}>
              {at === chosen ? texts.used : taken.has(at) ? words.rules.template.taken : texts.use}
            </Button>
            <span className="kit-peek__pages">
              <Button
                className="sg-btn--sm"
                aria-label={texts.previous}
                title={texts.previous}
                disabled={at <= 1}
                onClick={() => go(at - 1)}
              >
                <Icon name="chevron-left" size={16} />
              </Button>
              <input
                {...WHOLE_ONLY}
                className="kit-num"
                type="number"
                min={1}
                max={total}
                aria-label={texts.goTo}
                aria-invalid={!inRange(page, total)}
                value={page}
                onFocus={(event) => event.target.select()}
                onChange={(event) => setPage(event.target.value)}
                onBlur={jump}
                onKeyDown={(event) => event.key === "Enter" && jump()}
              />
              <span className="small">/ {formatNumber(total)}</span>
              <Button
                className="sg-btn--sm"
                aria-label={texts.next}
                title={texts.next}
                disabled={at >= total}
                onClick={() => go(at + 1)}
              >
                <Icon name="chevron-right" size={16} />
              </Button>
            </span>
          </div>
        </div>
        <div className="kit-peek__side">
          <section>
            <strong className="kit-sec">{texts.placeholders(formatCount(slide.placeholders.length))}</strong>
            {slide.placeholders.length ? (
              <ul className="kit-peek__ph">
                {slide.placeholders.map((name) => (
                  <li key={name} className="mono" title={name}>
                    {name}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="small muted">{texts.noPlaceholders}</p>
            )}
          </section>
          <section>
            <ShapeList slide={slide} hot={hot} setHot={setHot} over={over} setOver={setOver} />
          </section>
        </div>
      </div>
    </Dialog>
  );
}

// #endregion
