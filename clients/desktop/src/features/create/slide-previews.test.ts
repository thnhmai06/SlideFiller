/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: slide-previews.test.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { createStore } from "zustand/vanilla";
import type { RendererListener } from "@/platform/platform";
import { createSlidePreviews, type Deck, followDraft } from "./slide-previews";

const DECK: Deck = { path: "/d/a.pptx", modified: 1 };
const OTHER: Deck = { path: "/d/b.pptx", modified: 1 };

type Sent = Record<string, unknown>;

function setUp() {
  const renderers: { path: string; sent: Sent[]; ended: boolean; listener: RendererListener }[] = [];
  const frames: (() => void)[] = [];
  const previews = createSlidePreviews(
    {
      renderer(path, listener) {
        const renderer = { path, sent: [] as Sent[], ended: false, listener };
        renderers.push(renderer);
        return {
          write: (line) => void renderer.sent.push(JSON.parse(line)),
          end: () => {
            renderer.ended = true;
          },
        };
      },
    },
    "linux",
    (run) => void frames.push(run),
  );
  previews.keep([DECK, OTHER]);
  const frame = () => {
    for (const run of frames.splice(0)) run();
  };
  /** What was sent since the last call. */
  const sent = (index = 0) => renderers[index].sent.splice(0);
  const say = (message: object, index = 0) => renderers[index].listener.line(JSON.stringify(message));
  const drawn = (slide: number, index = 0) => say({ type: "drawn", slide, path: `/p/${slide}.png` }, index);
  /** Views of the slides of a strip. Returns what takes each away. */
  const view = (slides: number[], total = 20, deck = DECK) => slides.map((slide) => previews.want(deck, total, slide));
  return { previews, renderers, frames, frame, sent, say, drawn, view };
}

const need = (first: boolean, ...slides: number[]) => ({ type: "need", slides, first });
const drop = (...slides: number[]) => ({ type: "drop", slides });
const CLOSE = { type: "close" };

// The same examples the renderer is tested with.
const examples = () =>
  JSON.parse(
    readFileSync(new URL("../../../../../daemon/tests/fixtures/protocol/renderer.json", import.meta.url), "utf8"),
  );

test("wire_needAndClose_areSentAsInTheExamples", () => {
  const wire = examples();
  const { previews, view, frame, sent } = setUp();
  view([10, 11]);
  frame();
  expect(sent()[0]).toEqual(wire.need);
  previews.keep([]);
  expect(sent()).toEqual([wire.close]);
});

test("wire_drop_isSentAsInTheExample", () => {
  const wire = examples();
  const { view, frame, sent } = setUp();
  const [release] = view([5]);
  frame();
  sent();
  release();
  view([7]);
  frame();
  expect(sent()[0]).toEqual(wire.drop);
});

test("wire_theExamplesOfTheRenderer_areUnderstood", () => {
  const wire = examples();
  const { previews, view, frame, say, renderers } = setUp();
  view([10, 11]);
  frame();
  say(wire.drawn);
  say(wire.failed);
  expect(previews.picture(DECK, 10)).toBe(wire.drawn.path);
  expect(previews.picture(DECK, 11)).toBeNull();
  say(wire["failed (file)"]);
  expect(renderers[0].ended).toBe(true);
});

// #region The window

test("window_atTheStart_isCutAtTheFirstSlide", () => {
  const { view, frame, sent, renderers } = setUp();
  view([1, 2, 3, 4, 5]);
  frame();
  expect(renderers[0].path).toBe(DECK.path);
  expect(sent()).toEqual([need(true, 1, 2, 3, 4, 5), need(false, 6, 7, 8)]);
});

test("window_inTheMiddle_hasThreeOnEachSide_nearestFirst", () => {
  const { view, frame, sent } = setUp();
  view([8, 9, 10, 11, 12]);
  frame();
  expect(sent()).toEqual([need(true, 8, 9, 10, 11, 12), need(false, 7, 13, 6, 14, 5, 15)]);
});

test("window_atTheEnd_isCutAtTheLastSlide", () => {
  const { view, frame, sent } = setUp();
  view([18, 19, 20]);
  frame();
  expect(sent()).toEqual([need(true, 18, 19, 20), need(false, 17, 16, 15)]);
});

test("window_ofAFileSmallerThanIt_isTheWholeFile", () => {
  const { view, frame, sent } = setUp();
  view([1, 2], 3);
  frame();
  expect(sent()).toEqual([need(true, 1, 2), need(false, 3)]);
});

test("scrolling_sendsOnlyTheDifferences", () => {
  const { view, frame, sent } = setUp();
  const [first] = view([8, 9]);
  frame();
  sent();
  first();
  view([10]);
  frame();
  // 5 left the window; 10 became visible; 13 came in.
  expect(sent()).toEqual([drop(5), need(true, 10), need(false, 13)]);
});

