/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: run-log.test.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { DaemonClient } from "@/daemon/client";
import type { At, LogLine, Run } from "@/daemon/contract";
import { FakePipe } from "@/daemon/fake-pipe";
import { createMirror } from "@/daemon/mirror";
import { bookKey, createRunLogs, presentFrom, type RunLog, rowsOf, withLines } from "./run-log";
import { keyOf } from "./runs";

const EMPTY: RunLog = { own: [], templates: {}, books: {}, sheets: {} };
const A = keyOf({ run: "R", template: "T", workbook: "W", worksheet: "A" });
const B = keyOf({ run: "R", template: "T", workbook: "W", worksheet: "B" });
const onRun: At = { run: "R", template: null, workbook: null, worksheet: null, row: null };
const onSheet = (worksheet: string, row: number | null = null, template = "T"): At => ({
  run: "R",
  template,
  workbook: "W",
  worksheet,
  row,
});

let number = 0;
const line = (at: At, type: string, more: Partial<LogLine> & { slide?: number } = {}) => {
  const { slide, ...rest } = more;
  const content = { type, ...(slide ? { slide } : {}) } as LogLine["content"];
  const base = { number: ++number, timestamp: "2026-12-24T09:15:00Z", level: "Information", attempt: 1 } as const;
  return `${JSON.stringify({ ...base, at, content, message: "m", error: null, ...rest })}\n`;
};

test("withLines_sortsByLevel_andLeavesOutTechnicalLines", () => {
  const log = withLines(
    EMPTY,
    line(onRun, "Run.Started") +
      line({ ...onRun, template: "T", workbook: "W" }, "Workbook.Opened") +
      line(onSheet("A"), "Worksheet.Started") +
      line(onSheet("A", 1), "Row.Done", { slide: 1 }) +
      line(onSheet("A", 1), "Item.Filled", { level: "Debug" }) +
      '{"number":',
  );
  expect([log.own.length, log.books[bookKey("T", "W")].length, log.sheets[A].own.length]).toEqual([1, 1, 1]);
  expect(log.sheets[A].rows.get(1)).toHaveLength(1);
});

test("withLines_ofOneWorksheetUnderTwoTemplates_keepsThemApart", () => {
  const before = withLines(
    EMPTY,
    line({ ...onRun, template: "T" }, "Run.Started") +
      line({ ...onRun, template: "T", workbook: "W" }, "Workbook.Opened") +
      line(onSheet("A", 1), "Row.Done", { slide: 1 }),
  );
  const after = withLines(
    before,
    line({ ...onRun, template: "U" }, "Run.Started") + line(onSheet("A", 1, "U"), "Row.Done", { slide: 2 }),
  );
  const other = keyOf({ run: "R", template: "U", workbook: "W", worksheet: "A" });

  expect([after.own.length, after.templates.T.length, after.templates.U.length]).toEqual([0, 1, 1]);
  expect(after.templates.T).toBe(before.templates.T);
  expect(after.books[bookKey("T", "W")]).toBe(before.books[bookKey("T", "W")]);
  expect(after.books[bookKey("U", "W")]).toBeUndefined();
  expect(after.sheets[A]).toBe(before.sheets[A]);
  expect([after.sheets[A].slides.get(1), after.sheets[other].slides.get(1)]).toEqual([1, 2]);
});

test("withLines_changesOnlyWhatGotALine", () => {
  const before = withLines(EMPTY, line(onRun, "Run.Started") + line(onSheet("A"), "Worksheet.Started"));
  const after = withLines(before, line(onSheet("B"), "Worksheet.Started"));
  expect(after.own).toBe(before.own);
  expect(after.sheets[A]).toBe(before.sheets[A]);
  expect(before.sheets[B]).toBeUndefined();
});

