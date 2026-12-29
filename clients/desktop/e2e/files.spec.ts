import { mkdirSync, writeFileSync } from "node:fs";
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

test("reads a template, and no other file", async ({ app, files }) => {
  const template = join(files.documents, "a.pptx");
  writeFileSync(template, "pptx");
  const other = join(files.documents, "a.txt");
  writeFileSync(other, "text");

  const read = await app.evaluate(
    async (paths) => {
      const { readTemplate } = window.testPlatform.files;
      const sizes = paths.map((path) =>
        readTemplate(path).then(
          ({ byteLength }) => byteLength,
          () => null,
        ),
      );
      return Promise.all(sizes);
    },
    [template, other],
  );

  expect(read).toEqual([4, null]);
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
