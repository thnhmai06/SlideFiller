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
    body: (run: string, reason: string) => `${reason} The other worksheets in ${run} continue.`,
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
  refused: {
    title: "SlideFiller cannot save here",
    why: "Your settings and runs are kept beside the app, but this folder cannot be used:",
    remedy: {
      windows: "Move the whole SlideFiller folder to one of your own folders, then open the app from there.",
      macos: "In the Finder, move SlideFiller to another folder, such as Applications, then open it from there.",
      linux: "Move the .AppImage file to one of your own folders, then open it from there.",
    },
    quit: "Quit",
  },
};
