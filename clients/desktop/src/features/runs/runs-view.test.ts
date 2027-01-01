/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: runs-view.test.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Run, Status, Template } from "@/daemon/contract";
import { fakePlatform } from "@/platform/fake-platform";
import { createServices, type Services } from "@/services/services";
import { groupOf, NO_FIND, sheetsOf } from "./runs";
import { createRunsView, openKey, type RunsStore, underWay } from "./runs-view";

let pipe: ReturnType<typeof fakePlatform>["pipe"];
let services: Services;
let view: RunsStore;
let revision = 0;

const run = (name: string, ...statuses: Status[]): Run => ({
  name,
  status: statuses[0],
  order: 1,
  created: "2026-12-24T09:15:00Z",
  finished: null,
  saveFolder: "/s",
  logPath: "/l",
  warnings: 0,
  templates: [template(...statuses)],
});
const template = (...statuses: Status[]): Template => ({
  name: "T",
  path: "/T.pptx",
  slide: 1,
  status: statuses[0],
  warnings: 0,
  workbooks: [
    {
      name: "W",
      path: "/W.xlsx",
      status: statuses[0],
      warnings: 0,
      worksheets: statuses.map((status, i) => ({
        name: `S${i + 1}`,
        source: "S",
        presentation: "/s/S.pptx",
        status,
        order: i + 1,
        current: 1,
        total: 2,
        warnings: 0,
        finished: null,
        error: null,
      })),
    },
  ],
});

beforeEach(async () => {
  vi.useFakeTimers();
  const platform = fakePlatform();
  pipe = platform.pipe;
  pipe.reply = (message) =>
    message === "run.list" ? { revision: 0, runs: [run("A", "Running", "Failed"), run("B", "Paused")] } : undefined;
  services = await createServices(platform);
  view = createRunsView(services);
  pipe.connect();
  await settle();
  services.navigation.setState({ tab: "progress" });
});
afterEach(() => {
  vi.useRealTimers();
});

const settle = () => vi.advanceTimersByTimeAsync(100);
const now = () => view.store.getState();
const sheets = (name: string) => sheetsOf(services.mirror.getState().runs?.find((r) => r.name === name) as Run);
const sent = (message: string) => pipe.sent.findIndex((call) => call.params[0] === message);
/** The daemon says that the run is now like this. */
async function becomes(next: Run) {
  const { templates, ...head } = next;
  pipe.event("run.changed", { revision: ++revision, run: head });
  for (const worksheet of templates[0].workbooks[0].worksheets) {
    pipe.event("run.worksheet.changed", {
      revision: ++revision,
      run: next.name,
      template: "T",
      workbook: "W",
      worksheet,
    });
  }
  await settle();
}

test("pause_isUnderWay_untilTheWorksheetMovesOn", async () => {
  void view.pause(sheets("A"));
  expect(pipe.sent[sent("run.worksheet.pause")].params[1]).toEqual({
    worksheets: [{ run: "A", template: "T", workbook: "W", worksheet: "S1" }],
  });
  expect(underWay(now().sent, sheets("A"))).toBe("pause");

  await becomes(run("A", "Paused", "Failed"));
  expect(now().sent).toEqual({});
});

test("command_onATemplate_addressesItsWorksheetsOnly", async () => {
  const two = run("C", "Running", "Running");
  two.templates.push({ ...template("Running"), name: "U" });
  pipe.event("run.added", { revision: ++revision, run: two });
  await settle();
  const [, other] = services.mirror.getState().runs?.find((r) => r.name === "C")?.templates ?? [];

  void view.pause(groupOf("C", other).sheets);

  expect(pipe.sent[sent("run.worksheet.pause")].params[1]).toEqual({
    worksheets: [{ run: "C", template: "U", workbook: "W", worksheet: "S1" }],
  });
  expect(
    underWay(
      now().sent,
      sheets("C").filter((sheet) => sheet.template === "T"),
    ),
  ).toBeNull();
  expect(underWay(now().sent, groupOf("C", other).sheets)).toBe("pause");
});

test("command_refusedOrCutOff_isAvailableAgain", async () => {
  void view.stop(sheets("B"));
  pipe.answer(sent("run.worksheet.stop"), [
    { run: "B", template: "T", workbook: "W", worksheet: "S1", outcome: "NotAllowed" },
  ]);
  await settle();
  expect(now().sent).toEqual({});

  void view.pause(sheets("A"));
  pipe.disconnect();
  await settle();
  expect(now().sent).toEqual({});
});

test("remove_allOfARun_deletesTheRun", async () => {
  const runs = services.mirror.getState().runs as Run[];
  void view.remove(runs, [...sheets("B"), sheets("A")[1]]);
  expect(pipe.sent[sent("run.delete")].params[1]).toEqual({ runs: ["B"] });
  expect(pipe.sent[sent("run.worksheet.delete")].params[1]).toEqual({
    worksheets: [{ run: "A", template: "T", workbook: "W", worksheet: "S2" }],
  });
  expect(underWay(now().sent, sheets("B"))).toBe("delete");
});

test("aRunThatEnds_whileItIsOpen_staysUntilItIsClosed", async () => {
  view.toggleRun("progress", "A");
  await becomes(run("A", "Failed", "Failed"));
  expect([...now().held]).toEqual(["A"]);

  view.toggleRun("progress", "A");
  expect(now().held.size).toBe(0);
  expect([...now().fresh], "it is news in Results").toEqual(["A"]);
});

test("aRunThatEnds_unwatched_isNotHeld", async () => {
  await becomes(run("A", "Complete", "Complete"));
  expect([now().held.size, now().fresh.size]).toEqual([0, 1]);
});

test("target_waitsForTheRun_thenOpensWhatHoldsTheWorksheet", async () => {
  view.find("progress", { typed: "zzz" });
  services.navigation.setState({ target: { run: "C", template: "T", workbook: "W", worksheet: "S1" } });
  expect(now().highlight).toBeNull();

  pipe.event("run.added", { revision: ++revision, run: run("C", "Pending") });
  await settle();

  expect(services.navigation.getState()).toMatchObject({ tab: "progress", target: null });
  expect(now().find.progress).toEqual(NO_FIND);
  expect(now().open).toMatchObject({
    progress: "C",
    [openKey.template("C")]: "T",
    [openKey.workbook("C", "T")]: "W",
    [openKey.worksheet("C", "T", "W")]: "S1",
  });
  await vi.advanceTimersByTimeAsync(5000);
  expect(now().highlight).toBeNull();
});

test("retry_ofARunThatFailed_goesToProgress_beforeTheDaemonAnswers", async () => {
  await becomes(run("B", "Failed"));
  services.navigation.setState({ tab: "results" });
  view.retry(sheets("B"));
  expect(services.navigation.getState()).toMatchObject({ tab: "progress", target: null });
  expect(now().highlight).toBe("B");
});
