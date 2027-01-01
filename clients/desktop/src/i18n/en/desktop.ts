/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: desktop.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

const many = (count: number, one: string) => `${count.toLocaleString("en")} ${one}${count === 1 ? "" : "s"}`;

/** What the app says outside its window, and while it restarts. */
export const desktop = {
  slides: (made: string) => `${made} slides…`,
  tray: { show: "Show window", hide: "Hide window", quit: "Quit" },
  hint: {
    title: "SlideFiller is still running",
    body: "Find it in the system tray. Your runs continue in the background.",
    dock: "Find it in the Dock. Your runs continue in the background.",
  },
  failed: {
    title: (worksheet: string) => `${worksheet} stopped`,
    body: (run: string, reason: string) => `${reason} The other worksheets in “${run}” continue.`,
  },
  ended: {
    done: (run: string) => `${run} is finished`,
    failed: (run: string) => `${run} ended with errors`,
    body: (slides: number, files: number) => `${many(slides, "slide")} in ${many(files, "presentation")}.`,
    failures: (count: number) => `${many(count, "worksheet")} failed.`,
    warnings: (count: number) => `${many(count, "warning")} to review.`,
  },
  update: {
    available: (version: string) => `SlideFiller ${version} is available`,
    availableBody: "Open About to download it.",
    ready: (version: string) => `SlideFiller ${version} is ready`,
    readyBody: "Restart the app to finish the update.",
  },
  leave: {
    stopping: "Saving your work…",
    restarting: "The app will restart by itself in a moment.",
  },
  crashed: {
    title: "The app could not show this screen",
    body: "Your runs are not affected. Reload to continue.",
    reload: "Reload",
  },
  refused: {
    title: "SlideFiller cannot save in its current location",
    why: "The app's data cannot be saved in:",
    remedy: "Move SlideFiller to a place that you can write to, then open it again from there.",
    quit: "Quit",
  },
};
