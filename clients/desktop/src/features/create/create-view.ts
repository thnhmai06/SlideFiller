/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: create-view.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { useStore } from "zustand";
import { createStore, type StoreApi } from "zustand/vanilla";
import type { Step } from "./checks";
import type { Box } from "./draft";
import { useDraft } from "./draft-context";
import type { DraftStore } from "./draft-store";

/**
 * Which box is open, and which step in each: one at a time, and 0 is none. `find` is what is searched for among the
 * workbooks of a box, and `books` which of them is open: the first until one was opened or shut.
 */
export type View = {
  open: string | null;
  steps: Record<string, Step | 0>;
  find: Record<string, string>;
  books: Record<string, string | null>;
};

const views = new WeakMap<DraftStore, StoreApi<View>>();

export function viewOf(draft: DraftStore): StoreApi<View> {
  let view = views.get(draft);
  if (!view) {
    view = createStore<View>(() => ({ open: null, steps: {}, find: {}, books: {} }));
    views.set(draft, view);
  }
  return view;
}

export function useView<T>(select: (view: View) => T): T {
  return useStore(viewOf(useDraft()), select);
}

/** Searches the workbooks of a box. Nothing typed shows them all. */
export const findBooks = (draft: DraftStore, box: string, query: string) =>
  viewOf(draft).setState(({ find }) => ({ find: { ...find, [box]: query } }));

/** The workbook of a box that is open. */
export const openedBook = ({ books }: View, box: Box) => {
  const path = books[box.id];
  return path === undefined ? (box.books[0]?.path ?? null) : path;
};

export const openBook = (draft: DraftStore, box: string, path: string | null) =>
  viewOf(draft).setState(({ books }) => ({ books: { ...books, [box]: path } }));

/** Adds workbooks to a box and opens the last of them. Returns how many it had. */
export function addBooks(draft: DraftStore, box: string, paths: string[]): number {
  const { known } = draft.addBooks(box, paths);
  const books = draft.store.getState().draft.boxes.find(({ id }) => id === box)?.books ?? [];
  const last = books.findLast((book) => paths.some((path) => draft.samePath(book.path, path)));
  if (last) openBook(draft, box, last.path);
  return known;
}

/** The step a box starts at: its slide until it has data. */
export const firstStep = (box: Box): Step => (box.books.length ? 2 : 1);

/** Shows the last of the boxes that were just put in the list. */
export function openBoxes(draft: DraftStore, ids: string[]) {
  const last = ids.at(-1);
  if (!last) return;
  viewOf(draft).setState(({ steps }) => ({
    open: last,
    steps: { ...steps, ...Object.fromEntries(ids.map((id) => [id, 1 as Step])) },
  }));
}
