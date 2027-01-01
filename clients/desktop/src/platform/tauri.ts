/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: tauri.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { Channel, convertFileSrc, invoke } from "@tauri-apps/api/core";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import type { Platform, ShellListener } from "./platform";

type PipeMessage = { type: "opened" } | { type: "received"; messages: string[] } | { type: "closed" };

type RendererMessage = { type: "line"; line: string } | { type: "ended" };

type ShellMessage = { type: keyof ShellListener; id: string };

// Two invokes under way may reach Rust in either order, so each write waits for the one before.
let written: Promise<unknown> = Promise.resolve();

// The same for the draft, which is saved apart from the window and so could be written twice at once.
let drafted: Promise<unknown> = Promise.resolve();

/** The platform of the packaged app: the Rust side holds the pipe and reaches the files. */
export const tauriPlatform: Platform = {
  pipe: {
    open(listener) {
      const channel = new Channel<PipeMessage>();
      channel.onmessage = (event) => {
        if (event.type !== "received") return listener[event.type]();
        // Each on its own, so that one that fails does not take the rest along.
        for (const message of event.messages) queueMicrotask(() => listener.received(message));
      };
      void invoke("pipe_open", { channel });
    },
    write(message) {
      // The error is not logged: a message can hold a password.
      written = written.then(() => invoke("pipe_write", { message })).catch(() => console.error("pipe_write failed"));
    },
    release: () => invoke("pipe_release"),
  },
  preferences: {
    load: () => invoke("preferences_load"),
    save: (preferences) => invoke("preferences_save", { preferences }),
  },
  draft: {
    load: () => invoke("draft_load"),
    save(draft) {
      const saved = drafted.then(() => invoke<void>("draft_save", { draft }));
      drafted = saved.catch(() => {});
      return saved;
    },
  },
  files: {
    pick: ({ many = false, ...ask }) => invoke("pick_files", { ...ask, many }),
    pickFolder: (ask) => invoke("pick_folder", ask),
    exportLogs: (name) => invoke("export_logs", { name }),
    savePreview: (preview, name) => invoke("save_preview", { preview, name }),
    modified: (paths) => invoke("files_modified", { paths }),
    open: (path) => invoke("open_file", { path }),
    reveal: (path) => invoke("reveal", { path }),
    renderer(path, listener) {
      const channel = new Channel<RendererMessage>();
      channel.onmessage = (message) => (message.type === "line" ? listener.line(message.line) : listener.ended());
      const id = invoke<number>("renderer_start", { path, channel });
      // Two invokes under way may reach Rust in either order, so each waits for the one before.
      let last: Promise<unknown> = id.catch(() => listener.ended());
      const send = (command: string, more?: object) => {
        last = last.then(async () => invoke(command, { id: await id, ...more })).catch(() => {});
      };
      return {
        write: (line) => send("renderer_write", { line }),
        end: () => send("renderer_end"),
      };
    },
    previewUrl: (path) => convertFileSrc(path),
    writeFailure: (text) => invoke("log_failure", { text }),
    readLog: (path, from) => invoke("log_read", { path, from }),
    onDrop(listener) {
      const stop = getCurrentWebview().onDragDropEvent(({ payload }) => {
        // A drag without files, such as of a piece of text, is not one to tell of.
        if (payload.type === "enter" && payload.paths.length) listener.over();
        else if (payload.type === "drop" && payload.paths.length) listener.dropped(payload.paths);
        else if (payload.type === "drop" || payload.type === "leave") listener.left();
      });
      return () => void stop.then((unlisten) => unlisten());
    },
  },
  shell: {
    listen(listener) {
      const channel = new Channel<ShellMessage>();
      channel.onmessage = ({ type, id }) => {
        if (type === "closing" || type === "trayCame") listener[type]();
        else listener[type](id);
      };
      void invoke("shell_listen", { channel });
    },
    setTitle: (title) => void invoke("shell_title", { title }),
    setProgress: (progress) => void invoke("shell_progress", { progress }),
    setTray: (tray) => void invoke("shell_tray", { tray }),
    notify: (notice) => void invoke("shell_notify", { notice }),
    show: () => void invoke("shell_show"),
    hide: () => void invoke("shell_hide"),
    openPage: (address) => invoke("shell_open_page", { address }),
    quit: (restart) => invoke("shell_quit", { restart }),
  },
  machine: () => invoke("machine"),
  refusedFolder: () => invoke("folder_refused"),
};
