/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: files.spec.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "./test";

test("the dialogs answer what the test queued, and nothing without it", async ({ app, files }) => {
  files.next(["/a.xlsx"]);
  const picked = await app.evaluate(async () => {
    const ask = { title: "t", kind: "k", extensions: ["xlsx"] };
    const { pick } = window.testPlatform.files;
    return [await pick(ask), await pick(ask)];
  });
  expect(picked).toEqual([["/a.xlsx"], []]);
});

test("shows a picture of a renderer, and no other file", async ({ app, daemon }) => {
  const previews = join(daemon.folder, "Previews", "a");
  mkdirSync(previews, { recursive: true });
  const preview = join(previews, "1.png");
  writeFileSync(preview, "png");

  const statuses = await app.evaluate(
    async (paths) => {
      const { previewUrl } = window.testPlatform.files;
      return Promise.all(paths.map(async (path) => (await fetch(previewUrl(path))).status));
    },
    [preview, join(daemon.folder, "Settings", "UserSettings.json")],
  );

  expect(statuses).toEqual([200, 403]);
});

test("saves a picture of a renderer, and no other file", async ({ app, files, daemon }) => {
  const previews = join(daemon.folder, "Previews", "a");
  mkdirSync(previews, { recursive: true });
  const preview = join(previews, "1.png");
  writeFileSync(preview, "png");
  const target = join(files.documents, "copy.png");
  const save = (path: string) =>
    app.evaluate((path) => window.testPlatform.files.savePreview(path, "copy.png").catch(() => "refused"), path);

  expect(await save(preview)).toBe(false);
  files.next(target);
  expect(await save(preview)).toBe(true);
  expect(readFileSync(target, "utf8")).toBe("png");
  expect(await save(join(daemon.folder, "Settings", "UserSettings.json"))).toBe("refused");
});

test("reads a log to its last whole line and tells when a file changed", async ({ app, daemon }) => {
  const log = join(daemon.folder, "Logs", "Runs", "a.log");
  mkdirSync(join(daemon.folder, "Logs", "Runs"), { recursive: true });
  writeFileSync(log, "một\nhai\nb");

  const read = await app.evaluate(async (log) => {
    const { readLog, modified } = window.testPlatform.files;
    return { part: await readLog(log, 0), times: await modified([log, `${log}.none`]) };
  }, log);

  expect(read.part).toEqual({ text: "một\nhai\n", end: Buffer.byteLength("một\nhai\n") });
  expect(read.times).toEqual([expect.any(Number), null]);
});

test("tells of dropped files and records what is opened", async ({ app, files }) => {
  await app.evaluate(() => {
    window.testPlatform.files.onDrop({
      over: () => {},
      left: () => {},
      dropped: (paths) => void window.testPlatform.files.open(paths[0]),
    });
  });
  await files.over();
  await files.drop(["/a.pptx"]);
  await expect.poll(() => files.opened).toEqual([{ how: "open", path: "/a.pptx" }]);
});