test("scrolling_fast_sendsOneRoundForAFrame", () => {
  const { previews, frame, frames, sent } = setUp();
  let release = previews.want(DECK, 100, 1);
  frame();
  sent();
  for (let slide = 2; slide <= 60; slide++) {
    release();
    release = previews.want(DECK, 100, slide);
  }
  expect(frames).toHaveLength(1);
  frame();
  expect(sent()).toEqual([drop(1, 2, 3, 4), need(true, 60), need(false, 59, 61, 58, 62, 57, 63)]);
});

test("dialog_theOpenSlide_comesBeforeThoseInView", () => {
  const { previews, view, frame, sent } = setUp();
  view([1, 2]);
  previews.want(DECK, 20, 10, true);
  frame();
  expect(sent()[0]).toEqual(need(true, 10, 1, 2));
});

test("dialog_openedOnASlideInView_asksForItAgain", () => {
  const { previews, view, frame, sent } = setUp();
  view([1, 2]);
  frame();
  sent();
  previews.want(DECK, 20, 2, true);
  frame();
  expect(sent()).toEqual([need(true, 2)]);
});

// #endregion

// #region Pictures

test("picture_isThereAsSoonAsItsLineArrives", () => {
  const { previews, view, frame, drawn } = setUp();
  let told = 0;
  previews.subscribe(DECK, () => told++);
  view([1]);
  frame();
  expect(previews.picture(DECK, 1)).toBeUndefined();
  told = 0;
  drawn(1);
  expect(previews.picture(DECK, 1)).toBe("/p/1.png");
  expect(told).toBe(1);
});

test("picture_knownBefore_isShownWithoutAsking", () => {
  const { previews, view, frame, drawn, sent, renderers } = setUp();
  const [release] = view([1], 4);
  frame();
  for (const slide of [1, 2, 3, 4]) drawn(slide);
  release();
  frame();
  view([1], 4);
  frame();
  expect(previews.picture(DECK, 1)).toBe("/p/1.png");
  expect(renderers).toHaveLength(1);
  expect(sent().filter((message) => message.type === "need")).toHaveLength(2);
});

test("picture_outsideTheWindow_isNotGiven", () => {
  const { previews, view, frame, drawn } = setUp();
  const [release] = view([1]);
  frame();
  drawn(1);
  release();
  view([10]);
  frame();
  expect(previews.picture(DECK, 1)).toBeUndefined();
});

test("failedSlide_hasNoPicture_andIsNotAskedAgain", () => {
  const { previews, view, frame, say, sent } = setUp();
  const [release] = view([1]);
  frame();
  sent();
  say({ type: "failed", slide: 1, problem: { type: "Unexpected" } });
  expect(previews.picture(DECK, 1)).toBeNull();
  release();
  frame();
  view([1]);
  frame();
  expect(sent().flatMap((message) => (message.type === "need" ? message.slides : []))).not.toContain(1);
});

test("unreadableLine_isIgnored", () => {
  const { previews, view, frame, renderers, drawn } = setUp();
  view([1]);
  frame();
  renderers[0].listener.line("not json");
  drawn(1);
  expect(previews.picture(DECK, 1)).toBe("/p/1.png");
});

// #endregion

// #region The life of a renderer

test("renderer_isOnlyStartedForASlideWithoutAKnownPicture", () => {
  const { frame, renderers, previews } = setUp();
  previews.keep([DECK]);
  frame();
  expect(renderers).toHaveLength(0);
});

test("renderer_isSharedByViewsOfOneFile", () => {
  const { view, frame, renderers } = setUp();
  view([1]);
  view([9]);
  frame();
  expect(renderers).toHaveLength(1);
});

test("renderer_everyFileHasItsOwn", () => {
  const { view, frame, renderers } = setUp();
  view([1]);
  view([1], 5, OTHER);
  frame();
  expect(renderers.map(({ path }) => path)).toEqual(["/d/a.pptx", "/d/b.pptx"]);
});

test("renderer_closesWhenEverySlideHasAPicture", () => {
  const { view, frame, drawn, sent, renderers } = setUp();
  view([1], 2);
  frame();
  sent();
  drawn(1);
  expect(renderers[0].ended).toBe(false);
  drawn(2);
  expect(sent()).toEqual([CLOSE]);
  expect(renderers[0].ended).toBe(true);
});

