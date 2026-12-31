/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: runs.test.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { describe, expect, test } from "vitest";
import type { Run, Status, Template, Worksheet } from "@/daemon/contract";
import {
  ageOf,
  bookMove,
  findRuns,
  NO_FIND,
  runsOf,
  sharedError,
  sheetMove,
  sheetsOf,
  stateOf,
  templateMove,
  templatesOf,
} from "./runs";

const T = "2026-12-24T09:15:00Z";
type Of = Partial<Worksheet> & { name: string };
const sheet = (of: Of): Worksheet => ({
  source: of.name,
  presentation: `/out/${of.name}.pptx`,
  status: "Pending",
  order: null,
  current: 0,
  total: 32,
  warnings: 0,
  finished: null,
  error: null,
  ...of,
});
const run = (name: string, workbooks: Record<string, Of[]>, more: Partial<Run> = {}): Run => ({
  name,
  status: "Pending",
  order: null,
  created: T,
  finished: null,
  saveFolder: "/out",
  logPath: "/log",
  warnings: 0,
  ...more,
  templates: [template("T", workbooks)],
});
const template = (name: string, workbooks: Record<string, Of[]>): Template => ({
  name,
  path: `/in/${name}.pptx`,
  slide: 1,
  status: "Pending",
  warnings: 0,
  workbooks: Object.entries(workbooks).map(([book, sheets]) => ({
    name: book,
    path: `/in/${book}`,
    status: "Pending",
    warnings: 0,
    worksheets: sheets.map(sheet),
  })),
});
const none = { whole: new Set<string>(), held: new Set<string>(), byMatch: true };

test("stateOf_failsOnlyOnceNothingCanGoOn", () => {
  const state = (...all: Status[]) => stateOf(all.map((status) => ({ status })));
  expect(state("Failed", "Paused")).toBe("Paused");
  expect(state("Complete", "Failed")).toBe("Failed");
  expect(state("Complete", "Cancelled")).toBe("Cancelled");
  expect(state("Complete")).toBe("Complete");
});

const at = (workbook: string, worksheet: string, template = "T") => ({ template, workbook, worksheet });

describe("order", () => {
  test("templatesOf_whatHasEnded_goesLast_theMostRecentFirst", () => {
    const [{ books }] = templatesOf(
      run("R", {
        "A.xlsx": [{ name: "old", status: "Complete", finished: T }],
        "B.xlsx": [
          { name: "older", status: "Complete", finished: "2026-12-20T00:00:00Z" },
          { name: "newer", status: "Failed", finished: "2026-12-21T00:00:00Z" },
          { name: "waits", order: 2 },
        ],
        "C.xlsx": [{ name: "runs", order: 1 }],
      }),
    );
    expect(books.map((book) => [book.name, book.sheets.map((s) => s.name)])).toEqual([
      ["C.xlsx", ["runs"]],
      ["B.xlsx", ["waits", "newer", "older"]],
      ["A.xlsx", ["old"]],
    ]);
  });

  test("runsOf_aFailedRunIsAResult_unlessItIsHeld", () => {
    const all = [
      run("second", {}, { order: 2 }),
      run("failed", {}, { status: "Failed", finished: T }),
      run("first", {}, { order: 1 }),
    ];
    const names = (held: string[]) => {
      const { progress, results } = runsOf(all, new Set(held));
      return [progress, results].map((some) => some.map((r) => r.name));
    };
    expect(names([])).toEqual([["first", "second"], ["failed"]]);
    expect(names(["failed"])).toEqual([["first", "second", "failed"], []]);
  });

  const mixed = run("R", {
    A: [
      { name: "a1", order: 1 },
      { name: "a2", order: 3 },
      { name: "done", status: "Complete" },
    ],
    B: [{ name: "b1", order: 2 }],
    C: [{ name: "c1", order: 4 }],
  });

  test("bookMove_takesAllThatWait_andNothingThatEnded", () => {
    expect(bookMove(mixed, "T", "A", "C")).toEqual({
      worksheets: [at("A", "a1"), at("A", "a2")],
      before: at("C", "c1"),
    });
    expect(bookMove(mixed, "T", "B", null).before).toBeNull();
  });

  test("sheetMove_lastInItsWorkbook_staysBeforeTheOthers", () => {
    const a1 = at("A", "a1");
    expect(sheetMove(mixed, a1, null)).toEqual({ worksheets: [a1], before: at("C", "c1") });
    expect(sheetMove(mixed, at("A", "a2"), "a1").before).toEqual(a1);
    expect(sheetMove(mixed, at("C", "c1"), null).before).toBeNull();
  });

  // The same workbook and worksheet under two templates, their turns interleaved.
  const twice: Run = {
    ...mixed,
    templates: [
      template("T", {
        A: [
          { name: "a1", order: 1 },
          { name: "a2", order: 4 },
        ],
        B: [{ name: "b1", order: 3 }],
      }),
      template("U", { A: [{ name: "a1", order: 2 }] }),
    ],
  };

  test("moves_underOneTemplate_takeNothingOfAnother", () => {
    expect(templateMove(twice, "U", "T")).toEqual({
      worksheets: [at("A", "a1", "U")],
      before: at("A", "a1"),
    });
    expect(templateMove(twice, "T", null)).toEqual({
      worksheets: [at("A", "a1"), at("B", "b1"), at("A", "a2")],
      before: null,
    });
    // Last among those of its template, ahead of what another one has waiting in between.
    expect(bookMove(twice, "T", "A", null)).toEqual({ worksheets: [at("A", "a1"), at("A", "a2")], before: null });
    expect(bookMove(twice, "T", "B", "A")).toEqual({ worksheets: [at("B", "b1")], before: at("A", "a1") });
    expect(sheetMove(twice, at("A", "a2"), null).before).toEqual(at("A", "a1", "U"));
  });
});

