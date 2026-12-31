/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: slide-previews.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { useEffect, useState, useSyncExternalStore } from "react";
import type { StoreApi } from "zustand";
import { pathKey } from "@/lib/paths";
import type { Files, Machine, Renderer } from "@/platform/platform";
import { type Services, useServices } from "@/services/services";
import { useDraft } from "./draft-context";
import type { DraftStore } from "./draft-store";

/** One version of a template. A file saved again is another one. */
export type Deck = { path: string; modified: number | null };

/** How many slides on each side of one in view are asked for beside it. */
const MARGIN = 3;

// How much a slide is wanted: the higher, the sooner it is drawn.
const SPARE = 0;
const SEEN = 1;
const OPEN = 2;

type View = { slide: number; open: boolean };

type Session = { renderer: Renderer; over: boolean };

type Held = {
  path: string;
  total: number;
  views: Set<View>;
  listeners: Set<() => void>;
  /** `null`: the slide cannot be drawn. */
  known: Map<number, string | null>;
  /** What the renderer was asked and has not answered, and how much each is wanted. */
  asked: Map<number, number>;
  /** The slides in view and those beside them. Only their pictures are given out. */
  window: Set<number>;
  session?: Session;
  /** The renderer failed: none is started again for this file. */
  dead: boolean;
};

/**
 * The pictures of the slides of templates, drawn by one renderer for each file. The views say which slides are in view;
 * this asks for those and the ones beside them, once a frame and only for what changed, and ends a renderer when nothing
 * is left for it.
 */
