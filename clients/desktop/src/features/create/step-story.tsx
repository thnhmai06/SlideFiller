/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: step-story.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { type ComponentType, useEffect, useState } from "react";
import type { SlideSummary } from "@/daemon/contract";
import type { Files, Renderer, RendererListener } from "@/platform/platform";
import type { Language } from "@/services/preferences";
import { withServices } from "@/services/story-services";
import { type Box, isReading, usable } from "./draft";
import { useBox, useDraft, useDraftState } from "./draft-context";

export const COLUMNS = ["Họ tên", "Lớp", "Điểm", "Ảnh", "Ảnh cũ"];

const shape = (name: string, x: number, y: number, width: number, height: number) => ({ name, x, y, width, height });
export const slide = (index: number, more: Partial<SlideSummary> = {}): SlideSummary => ({
  slide: index,
  width: 1280,
  height: 720,
  placeholders: ["Họ tên", "Xếp loại"],
  notePlaceholders: ["GhiChu"],
  shapes: [shape("Khung ảnh", 80, 120, 400, 480), shape("Logo", 360, 80, 240, 160)],
  ...more,
});

type Options = {
  language?: Language;
  slides?: SlideSummary[];
  fails?: boolean;
  /** What the renderer answers. Without it the slides stay blank. */
  draws?: "pictures" | "nothing";
  /** Hears of each renderer that is started. */
  onStart?: () => void;
  savePreview?: Files["savePreview"];
};

const picture = (slide: number) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 9"><text y="6" font-size="6">${slide}</text></svg>`)}`;

/** A renderer that answers at once: with a picture for each slide asked, or that the file cannot be opened. */
function fakeRenderer(draws: "pictures" | "nothing", onStart?: () => void) {
  return (_: string, listener: RendererListener): Renderer => {
    onStart?.();
    return {
      write(line) {
        const message = JSON.parse(line) as { type: string; slides: number[] };
        if (message.type !== "need") return;
        const answers =
          draws === "nothing"
            ? [{ type: "failed", problem: { type: "Unexpected" } }]
            : message.slides.map((slide) => ({ type: "drawn", slide, path: picture(slide) }));
        queueMicrotask(() => {
          for (const answer of answers) listener.line(JSON.stringify(answer));
        });
      },
      end: () => {},
    };
  };
}

/** The services of a step story. */
export function stepServices({
  language,
  slides = [slide(1), slide(2), slide(3)],
  fails,
  draws,
  onStart,
  savePreview,
}: Options = {}) {
  const decorator = withServices({
    language,
    files: {
      modified: async (paths) => paths.map(() => 1),
      pick: async ({ extensions }) => [extensions.includes("png") ? "/home/user/khung.png" : "/home/user/Mau.pptx"],
      ...(savePreview && { savePreview }),
      ...(draws && { renderer: fakeRenderer(draws, onStart) }),
    },
    replies: {
      "document.workbook.summarize": () => ({ sheets: [{ name: "Lop10A", rows: 32, headers: COLUMNS }] }),
      "document.template.summarize": () => (fails ? undefined : { slides }),
      "generation.check": () => ({ problems: [], worksheets: [] }),
    },
  });
  return { decorator };
}

/** Draws one step for a box with a template and a workbook, as the screen does. */
export function StepHost({
  step: Step,
  others = 0,
  arrange,
}: {
  step: ComponentType<{ box: Box }>;
  /** Boxes of the same template before the shown one, each with a slide of its own. */
  others?: number;
  /** Changes the box once, after its files were read. */
  arrange?: (box: Box) => Box;
}) {
  const draft = useDraft();
  const id = useDraftState((state) => state.draft.boxes[others]?.id);
  const box = useBox(id ?? "");
  const [arranged, setArranged] = useState(!arrange);
  useEffect(() => {
    if (draft.store.getState().draft.boxes.length) return;
    for (let i = 0; i < others; i++) draft.addBox("/home/user/Mau.pptx");
    const added = draft.addBox("/home/user/Mau.pptx");
    if (added) draft.addBooks(added, ["/home/user/DiemHK2.xlsx"]);
  }, [draft, others]);
  useEffect(() => {
    if (arranged || !box || isReading(box) || !usable(box)) return;
    draft.changeBox(box.id, arrange as (box: Box) => Box);
    setArranged(true);
  }, [arranged, arrange, box, draft]);
  return (
    <div className="kit" style={{ padding: 16, width: 900 }}>
      {box && arranged && !box.books.some((book) => book.reading) ? <Step box={box} /> : null}
    </div>
  );
}
