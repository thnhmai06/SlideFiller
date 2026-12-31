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

import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Page } from "../../../clients/desktop/e2e/test";

export const WIDTH = 2560;
export const HEIGHT = 1440;
/** The film runs a little faster than the hand moved, so the story fits in a minute. */
const PACE = 1.25;

/** Films the window. The browser sends a frame only when something changed, so every frame carries its own duration. */
export async function startCamera(page: Page) {
  const folder = mkdtempSync(join(tmpdir(), "slidefiller-film-"));
  const taken: number[] = [];
  const session = await page.context().newCDPSession(page);
  const file = (index: number) => `${String(index).padStart(5, "0")}.jpg`;
  session.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    writeFileSync(join(folder, file(taken.length)), Buffer.from(data, "base64"));
    taken.push(metadata.timestamp ?? Date.now() / 1000);
    void session.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  await session.send("Page.startScreencast", { format: "jpeg", quality: 95, maxWidth: WIDTH, maxHeight: HEIGHT });

  return {
    /** Writes `path`.mp4, `height` pixels high, and answers the length in seconds. `poster` adds its first picture, `path`.webp. */
    async stop(path: string, { height = HEIGHT, poster = true } = {}): Promise<number> {
      const end = Date.now() / 1000;
      const length = (end - taken[0]) / PACE;
      await session.send("Page.stopScreencast");
      const list = taken.map(
        (at, index) =>
          `file '${file(index)}'\nduration ${Math.max(((taken[index + 1] ?? end) - at) / PACE, 0.001).toFixed(4)}`,
      );
      mkdirSync(join(path, ".."), { recursive: true });
      writeFileSync(join(folder, "frames.txt"), `${list.join("\n")}\nfile '${file(taken.length - 1)}'\n`);
      const encode =
        "-c:v libx264 -preset slow -crf 21 -tune animation -pix_fmt yuv420p -movflags +faststart -an".split(" ");
      const input = ["-f", "concat", "-i", join(folder, "frames.txt")];
      const filter = `fps=30,scale=${(height * WIDTH) / HEIGHT}:${height}:out_range=tv:out_color_matrix=bt709`;
      const colors = "-colorspace bt709 -color_primaries bt709 -color_trc bt709".split(" ");
      // The list needs its last frame twice, which would hold it for twice as long.
      ffmpeg([...input, "-t", length.toFixed(3), "-vf", filter, ...encode, ...colors, `${path}.mp4`]);
      if (poster) ffmpeg(["-i", join(folder, file(0)), "-quality", "82", `${path}.webp`]);
      rmSync(folder, { recursive: true });
      return length;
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
