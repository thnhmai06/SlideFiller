import type { DropListener, PipeListener, Platform, Shell, ShellListener } from "@/platform/platform";

declare global {
  interface Window {
    bridge?: PipeListener;
    bridgeDrop?: DropListener;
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
    modified: (paths) => window.bridgeFiles("modified", paths),
    open: (path) => window.bridgeFiles("open", path),
    reveal: (path) => window.bridgeFiles("reveal", path),
    async readTemplate(path) {
      const file = await fetch(`/__template?path=${encodeURIComponent(path)}`);
      if (!file.ok) throw new Error("not a template");
      return file.arrayBuffer();
    },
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