test("rowsOf_countsOnlySlidesInTheFile_andPutsTheOneBeingMadeLast", () => {
  const done = (row: number, slide: number) => line(onSheet("A", row), "Row.Done", { slide });
  const first = withLines(EMPTY, done(5, 1) + done(6, 2) + done(7, 3));
  const rows = (log: RunLog, current: number, live?: number) =>
    rowsOf(log.sheets[A], { status: "Running", current }, live ? atWork(live) : undefined).map((r) => r.row);
  const atWork = (...numbers: number[]) =>
    Object.fromEntries(numbers.map((row) => [row, { row, status: "Processing" as const, stage: "None" as const }]));

  expect(rows(first, 2, 7)).toEqual([5, 6, 7]);
  const several = rowsOf(first.sheets[A], { status: "Running", current: 2 }, atWork(9, 7, 6));
  expect(several.map((r) => [r.row, r.live !== null])).toEqual([
    [5, false],
    [6, false],
    [7, true],
    [9, true],
  ]);
  expect(rowsOf(first.sheets[A], { status: "Paused", current: 2 }, atWork(7, 9))).toHaveLength(2);
  expect(rows(first, 2)).toEqual([5, 6]);
  const over = withLines(first, line(onSheet("A"), "Worksheet.StartedOver") + done(5, 1));
  expect(rows(over, 3)).toEqual([5]);
});

test("presentFrom_startsAgainAfterAnError_notAfterAPause", () => {
  const present = (...parts: string[]) => presentFrom(withLines(EMPTY, parts.join("")).own);
  const failed = line(onRun, "Daemon.Failed", { level: "Error" });
  expect(present(line(onRun, "Run.Started"), line(onRun, "Run.Paused"), line(onRun, "Run.Resumed"))).toBe(0);
  expect(present(line(onRun, "Run.Started"), failed, line(onRun, "Run.Resumed", { attempt: 2 }))).toBe(2);
  expect(present(line(onRun, "Run.Started"), failed, line(onRun, "Worksheet.Read", { attempt: 2 }))).toBe(2);
});

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

/** A run whose log file is `file.text`. */
async function following() {
  const file = { text: line(onRun, "Run.Started") };
  const pipe = new FakePipe();
  const run = { name: "R", logPath: "/log", templates: [] } as unknown as Run;
  pipe.reply = (message) => (message === "run.list" ? { revision: 0, runs: [run] } : undefined);
  const client = new DaemonClient(pipe);
  const mirror = createMirror(client);
  const readLog = vi.fn(async (_: string, from: number) => {
    const start = from > file.text.length ? 0 : from;
    return { text: file.text.slice(start), end: file.text.length };
  });
  const logs = createRunLogs(client, mirror, { readLog });
  pipe.connect();
  await vi.advanceTimersByTimeAsync(0);
  const more = async (text: string) => {
    file.text += text;
    pipe.event("run.logged", { run: "R" });
    await vi.advanceTimersByTimeAsync(200);
  };
  return { file, pipe, logs, readLog, more };
}

test("watch_followsTheFile_readingOnlyWhatIsNew", async () => {
  const { logs, readLog, more, file } = await following();
  await more("");
  expect(readLog, "nobody looks").not.toHaveBeenCalled();

  const stop = logs.watch("R");
  await vi.advanceTimersByTimeAsync(0);
  const end = file.text.length;
  expect(logs.store.getState().logs.R.own).toHaveLength(1);

  readLog.mockClear();
  await more(line(onRun, "Run.Paused"));
  expect(readLog.mock.calls[0]).toEqual(["/log", end]);
  expect(logs.store.getState().logs.R.own).toHaveLength(2);

  stop();
  expect(logs.store.getState().logs).toEqual({});
});

test("watch_aNewFileOfTheSameName_startsAgain", async () => {
  const { logs, more, file } = await following();
  file.text += line(onRun, "Run.Paused") + line(onRun, "Run.Stopped");
  logs.watch("R");
  await vi.advanceTimersByTimeAsync(0);

  file.text = "";
  await more(line(onRun, "Run.Started"));

  expect(logs.store.getState().logs.R.own).toHaveLength(1);
});

const ofA = { run: "R", template: "T", workbook: "W", worksheet: "A" };
const atWork = (row: number, status: string, stage = "None", at = ofA) => ({
  ...at,
  row,
  slide: null,
  status,
  stage,
});

test("live_holdsEveryRowAtWork_untilItIsDone", async () => {
  const { logs, pipe } = await following();
  const tell = (...row: Parameters<typeof atWork>) => pipe.event("run.row.progressed", atWork(...row));
  const other = { ...ofA, template: "U" };
  tell(1, "Processing");
  tell(1, "Done");
  tell(2, "Processing");
  tell(3, "Processing", "Downloading");
  tell(4, "Processing", "Downloading");
  tell(4, "Waiting");
  tell(7, "Processing", "CroppingImage", other);
  await vi.advanceTimersByTimeAsync(100);

  expect(logs.store.getState().live).toEqual({
    [A]: {
      2: { row: 2, status: "Processing", stage: "None" },
      3: { row: 3, status: "Processing", stage: "Downloading" },
      4: { row: 4, status: "Waiting", stage: "None" },
    },
    [keyOf(other)]: { 7: { row: 7, status: "Processing", stage: "CroppingImage" } },
  });
});

