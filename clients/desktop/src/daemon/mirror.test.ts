/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: mirror.test.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { beforeEach, expect, test } from "vitest";
import { DaemonClient } from "./client";
import type { Events, Run, Settings, Worksheet } from "./contract";
import { FakePipe } from "./fake-pipe";
import { createMirror } from "./mirror";

const T = "2026-12-24T09:15:00+07:00";
const INFO = { version: "2.0.0", releasedAt: T, logPath: "/l", folder: "/f" };
const UPDATE = { status: "Idle", lastChecked: null, release: null, downloaded: 0, error: null } as const;
const settings = (files: number) => ({ performance: { maxConcurrentWorksheets: files } }) as Settings;

function sheet(name: string, order: number | null, current = 0): Worksheet {
  const rest = { source: name, presentation: `/o/${name}.pptx`, status: "Pending", total: 32 } as const;
  return { name, order, current, ...rest, warnings: 0, finished: null, error: null };
}
function run(name: string, order: number | null, ...worksheets: Worksheet[]): Run {
  const head = { name, order, status: "Pending", created: T, finished: null } as const;
  const workbook = { name: "W", path: "/i/W.xlsx", status: "Pending", warnings: 0, worksheets } as const;
  const template = { name: "T", path: "/i/T.pptx", slide: 1, status: "Pending", warnings: 0 } as const;
  return { ...head, saveFolder: "/o", logPath: "/l", warnings: 0, templates: [{ ...template, workbooks: [workbook] }] };
}
/** Lets the answers that are already there arrive, and a burst of events be shown. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 120));

let pipe: FakePipe;
let answers: Record<string, unknown>;

beforeEach(() => {
  pipe = new FakePipe();
  answers = {
    "run.list": { revision: 5, runs: [run("A", 1, sheet("S1", 1), sheet("S2", 2)), run("B", 2, sheet("S1", 1))] },
    "settings.get": { revision: 2, settings: settings(5) },
    "update.get": { revision: 1, update: UPDATE },
    "daemon.getInfo": INFO,
  };
  pipe.reply = (message) => answers[message];
});

function tell<E extends keyof Events>(type: E, body: Omit<Events[E], "timestamp">) {
  pipe.event(type, { ...body, timestamp: T });
}
async function loaded() {
  const mirror = createMirror(new DaemonClient(pipe));
  pipe.connect();
  await settle();
  return mirror;
}

test("connect_readsTheWholeState", async () => {
  const mirror = createMirror(new DaemonClient(pipe));
  expect(mirror.getState().runs).toBeNull();

  pipe.connect();
  await settle();

  expect(mirror.getState()).toMatchObject({ settings: settings(5), update: UPDATE, info: INFO });
  expect(mirror.getState().runs?.map((r) => r.name)).toEqual(["A", "B"]);
});

test("event_beforeTheListArrives_isAppliedOnlyWhenNewer", async () => {
  pipe.reply = (message) => (message === "run.list" ? undefined : answers[message]);
  const mirror = createMirror(new DaemonClient(pipe));
  pipe.connect();
  const asked = pipe.sent.findIndex((call) => call.params[0] === "run.list");

  tell("run.deleted", { revision: 5, run: "A" });
  tell("run.deleted", { revision: 6, run: "B" });
  pipe.answer(asked, answers["run.list"]);
  await settle();

  expect(mirror.getState().runs?.map((r) => r.name)).toEqual(["A"]);
});

test("worksheetChanged_replacesThatWorksheetOnly", async () => {
  const mirror = await loaded();
  const before = mirror.getState().runs;

  tell("run.worksheet.changed", { revision: 6, run: "A", template: "T", workbook: "W", worksheet: sheet("S2", 2, 9) });

  await settle();
  const [a, b] = mirror.getState().runs ?? [];
  expect(a.templates[0].workbooks[0].worksheets.map((w) => w.current)).toEqual([0, 9]);
  expect(a.templates[0].workbooks[0].worksheets[0]).toBe(before?.[0].templates[0].workbooks[0].worksheets[0]);
  expect(b).toBe(before?.[1]);
});

test("changes_ofAWorksheetUnderTwoTemplates_touchTheAddressedOneOnly", async () => {
  const two = run("A", 1, sheet("S1", 1));
  two.templates.push({ ...two.templates[0], name: "U" });
  answers["run.list"] = { revision: 5, runs: [two] };
  const mirror = await loaded();
  const [t] = mirror.getState().runs?.[0].templates ?? [];
  const at = { run: "A", template: "U" };

  tell("run.worksheet.changed", { revision: 6, ...at, workbook: "W", worksheet: sheet("S1", 1, 9) });
  tell("run.workbook.changed", {
    revision: 7,
    ...at,
    workbook: { name: "W", path: "/i/W.xlsx", status: "Running", warnings: 2 },
  });
  tell("run.template.changed", {
    revision: 8,
    run: "A",
    template: { name: "U", path: "/i/T.pptx", slide: 1, status: "Running", warnings: 2 },
  });
  await settle();

  const [same, changed] = mirror.getState().runs?.[0].templates ?? [];
  expect(same).toBe(t);
  expect(changed).toMatchObject({ status: "Running", warnings: 2, workbooks: [{ warnings: 2 }] });
  expect(changed.workbooks[0].worksheets[0].current).toBe(9);

  tell("run.worksheet.reordered", {
    revision: 9,
    run: "A",
    worksheets: [
      { template: "U", workbook: "W", worksheet: "S1" },
      { template: "T", workbook: "W", worksheet: "S1" },
    ],
  });
  await settle();
  const orders = mirror.getState().runs?.[0].templates.map((item) => item.workbooks[0].worksheets[0].order);
  expect(orders).toEqual([2, 1]);
});

test("headChanged_keepsWhatIsInside", async () => {
  const mirror = await loaded();
  const { templates, ...head } = run("A", 1);

  tell("run.changed", { revision: 6, run: { ...head, status: "Running" } });
  tell("run.workbook.changed", {
    revision: 7,
    run: "A",
    template: "T",
    workbook: { name: "W", path: "/i/W.xlsx", status: "Running", warnings: 3 },
  });

  await settle();
  const a = mirror.getState().runs?.[0];
  expect(a).toMatchObject({ status: "Running", templates: [{ workbooks: [{ status: "Running", warnings: 3 }] }] });
  expect(a?.templates[0].workbooks[0].worksheets).toHaveLength(2);
});

test("reordered_numbersTheListedItemsFromOne", async () => {
  const mirror = await loaded();

  tell("run.reordered", { revision: 6, runs: ["B", "A"] });
  tell("run.worksheet.reordered", {
    revision: 7,
    run: "A",
    worksheets: [
      { template: "T", workbook: "W", worksheet: "S2" },
      { template: "T", workbook: "W", worksheet: "S1" },
    ],
  });

  await settle();
  const runs = mirror.getState().runs ?? [];
  expect(runs.map((r) => [r.name, r.order])).toEqual([
    ["A", 2],
    ["B", 1],
  ]);
  expect(runs[0].templates[0].workbooks[0].worksheets.map((w) => w.order)).toEqual([2, 1]);
});

test("addedAndDeleted_followFromTheInsideOut", async () => {
  const mirror = await loaded();

  tell("run.added", { revision: 6, run: run("C", 3, sheet("S1", 1)) });
  tell("run.worksheet.deleted", { revision: 7, run: "B", template: "T", workbook: "W", worksheet: "S1" });
  tell("run.workbook.deleted", { revision: 8, run: "B", template: "T", workbook: "W" });
  await settle();
  expect(mirror.getState().runs?.[1].templates[0].workbooks).toEqual([]);
  tell("run.template.deleted", { revision: 9, run: "B", template: "T" });
  await settle();
  expect(mirror.getState().runs?.[1].templates).toEqual([]);
  tell("run.deleted", { revision: 10, run: "B" });

  await settle();
  expect(mirror.getState().runs?.map((r) => r.name)).toEqual(["A", "C"]);
});

test("reconnect_readsAgain_alsoWhenTheRevisionStartedOver", async () => {
  const mirror = await loaded();
  tell("settings.changed", { revision: 9, settings: settings(1) });

  pipe.disconnect();
  await settle();
  expect(mirror.getState().runs).toHaveLength(2); // what was drawn stays
  answers["run.list"] = { revision: 0, runs: [] };
  answers["settings.get"] = { revision: 0, settings: settings(7) };
  pipe.connect();
  await settle();
  tell("run.added", { revision: 1, run: run("N", 1) });
  tell("settings.changed", { revision: 1, settings: settings(8) });

  await settle();
  expect(mirror.getState().runs?.map((r) => r.name)).toEqual(["N"]);
  expect(mirror.getState().settings).toEqual(settings(8));
});

test("reconnect_beforeTheFirstAnswer_dropsTheOldEvents", async () => {
  pipe.reply = () => undefined;
  const mirror = createMirror(new DaemonClient(pipe));
  pipe.connect();
  tell("run.deleted", { revision: 90, run: "A" });
  pipe.disconnect();
  pipe.reply = (message) => answers[message];
  pipe.connect();
  await settle();

  expect(mirror.getState().runs?.map((r) => r.name)).toEqual(["A", "B"]);
});

test("events_inABurst_areShownOnce", async () => {
  const mirror = await loaded();
  let shown = 0;
  mirror.subscribe(() => shown++);
  for (const current of [1, 2, 3]) {
    tell("run.worksheet.changed", {
      revision: 5 + current,
      run: "A",
      template: "T",
      workbook: "W",
      worksheet: sheet("S1", 1, current),
    });
  }
  await settle();
  expect(shown).toBe(1);
  expect(mirror.getState().runs?.[0].templates[0].workbooks[0].worksheets[0].current).toBe(3);
});

test("disconnect_dropsTheBurstNotYetShown", async () => {
  const mirror = await loaded();
  const before = mirror.getState().runs;

  tell("run.added", { run: run("C", 3), revision: 6 });
  pipe.disconnect();
  await settle();

  expect(mirror.getState().runs).toBe(before);
});
