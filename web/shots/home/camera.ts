/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: camera.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { type Page, test } from "../../../clients/desktop/e2e/test";

export const WIDTH = 1920;
export const HEIGHT = 1080;
/** Pixels of the screen for each of the page: the window is 1280 x 720. */
export const DENSITY = 1.5;

const DISPLAY = ":97";
/** What a program needs to be on the screen of the film. */
export const ON_SCREEN = { ...process.env, DISPLAY, XCURSOR_THEME: "breeze_cursors", XCURSOR_SIZE: "36" };

/**
 * Runs the browser on a screen of its own that nobody sees, with a real pointer. The mouse of whoever uses the computer
 * stays free. KWin draws the screen with the graphics card, and the X server in it lets the pointer be moved and filmed.
 */
export const filmed = test.extend<object, { launchOptions: object }>({
  launchOptions: [
    async ({ launchOptions }, use) => {
      const socket = `/tmp/.X11-unix/X${DISPLAY.slice(1)}`;
      if (existsSync(socket)) throw new Error(`The display ${DISPLAY} is in use.`);
      const size = ["--width", `${WIDTH}`, "--height", `${HEIGHT}`];
      const server = `Xwayland ${DISPLAY} -geometry ${WIDTH}x${HEIGHT} -fullscreen -noreset`;
      const screen = spawn(
        "dbus-run-session",
        ["kwin_wayland", "--virtual", ...size, "--socket", "slidefiller-film", "--no-lockscreen"].concat(
          "--no-global-shortcuts",
          "--exit-with-session",
          server,
        ),
        { stdio: "ignore", detached: true },
      );
      const ended = once(screen, "exit");
      const stop = () => screen.pid && process.kill(-screen.pid);
      for (let turn = 0; !existsSync(socket); turn++) {
        if (turn > 100 || screen.exitCode !== null) {
          if (screen.exitCode === null) stop();
          throw new Error("The screen of the film did not start.");
        }
        await wait(100);
      }
      await use({ ...launchOptions, env: ON_SCREEN });
      stop();
      await ended;
      while (existsSync(socket)) await wait(50);
    },
    { scope: "worker" },
  ],
  // The page fills the screen: the bar that the browser keeps for itself stands above the edge.
  page: async ({ page }, use) => {
    const bar = Math.ceil((await page.evaluate(() => outerHeight - innerHeight)) * DENSITY);
    const place = ["windowmove", "0", `${-bar}`, "windowsize", `${WIDTH}`, `${HEIGHT + bar}`];
    execFileSync("xdotool", ["search", "--onlyvisible", "--name", "Chrom", ...place], { env: ON_SCREEN });
    // The bar can end within a pixel, and then the page is a part of a pixel higher than the screen.
    await page.waitForFunction((height) => innerHeight >= height, HEIGHT / DENSITY);
    await use(page);
  },
});

/** Films the screen, 60 frames a second. */
export async function startCamera() {
  const folder = mkdtempSync(join(tmpdir(), "slidefiller-film-"));
  const raw = join(folder, "raw.mkv");
  const grab = `-f x11grab -draw_mouse 1 -framerate 60 -video_size ${WIDTH}x${HEIGHT} -i ${DISPLAY}`.split(" ");
  const quick = "-c:v libx264 -preset ultrafast -crf 8 -progress pipe:1 -stats_period 0.1".split(" ");
  const camera = spawn("ffmpeg", ["-v", "error", ...grab, ...quick, raw], {
    env: ON_SCREEN,
    stdio: ["pipe", "pipe", "inherit"],
  });
  const ended = once(camera, "exit");
  const [first] = await Promise.race([once(camera.stdout, "data"), ended]);
  if (camera.exitCode !== null) throw new Error("ffmpeg could not film the screen.");
  camera.stdout.resume();
  // Some of the film is taken before the first report.
  const start = Date.now() - Number(/out_time_us=(\d+)/.exec(`${first}`)?.[1] ?? 0) / 1000;
  const cuts: string[] = [];

  return {
    /** Waits for the app, and leaves what takes longer than a moment out of the film. */
    async skip(until: Promise<unknown>) {
      const from = (Date.now() - start) / 1000 + 0.35;
      await until;
      const to = (Date.now() - start) / 1000 - 0.05;
      if (to > from) cuts.push(`between(t,${from.toFixed(2)},${to.toFixed(2)})`);
    },

    /** Writes `path`.mp4, `height` pixels high. `poster` adds its first picture, `path`.webp. */
    async stop(path: string, { height = HEIGHT, poster = true } = {}) {
      camera.stdin.end("q");
      const [code] = await ended;
      if (code) throw new Error(`ffmpeg stopped with the code ${code}.`);
      mkdirSync(join(path, ".."), { recursive: true });
      const encode =
        "-c:v libx264 -preset medium -crf 21 -tune animation -pix_fmt yuv420p -movflags +faststart -an".split(" ");
      // First the frames that a busy computer lost, or the film would run faster there.
      const kept = `fps=60,select='not(${cuts.join("+") || 0})',setpts=N/60/TB`;
      const filter = `${kept},scale=${(height * WIDTH) / HEIGHT}:${height}:out_range=tv:out_color_matrix=bt709`;
      const colors = "-colorspace bt709 -color_primaries bt709 -color_trc bt709".split(" ");
      ffmpeg(["-i", raw, "-vf", filter, ...encode, ...colors, `${path}.mp4`]);
      if (poster) ffmpeg(["-i", raw, "-frames:v", "1", "-quality", "82", `${path}.webp`]);
      rmSync(folder, { recursive: true });
    },
  };
}

/** Takes one picture of the window, 1600 x 900. */
export async function snap(page: Page, path: string) {
  const png = await page.screenshot({ scale: "device" });
  ffmpeg(["-i", "-", "-vf", "scale=1600:900:flags=lanczos", "-quality", "86", path], png);
}

function ffmpeg(args: string[], input?: Buffer) {
  execFileSync("ffmpeg", ["-v", "error", "-y", ...args], { input });
}