test("live_isForgottenWhenTheWorksheetStops", async () => {
  const { logs, pipe } = await following();
  pipe.event("run.row.progressed", atWork(2, "Processing"));
  pipe.event("run.row.progressed", atWork(3, "Waiting"));
  await vi.advanceTimersByTimeAsync(100);

  const { worksheet, ...at } = ofA;
  pipe.event("run.worksheet.changed", { ...at, revision: 1, worksheet: { name: worksheet, status: "Paused" } });
  await vi.advanceTimersByTimeAsync(100);

  expect(logs.store.getState().live).toEqual({});
});

test("live_isForgottenWhenTheWorksheetOrItsRunIsDeleted", async () => {
  const { logs, pipe } = await following();
  const tell = (row: number, run: string, worksheet: string) =>
    pipe.event("run.row.progressed", atWork(row, "Processing", "None", { ...ofA, run, worksheet }));
  tell(1, "R", "A");
  tell(2, "R", "B");
  tell(3, "S", "A");
  tell(4, "R2", "A");
  await vi.advanceTimersByTimeAsync(100);

  pipe.event("run.worksheet.deleted", { ...ofA, revision: 1 });
  pipe.event("run.deleted", { run: "S", revision: 2 });
  await vi.advanceTimersByTimeAsync(100);
  expect(Object.keys(logs.store.getState().live)).toEqual(["R\nT\nW\nB", "R2\nT\nW\nA"]);

  // A row told just before is not brought back by the pause.
  tell(2, "R", "B");
  pipe.event("run.deleted", { run: "R", revision: 3 });
  await vi.advanceTimersByTimeAsync(100);
  expect(Object.keys(logs.store.getState().live)).toEqual(["R2\nT\nW\nA"]);
});

test("live_startsWithTheRowsReadOnConnecting", async () => {
  const pipe = new FakePipe();
  const rows = [atWork(3, "Waiting"), atWork(2, "Processing", "Downloading")];
  pipe.reply = (message) => (message === "run.list" ? { revision: 0, runs: [], rows } : undefined);
  const client = new DaemonClient(pipe);
  const logs = createRunLogs(client, createMirror(client), { readLog: vi.fn() });

  pipe.connect();
  await vi.advanceTimersByTimeAsync(100);

  expect(Object.values(logs.store.getState().live[A])).toEqual([
    { row: 2, status: "Processing", stage: "Downloading" },
    { row: 3, status: "Waiting", stage: "None" },
  ]);
});

test("live_eventsSinceConnecting_winOverRowsReadAfterThem", async () => {
  const pipe = new FakePipe();
  pipe.reply = () => undefined;
  const client = new DaemonClient(pipe);
  const logs = createRunLogs(client, createMirror(client), { readLog: vi.fn() });
  pipe.connect();
  await vi.advanceTimersByTimeAsync(0);

  // The daemon writes events apart from replies, so a later event can arrive before what was read.
  pipe.event("run.row.progressed", atWork(2, "Done"));
  const { worksheet, ...at } = { ...ofA, template: "U" };
  pipe.event("run.worksheet.changed", { ...at, revision: 1, worksheet: { name: worksheet, status: "Paused" } });
  pipe.event("run.worksheet.deleted", { ...ofA, template: "V", revision: 2 });
  pipe.event("run.deleted", { run: "S", revision: 3 });
  const rows = [
    atWork(2, "Processing"),
    atWork(3, "Waiting"),
    atWork(5, "Waiting", "None", { ...ofA, template: "U" }),
    atWork(6, "Waiting", "None", { ...ofA, template: "V" }),
    atWork(7, "Waiting", "None", { ...ofA, run: "S" }),
  ];
  pipe.answer(
    pipe.sent.findIndex((call) => call.params[0] === "run.list"),
    { revision: 0, runs: [], rows },
  );
  await vi.advanceTimersByTimeAsync(100);

  expect(logs.store.getState().live).toEqual({ [A]: { 3: { row: 3, status: "Waiting", stage: "None" } } });
});
