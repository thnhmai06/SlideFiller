/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: draft-context.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { useStore } from "zustand";
import { type Services, useServices } from "@/services/services";
import { type Entry, NO_ENTRIES } from "./checks";
import type { Box } from "./draft";
import { createDraftStore, type DraftState, type DraftStore } from "./draft-store";

const stores = new WeakMap<Services, DraftStore>();

/** The draft lives as long as the app, so reading goes on while another tab is shown. */
export function useDraft(): DraftStore {
  const services = useServices();
  let store = stores.get(services);
  if (!store) {
    store = createDraftStore(services);
    stores.set(services, store);
  }
  return store;
}

/** A part of the draft. The component draws again when that part changes. */
export function useDraftState<T>(select: (state: DraftState) => T): T {
  return useStore(useDraft().store, select);
}

export const useBox = (id: string): Box | undefined =>
  useDraftState(({ draft }) => draft.boxes.find((box) => box.id === id));

/** Whether a run is being started, when the draft takes no edit. */
export const useLocked = (): boolean => useDraftState((state) => state.locked);

/** What the daemon says about the worksheets of a box. */
export const useEntries = (id: string): Entry[] =>
  useDraftState(({ preflight }) => preflight.entries.get(id) ?? NO_ENTRIES);
