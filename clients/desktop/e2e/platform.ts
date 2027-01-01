/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: platform.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { DropListener, PipeListener, Platform, RendererListener, Shell, ShellListener } from "@/platform/platform";

declare global {
  interface Window {
    bridge?: PipeListener;
    bridgeDrop?: DropListener;
    /** A line of a renderer, `null` when it has ended. */
    bridgeRendered?: (id: number, line: string | null) => void;
    /** What the app asked of the system, newest last, and the way to do what a user does there. */
    shellCalls: [string, ...unknown[]][];
    shellListener?: ShellListener;
    testPlatform: Platform;
    bridgeFiles<T>(call: string, ...args: unknown[]): Promise<T>;
    bridgeOpen(): Promise<void>;
    bridgeWrite(message: string): Promise<void>;
    bridgeRelease(): Promise<void>;
  }
}

window.shellCalls = [];
const renderers = new Map<number, RendererListener>();
let started = 0;
window.bridgeRendered = (id, line) => {
  if (line === null) renderers.get(id)?.ended();
  else renderers.get(id)?.line(line);
};
const told =
  (call: keyof Shell) =>
  async (...args: unknown[]) =>
    void window.shellCalls.push([call, ...args]);

/** Takes the place of `src/platform/tauri.ts` in the browser of the tests (see `vite.config.ts`). */
export const tauriPlatform: Platform = {
  pipe: {
    open(listener) {
      window.bridge = {
        ...listener,
        opened: () => {
          console.log("bridge: opened"); // tells a test that the app is connected again
          listener.opened();
        },
      };
      void window.bridgeOpen();
    },
    write: (message) => void window.bridgeWrite(message),
    release: () => window.bridgeRelease(),
  },
  preferences: {
    load: async () => JSON.parse(localStorage.getItem("preferences") ?? "null"),
    save: async (preferences) => localStorage.setItem("preferences", JSON.stringify(preferences)),
  },
  draft: {
    load: async () => JSON.parse(localStorage.getItem("draft") ?? "null"),
    save: async (draft) => localStorage.setItem("draft", JSON.stringify(draft)),
  },
  files: {
    pick: (ask) => window.bridgeFiles("pick", ask),
    pickFolder: (ask) => window.bridgeFiles("pickFolder", ask),
    exportLogs: (name) => window.bridgeFiles("exportLogs", name),
    writeFailure: async () => {},
    savePreview: (preview, name) => window.bridgeFiles("savePreview", preview, name),
    modified: (paths) => window.bridgeFiles("modified", paths),
    open: (path) => window.bridgeFiles("open", path),
    reveal: (path) => window.bridgeFiles("reveal", path),
    renderer(path, listener) {
      const id = ++started;
      renderers.set(id, listener);
      let last: Promise<unknown> = window.bridgeFiles("startRenderer", id, path);
      const send = (call: string, ...args: unknown[]) => {
        last = last.then(() => window.bridgeFiles(call, id, ...args));
      };
      return { write: (line) => send("writeRenderer", line), end: () => send("endRenderer") };
    },
    previewUrl: (path) => `/__preview?path=${encodeURIComponent(path)}`,
    readLog: (path, from) => window.bridgeFiles("readLog", path, from),
    onDrop(listener) {
      window.bridgeDrop = listener;
      return () => {
        window.bridgeDrop = undefined;
      };
    },
  },
  shell: {
    listen(listener) {
      window.shellListener = listener;
    },
    setTitle: told("setTitle"),
    setProgress: told("setProgress"),
    setTray: told("setTray"),
    notify: told("notify"),
    show: told("show"),
    hide: told("hide"),
    openPage: told("openPage"),
    quit: told("quit"),
  },
  machine: () => window.bridgeFiles("machine"),
  refusedFolder: async () => null,
};
// For the tests of the bridge itself.
window.testPlatform = tauriPlatform;