test("renderer_closesWhenNoBoxHasItsFile_andStartsAgainOnlyWhenNeeded", () => {
  const { previews, view, frame, drawn, sent, renderers } = setUp();
  const [release] = view([1]);
  frame();
  drawn(1);
  sent();
  release();
  previews.keep([]);
  expect(sent().at(-1)).toEqual(CLOSE);
  expect(renderers[0].ended).toBe(true);
  frame();
  expect(renderers).toHaveLength(1);
  previews.keep([DECK]);
  view([1]);
  frame();
  expect(renderers).toHaveLength(2);
  // Slide 1 has its picture: only the spare ones are asked.
  expect(sent(1)).toEqual([need(false, 2, 3, 4)]);
  expect(previews.picture(DECK, 1)).toBe("/p/1.png");
});

test("renderer_ofARemovedBox_isNotStartedAgainWhileItsViewStays", () => {
  const { previews, view, frame, renderers } = setUp();
  view([1]);
  view([1], 20, OTHER);
  frame();
  previews.keep([OTHER]);
  view([10], 20, OTHER);
  frame();
  expect(renderers).toHaveLength(2);
  expect(renderers[0].ended).toBe(true);
});

test("renderer_ofAFileAddedAgain_drawsForTheViewsThatStayed", () => {
  const { previews, view, frame, sent, renderers } = setUp();
  view([1]);
  frame();
  previews.keep([]);
  frame();
  previews.keep([DECK]);
  frame();
  expect(renderers).toHaveLength(2);
  expect(sent(1)).toEqual([need(true, 1), need(false, 2, 3, 4)]);
});

test("draft_theBoxesItAlreadyHas_count_andAFileSavedAgainTakesOver", () => {
  const { previews, view, frame, renderers } = setUp();
  previews.keep([]);
  const box = (modified: number) => ({ template: { path: DECK.path, file: { modified, problem: null } } });
  const store = createStore(() => ({ draft: { boxes: [box(1)] } }));
  followDraft(previews, store);
  view([1]);
  frame();
  expect(renderers).toHaveLength(1);
  store.setState({ draft: { boxes: [box(2)] } });
  view([1], 20, { ...DECK, modified: 2 });
  frame();
  expect(renderers[0].ended).toBe(true);
  expect(renderers).toHaveLength(2);
});

test("renderer_ofAFileSavedAgain_isClosed", () => {
  const { previews, view, frame, renderers } = setUp();
  view([1]);
  frame();
  previews.keep([{ ...DECK, modified: 2 }]);
  expect(renderers[0].ended).toBe(true);
});

test("renderer_staysWhileABoxHasItsFile", () => {
  const { previews, view, frame, renderers } = setUp();
  const [release] = view([1]);
  frame();
  release();
  frame();
  previews.keep([DECK]);
  expect(renderers[0].ended).toBe(false);
});

test("renderer_thatEndsByItself_isNotStartedAgain_andItsSlidesHaveNone", () => {
  const { previews, view, frame, drawn, renderers } = setUp();
  view([1, 2]);
  frame();
  drawn(1);
  renderers[0].listener.ended();
  expect(previews.picture(DECK, 1)).toBe("/p/1.png");
  expect(previews.picture(DECK, 2)).toBeNull();
  view([9]);
  frame();
  expect(previews.picture(DECK, 9)).toBeNull();
  expect(renderers).toHaveLength(1);
});

test("renderer_thatCannotOpenTheFile_leavesNoSlideAndIsNotStartedAgain", () => {
  const { previews, view, frame, say, renderers } = setUp();
  view([1]);
  frame();
  say({ type: "failed", problem: { type: "Unexpected" } });
  view([2]);
  frame();
  expect(previews.picture(DECK, 1)).toBeNull();
  expect(renderers).toHaveLength(1);
});

test("failure_isForgottenWithTheLastBoxOfTheFile", () => {
  const { previews, view, frame, renderers } = setUp();
  const [release] = view([1]);
  frame();
  renderers[0].listener.ended();
  release();
  previews.keep([]);
  previews.keep([DECK]);
  view([1]);
  frame();
  expect(renderers).toHaveLength(2);
});

test("restart_forAnotherNumberAtOnce_keepsThePictures", () => {
  const { previews, view, frame, drawn, sent, renderers } = setUp();
  view([1], 2);
  frame();
  drawn(1);
  sent();
  previews.restart(false);
  expect(sent()).toEqual([CLOSE]);
  frame();
  expect(previews.picture(DECK, 1)).toBe("/p/1.png");
  expect(sent(1)).toEqual([need(false, 2)]);
  expect(renderers).toHaveLength(2);
});

test("restart_forAnotherFont_forgetsThePictures_andIgnoresTheOldRenderer", () => {
  const { previews, view, frame, drawn, sent } = setUp();
  view([1], 2);
  frame();
  drawn(1);
  previews.restart(true);
  drawn(2);
  expect(previews.picture(DECK, 1)).toBeUndefined();
  expect(previews.picture(DECK, 2)).toBeUndefined();
  frame();
  expect(sent(1)).toEqual([need(true, 1), need(false, 2)]);
});

// #endregion
