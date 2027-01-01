/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: files.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import type { Page } from "@playwright/test";
import { startRenderer } from "./daemon";

/** Does in Node what `src-tauri/src/files.rs` and the dialogs do in the app. */
export class TestFiles {
  /** The documents folder of the test, inside the folder that goes with the daemon. */
  readonly documents: string;
  /** What was opened or shown. */
  readonly opened: { how: "open" | "reveal"; path: string }[] = [];
  private readonly answers: unknown[] = [];
  private readonly renderers = new Map<number, ReturnType<typeof startRenderer>>();

  constructor(
    private readonly page: Page,
    private readonly user: string,
  ) {
    this.documents = join(user, "Documents");
    mkdirSync(this.documents);
  }

  /** Answers the next dialog: paths for `pick`, a path for `pickFolder`, `exportLogs` and `savePreview`. Without one it is closed. */
  next(answer: string | string[]): void {
    this.answers.push(answer);
  }

  async over(): Promise<void> {
    await this.page.evaluate(() => window.bridgeDrop?.over());
  }

  async drop(paths: string[]): Promise<void> {
    await this.page.evaluate((paths) => window.bridgeDrop?.dropped(paths), paths);
  }

  async serve(): Promise<void> {
    await this.page.exposeFunction("bridgeFiles", (call: keyof TestFiles["calls"], ...args: never[]) =>
      (this.calls[call] as (...args: never[]) => unknown)(...args),
    );
    await this.page.route("**/__preview?*", (route) => {
      const path = new URL(route.request().url()).searchParams.get("path") ?? "";
      return this.inside("Previews", path)
        ? route.fulfill({ path, contentType: "image/png" })
        : route.fulfill({ status: 403 });
    });
    this.page.once("close", () => {
      for (const renderer of this.renderers.values()) renderer.kill();
    });
  }

  private readonly calls = {
    // As the Rust commands: only for a presentation that is there.
    startRenderer: (id: number, path: string) => {
      const tell = (line: string | null) =>
        void this.page.evaluate(([id, line]) => window.bridgeRendered?.(id, line), [id, line] as const).catch(() => {}); // the page is closed
      if (!/\.(pptx|potx|ppsx)$/i.test(path) || !existsSync(path)) return tell(null);
      this.renderers.set(
        id,
        startRenderer(this.user, path, tell, () => tell(null)),
      );
    },
    writeRenderer: (id: number, line: string) => this.renderers.get(id)?.write(line),
    endRenderer: (id: number) => this.renderers.get(id)?.end(),
    machine: () => ({ os: "linux", tray: true }),
    pick: () => this.answers.shift() ?? [],
    pickFolder: () => this.answers.shift() ?? null,
    // Packing is tested in Rust.
    exportLogs: () => this.answers.shift() ?? null,
    // The Rust command refuses the same files.
    savePreview: (preview: string) => {
      if (!this.inside("Previews", preview)) throw new Error("not a preview");
      const target = this.answers.shift();
      if (typeof target !== "string") return false;
      copyFileSync(preview, target);
      return true;
    },
    modified: (paths: string[]) =>
      paths.map((path) => {
        const file = statSync(path, { throwIfNoEntry: false });
        return file ? Math.floor(file.mtimeMs) : null;
      }),
    open: (path: string) => void this.opened.push({ how: "open", path }),
    reveal: (path: string) => void this.opened.push({ how: "reveal", path }),
    // The logs of a test are short: no cap.
    readLog: (path: string, from: number) => {
      if (!this.inside("Logs", path)) throw new Error("not a log");
      const file = readFileSync(path);
      const start = file.length < from ? 0 : from;
      const end = Math.max(start, file.lastIndexOf("\n") + 1);
      return { text: file.toString("utf8", start, end), end };
    },
  };

  private inside(folder: string, path: string): boolean {
    return resolve(path).startsWith(join(this.user, folder) + sep);
  }
}