export function createSlidePreviews(
  files: Pick<Files, "renderer">,
  os: Machine["os"],
  frame: (run: () => void) => void = (run) => void requestAnimationFrame(run),
) {
  const decks = new Map<string, Held>();
  /** The files the boxes have. Nothing is asked for any other. */
  let used = new Set<string>();
  const keyOf = ({ path, modified }: Deck) => `${pathKey(os, path)}\n${modified}`;
  function heldOf(deck: Deck): Held {
    const key = keyOf(deck);
    let held = decks.get(key);
    if (!held) {
      held = {
        path: deck.path,
        total: 0,
        views: new Set(),
        listeners: new Set(),
        known: new Map(),
        asked: new Map(),
        window: new Set(),
        dead: false,
      };
      decks.set(key, held);
    }
    return held;
  }

  const notify = (held: Held) => {
    for (const listener of held.listeners) listener();
  };

  let waiting = false;
  function soon(): void {
    if (waiting) return;
    waiting = true;
    frame(() => {
      waiting = false;
      // The view of a removed box may stay a while: it keeps its picture and asks for nothing.
      for (const [key, held] of decks) if (used.has(key)) ask(held);
    });
  }

  function close(held: Held): void {
    const { session } = held;
    held.asked.clear();
    if (!session) return;
    held.session = undefined;
    session.over = true;
    session.renderer.write(JSON.stringify({ type: "close" }));
    session.renderer.end();
  }

  /** Ends the renderer once nothing is left to draw. */
  const closeWhenDone = (held: Held) => {
    if (held.total && held.known.size >= held.total) close(held);
  };

  function start(held: Held): Session {
    const session = { over: false } as Session;
    const lost = () => {
      held.dead = true;
      held.asked.clear();
    };
    session.renderer = files.renderer(held.path, {
      line(text) {
        if (session.over) return;
        let message: { type?: string; slide?: number; path?: string };
        try {
          message = JSON.parse(text);
        } catch {
          return;
        }
        const { type, slide, path } = message;
        if (type === "drawn" && slide && path) held.known.set(slide, path);
        else if (type === "failed" && slide) held.known.set(slide, null);
        // Without a slide, the file cannot be opened.
        else if (type === "failed") {
          lost();
          close(held);
        } else return;
        if (slide) held.asked.delete(slide);
        closeWhenDone(held);
        notify(held);
      },
      ended() {
        if (session.over) return;
        session.over = true;
        held.session = undefined;
        lost();
        notify(held);
      },
    });
    held.session = session;
    return session;
  }

  /** Sends what changed since the last time. */
  function ask(held: Held): void {
    const inView = new Map<number, number>();
    for (const { slide, open } of held.views) inView.set(slide, open ? OPEN : (inView.get(slide) ?? SEEN));
    const wanted = new Map([...inView].sort(([a, x], [b, y]) => y - x || a - b));
    const distance = (slide: number) => Math.min(...[...inView.keys()].map((seen) => Math.abs(seen - slide)));
    const spare: number[] = [];
    for (const slide of inView.keys()) {
      for (let next = Math.max(1, slide - MARGIN); next <= Math.min(held.total, slide + MARGIN); next++) {
        if (!inView.has(next) && !spare.includes(next)) spare.push(next);
      }
    }
    spare.sort((a, b) => distance(a) - distance(b) || a - b);
    for (const slide of spare) wanted.set(slide, SPARE);

    const changed = held.window.size !== wanted.size || [...wanted.keys()].some((slide) => !held.window.has(slide));
    held.window = new Set(wanted.keys());

    const gone = [...held.asked.keys()].filter((slide) => !wanted.has(slide)).sort((a, b) => a - b);
    for (const slide of gone) held.asked.delete(slide);
    const first: number[] = [];
    const rest: number[] = [];
    for (const [slide, rank] of wanted) {
      if (held.dead || held.known.has(slide)) continue;
      const before = held.asked.get(slide);
      held.asked.set(slide, rank);
      if (before === undefined || rank > before) (rank === SPARE ? rest : first).push(slide);
    }
    const messages = [
      gone.length && { type: "drop", slides: gone },
      first.length && { type: "need", slides: first, first: true },
      rest.length && { type: "need", slides: rest, first: false },
    ].filter((message) => !!message);
    if (messages.length) {
      const session = held.session ?? start(held);
      for (const message of messages) session.renderer.write(JSON.stringify(message));
    }
    if (changed) notify(held);
  }

  return {
    /** A slide in view, `open` when it is the one in the preview dialog. Returns what takes the view away. */
    want(deck: Deck, total: number, slide: number, open = false): () => void {
      const held = heldOf(deck);
      held.total = total;
      const view = { slide, open };
      held.views.add(view);
      soon();
      return () => {
        held.views.delete(view);
        soon();
      };
    },
    /** The file of a picture. `undefined`: not there, or out of the window. `null`: the slide has none. */
    picture(deck: Deck, slide: number): string | null | undefined {
      const held = heldOf(deck);
      if (!held.window.has(slide)) return undefined;
      const known = held.known.get(slide);
      return known === undefined && held.dead ? null : known;
    },
    subscribe(deck: Deck, listener: () => void): () => void {
      const { listeners } = heldOf(deck);
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    /** The files the boxes have. The renderer of any other is closed, and what failed there is forgotten. */
    keep(boxes: Deck[]): void {
      used = new Set(boxes.map(keyOf));
      for (const [key, held] of decks) {
        if (used.has(key)) continue;
        close(held);
        held.dead = false;
        for (const [slide, path] of held.known) if (path === null) held.known.delete(slide);
      }
      soon();
    },
    /** Closes every renderer, as after a change of what it reads at its start. `forget`: the pictures are stale too. */
    restart(forget: boolean): void {
      for (const held of decks.values()) {
        close(held);
        if (forget) {
          held.known.clear();
          held.dead = false;
          notify(held);
        }
      }
      soon();
    },
  };
}

// #region The pictures of the app

type Boxes = {
  draft: {
    boxes: readonly { template: { path: string; file: { modified: number | null; problem: unknown } | null } }[];
  };
};

/** Tells which files the boxes of the draft have: now, and with every change of them. */
export function followDraft(previews: Pick<SlidePreviews, "keep">, store: StoreApi<Boxes>): void {
  const tell = ({ draft }: Boxes) =>
    previews.keep(
      draft.boxes.flatMap(({ template: { path, file } }) =>
        file && !file.problem ? [{ path, modified: file.modified }] : [],
      ),
    );
  tell(store.getState());
  store.subscribe((now, before) => {
    if (now.draft.boxes !== before.draft.boxes) tell(now);
  });
}

type SlidePreviews = ReturnType<typeof createSlidePreviews>;

const owners = new WeakMap<Services, SlidePreviews>();

/** One owner as long as the app lives, told of the boxes of the draft and of the settings the renderers read. */
function previewsOf(services: Services, draft: DraftStore): SlidePreviews {
  let previews = owners.get(services);
  if (previews) return previews;
  const made = createSlidePreviews(services.files, services.machine.os);
  followDraft(made, draft.store);
  let read = services.mirror.getState().settings?.preview;
  services.mirror.subscribe(({ settings }) => {
    const now = settings?.preview;
    if (!now) return;
    const font = read && read.fallbackFont !== now.fallbackFont;
    const atOnce = read && read.maxConcurrentPreviews !== now.maxConcurrentPreviews;
    read = now;
    if (font || atOnce) made.restart(!!font);
  });
  previews = made;
  owners.set(services, previews);
  return previews;
}

/**
 * The picture of a slide of a template of `total` slides, asked for while `seen`: its address once it is there,
 * whether there is none, and its file. `open`: the slide is in the preview dialog.
 */
export function useSlidePreview(
  { path, modified }: Deck,
  total: number,
  slide: number,
  seen: boolean,
  open = false,
): [url: string | undefined, failed: boolean, file: string | null | undefined] {
  const services = useServices();
  const previews = previewsOf(services, useDraft());
  useEffect(
    () => (seen ? previews.want({ path, modified }, total, slide, open) : undefined),
    [previews, path, modified, total, slide, seen, open],
  );
  const file = useSyncExternalStore(
    (listener) => previews.subscribe({ path, modified }, listener),
    () => previews.picture({ path, modified }, slide),
  );
  return [file ? services.files.previewUrl(file) : undefined, file === null, file];
}

/** Whether an element is in view, also partly: give the first to the element. */
export function useInView(): [ref: (element: Element | null) => void, seen: boolean] {
  const [element, setElement] = useState<Element | null>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!element) return;
    const watch = new IntersectionObserver((entries) => setSeen(entries[entries.length - 1].isIntersecting));
    watch.observe(element);
    return () => watch.disconnect();
  }, [element]);
  return [setElement, seen];
}

// #endregion
