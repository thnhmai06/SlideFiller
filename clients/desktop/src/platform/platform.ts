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

/** What the app needs from the program around it. Tauri, the test bridge and the stories each implement it. */
export interface Platform {
  readonly pipe: Pipe;
  readonly preferences: PreferenceFile;
  readonly draft: PreferenceFile;
  readonly files: Files;
  readonly shell: Shell;
  /** What the app needs to know of the machine before its first screen. */
  machine(): Promise<Machine>;
  /** The data folder beside the app when it cannot be used, else `null`. Nothing may be started then. */
  refusedFolder(): Promise<string | null>;
}

export type Machine = {
  os: "windows" | "macos" | "linux";
  /** Whether a hidden window can be opened again: from a tray, or from the Dock of macOS. */
  tray: boolean;
};

/** The connection to the daemon. The platform starts the daemon, connects, and connects again after a loss. */
export interface Pipe {
  /** Starts connecting. Only one listener is served: a second call takes over from the first. */
  open(listener: PipeListener): void;
  /** Sends one JSON-RPC message. Without a connection it is dropped. */
  write(message: string): void;
  /** From now on the connection is not made again and the daemon not started, so that it can end. */
  release(): Promise<void>;
}

export interface PipeListener {
  opened(): void;
  received(message: string): void;
  closed(): void;
}

/** A file of this app in the data folder: its settings, or the draft of New. */
export interface PreferenceFile {
  /** The parsed file, or `null` when there is none or it cannot be read. */
  load(): Promise<unknown>;
  save(content: object): Promise<void>;
}

/** The files of the user. Every path is a full one of the machine. */
export interface Files {
  /** Asks for files that are there already. Empty: the user chose none. */
  pick(ask: { title: string; kind: string; extensions: string[]; many?: boolean }): Promise<string[]>;
  /** Asks for a folder. `from` is the one shown first. */
  pickFolder(ask: { title: string; from?: string }): Promise<string | null>;
  /** Asks where to put a ZIP file with the logs of the daemon and of every run, and makes it. `null`: no place was chosen. */
  exportLogs(name: string): Promise<string | null>;
  /** When each file was last written, in milliseconds, or `null` when it cannot be reached. */
  modified(paths: string[]): Promise<(number | null)[]>;
  /** Opens a workbook or a presentation in its program. */
  open(path: string): Promise<void>;
  /** Shows a file in the file manager, or opens the folder when the path is one. */
  reveal(path: string): Promise<void>;
  /** Starts a renderer of a template: it draws the slides it is asked for. Any file but a presentation is refused. */
  renderer(path: string, listener: RendererListener): Renderer;
  /** The address at which the page can show a picture of a renderer. */
  previewUrl(path: string): string;
  /** Asks where to put a copy of a picture of a renderer, and makes it. `false`: no place was chosen. */
  savePreview(preview: string, name: string): Promise<boolean>;
  /** Keeps what went wrong with the page, for the exported logs, in place of the failure before. */
  writeFailure(text: string): Promise<void>;
  /** Reads a log from a byte on. `end` is the byte to go on from; a line that is not finished yet is left for then. */
  readLog(path: string, from: number): Promise<{ text: string; end: number }>;
  /** Tells when files are dragged over the window and dropped. Returns what stops it. */
  onDrop(listener: DropListener): () => void;
}

/** A process that draws the slides of one presentation, told and telling one JSON message a line. */
export interface Renderer {
  write(line: string): void;
  /** Closes its input after what was written. One that does not end then is killed. */
  end(): void;
}

export interface RendererListener {
  line(text: string): void;
  /** The process is gone, or could not be started. */
  ended(): void;
}

export interface DropListener {
  over(): void;
  left(): void;
  dropped(paths: string[]): void;
}

/** What the app shows around its page, and what the user asks for there. */
export interface Shell {
  /** Starts telling what the user does. Until then the window closes by itself. */
  listen(listener: ShellListener): void;
  /** The title of the window. */
  setTitle(title: string): void;
  /** The progress on the icon in the taskbar, `null` for none. */
  setProgress(progress: Progress | null): void;
  setTray(tray: Tray): void;
  notify(notice: Notice): void;
  show(): void;
  hide(): void;
  /** Opens an `https` address in the browser. */
  openPage(address: string): Promise<void>;
  /** Ends the app at once, and opens it again after `restart`, which also puts a downloaded update in place. */
  quit(restart: boolean): Promise<void>;
}

export interface ShellListener {
  /** The window is asked to close, and stays until the app hides it or quits. */
  closing(): void;
  /** An item of the tray was chosen. */
  chosen(item: string): void;
  /** A notification was pressed. */
  opened(notice: string): void;
  /** The desktop shows a tray only now, after the app was started without one. */
  trayCame(): void;
}

/** `part` lies between 0 and 1. `null`: how much there is to do is unknown. */
export type Progress = { part: number | null };
/** The groups of the menu, with a line between them. A click on the icon chooses the item `show`. */
export type Tray = { tooltip: string; groups: { id: string; label: string }[][] };
/** `id` comes back when it is pressed. */
export type Notice = { id: string; title: string; body: string };
