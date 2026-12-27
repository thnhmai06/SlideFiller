import { useStore } from "zustand";
import { createStore, type StoreApi } from "zustand/vanilla";
import type { Step } from "./checks";
import type { Box } from "./draft";
import { useDraft } from "./draft-context";
import type { DraftStore } from "./draft-store";

/**
 * Which box is open, and which step in each: one at a time, and 0 is none. `find` is what is searched for among the
 * workbooks of a box.
 */
export type View = { open: string | null; steps: Record<string, Step | 0>; find: Record<string, string> };

const views = new WeakMap<DraftStore, StoreApi<View>>();

export function viewOf(draft: DraftStore): StoreApi<View> {
  let view = views.get(draft);
  if (!view) {
    view = createStore<View>(() => ({ open: null, steps: {}, find: {} }));
    views.set(draft, view);
  }
  return view;
}

export function useView<T>(select: (view: View) => T): T {
  return useStore(viewOf(useDraft()), select);
}

/** Searches the workbooks of a box. Nothing typed shows them all, as whatever leads to one of them needs. */
export const findBooks = (draft: DraftStore, box: string, query: string) =>
  viewOf(draft).setState(({ find }) => ({ find: { ...find, [box]: query } }));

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