describe("finding", () => {
  const runs = [
    run("Bảng điểm", { "DiemHK2.xlsx": [{ name: "Lop10A", status: "Running" }, { name: "Lop10B" }] }),
    run("Thẻ học sinh", { "The.xlsx": [{ name: "Lop10A" }] }),
  ];
  const found = (typed: string, states: Status[] = [], more: Partial<typeof none> = {}) => {
    const { matching, sheets, partly, runs: listed } = findRuns(runs, { typed, states }, { ...none, ...more });
    return { matching: [...matching], sheets: sheets.size, partly: [...partly], first: listed[0].name };
  };

  test("findRuns_nothingAsked_showsAll", () => {
    expect(findRuns(runs, NO_FIND, none).sheets.size).toBe(3);
  });

  test("findRuns_aNameThatMatches_showsTheWholeRunFirst", () => {
    expect(found("the hoc")).toMatchObject({
      matching: ["Thẻ học sinh"],
      sheets: 1,
      partly: [],
      first: "Thẻ học sinh",
    });
  });

  test("findRuns_aWorksheetThatMatches_showsOnlyThat_unlessTheRunIsWanted", () => {
    expect(found("lop10b")).toMatchObject({ matching: ["Bảng điểm"], sheets: 1, partly: ["Bảng điểm"] });
    expect(found("lop10b", [], { whole: new Set(["Bảng điểm"]) })).toMatchObject({ sheets: 2, partly: [] });
  });

  test("findRuns_underTwoTemplates_keepsTheParentsOfAMatchOnly", () => {
    const two = run("R", {});
    two.templates = [
      template("Phiếu điểm", { DiemHK2: [{ name: "Lop10A", status: "Complete" }] }),
      template("Giấy khen", { DiemHK2: [{ name: "Lop10A", status: "Failed" }] }),
    ];
    const seen = (typed: string, states: Status[] = []) => {
      const { sheets } = findRuns([two], { typed, states }, none);
      return sheetsOf(two)
        .filter((item) => sheets.has(item.key))
        .map((item) => item.template);
    };
    expect(seen("giay khen")).toEqual(["Giấy khen"]);
    expect(seen("", ["Complete"])).toEqual(["Phiếu điểm"]);
    expect(seen("lop10a", ["Failed"])).toEqual(["Giấy khen"]);
  });

  test("findRuns_aState_countsTheWorksheetsInIt", () => {
    expect(found("", ["Running"])).toMatchObject({ matching: ["Bảng điểm"], sheets: 1 });
    expect(found("", ["Running"], { held: new Set(["Thẻ học sinh"]) }).matching).toHaveLength(2);
  });
});

test("sharedError_onlyWhenAllFailedForTheSameReason", () => {
  const locked = { type: "Workbook.Locked", message: "m", path: "/a" } as const;
  const failed = (path: string) => sheet({ name: path, status: "Failed", error: { ...locked, path } });
  expect(sharedError([failed("/a"), failed("/a"), sheet({ name: "x" })])).toEqual(locked);
  expect(sharedError([failed("/a"), failed("/b")])).toBeNull();
});

test("ageOf_theNearerTheFiner", () => {
  const now = new Date(2026, 11, 24, 0, 30); // a Thursday
  const age = (month: number, day: number, year = 2026) => ageOf(new Date(year, month - 1, day, 23).toISOString(), now);
  expect([age(12, 24), age(12, 23), age(12, 21), age(12, 20), age(12, 13), age(11, 30)]).toEqual([
    "today",
    "yesterday",
    "thisWeek",
    "lastWeek",
    "thisMonth",
    "lastMonth",
  ]);
  expect([age(3, 1), age(12, 31, 2025), age(1, 1, 2024)]).toEqual(["thisYear", "lastYear", "older"]);
});
