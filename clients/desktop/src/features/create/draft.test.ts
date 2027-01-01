/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: draft.test.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { describe, expect, test } from "vitest";
import type { SlideSummary } from "@/daemon/contract";
import {
  type Book,
  type Box,
  columnsOf,
  copyBox,
  countRows,
  DEFAULT_CROPS,
  emptyDraft,
  type Filter,
  fitRules,
  freeSlide,
  headerIssues,
  isPictureColumn,
  isValid,
  joined,
  lacksAll,
  lacksSome,
  newBook,
  newBox,
  rowRange,
  runName,
  type Sheet,
  type TemplateFile,
  withChoices,
  withTemplate,
} from "./draft";

const sheet = (name: string, headers: string[], more: Partial<Sheet> = {}): Sheet => ({
  name,
  rows: 32,
  headers,
  included: true,
  filter: { kind: "all" },
  ...more,
});
const slide = (placeholders: string[], shapes: string[] = [], notePlaceholders: string[] = []): SlideSummary => ({
  slide: 1,
  width: 1280,
  height: 720,
  placeholders,
  notePlaceholders,
  shapes: shapes.map((name) => ({ name, x: 0, y: 0, width: 10, height: 10 })),
});
const file = (...slides: SlideSummary[]): TemplateFile => ({ slides, problem: null, modified: 1 });
const book = (sheets: Sheet[], path = "/d/DiemHK2.xlsx"): Book => ({ ...newBook(path), reading: false, sheets });
/** A box with one workbook of those worksheets. */
const box = ({ sheets = [], ...more }: Partial<Box> & { sheets?: Sheet[] } = {}): Box => ({
  ...newBox("a", "/t.pptx", 1),
  books: [book(sheets)],
  ...more,
});
const picture = (shape: string, columns: string[] = ["Ảnh"]) => ({
  shape,
  columns,
  crops: DEFAULT_CROPS,
  fallback: "",
});

describe("rows", () => {
  const range = (filter: Filter, rows = 32) => rowRange(sheet("A", [], { rows, filter }));

  test("range_isCutAtTheLastRow", () => {
    expect(range({ kind: "range", from: 30, to: 99 })).toEqual([30, 32]);
    expect(countRows(sheet("A", [], { filter: { kind: "range", from: 40, to: 50 } }))).toBe(0);
  });

  test("part_dividesAsTheDaemonDoes", () => {
    const parts = [1, 2, 3].map((part) => range({ kind: "part", part, parts: 3 }));
    expect(parts).toEqual([
      [1, 10],
      [11, 21],
      [22, 32],
    ]);
  });

  test("isValid_refusesWhatTheDaemonWould", () => {
    const bad: Filter[] = [
      { kind: "range", from: 5, to: 4 },
      { kind: "range", from: 0, to: 4 },
      { kind: "range", from: null, to: 4 },
      { kind: "range", from: 1, to: 2 ** 31 },
      { kind: "part", part: 3, parts: 2 },
      { kind: "part", part: 1.5, parts: 2 },
    ];
    expect(bad.filter(isValid)).toEqual([]);
  });

  test("withChoices_keepsWhatWasChosen_andTakesNewOnesOnlyWhenAllWereIn", () => {
    const before = [sheet("A", ["x"], { filter: { kind: "part", part: 1, parts: 2 } }), sheet("B", ["x"])];
    const read = ["A", "B", "C"].map((name) => ({ name, rows: 5, headers: ["y"] }));

    expect(withChoices(before, read).map((s) => [s.filter.kind, s.included, s.rows])).toEqual([
      ["part", true, 5],
      ["all", true, 5],
      ["all", true, 5],
    ]);
    const without = [before[0], { ...before[1], included: false }];
    expect(withChoices(without, read).map((s) => s.included)).toEqual([true, false, false]);
  });
});

describe("columns", () => {
  test("columnsOf_theWorksheetsInUse_namesEachOnceWithoutCase", () => {
    const sheets = [
      sheet("A", [" Họ tên ", "", "Ảnh"]),
      sheet("B", ["HỌ TÊN", "Lớp"]),
      sheet("C", ["X"], { included: false }),
    ];
    expect(columnsOf(box({ sheets }))).toEqual(["Họ tên", "Ảnh", "Lớp"]);
    const two = box({ books: [book([sheets[0]]), book([sheets[1], sheets[2]], "/d/B.xlsx")] });
    expect(columnsOf(two), "of all workbooks").toEqual(["Họ tên", "Ảnh", "Lớp"]);
  });

  test("isPictureColumn_aWholeWordForAPicture_inBothLanguages", () => {
    const yes = [
      "Ảnh",
      "ẢNH THẺ",
      "Link hình",
      "Chữ ký",
      "Chân dung",
      "Biểu tượng",
      "Photo",
      "photo_2",
      "Logo (PNG)",
      "URL",
      "Link",
      "Liên kết",
      "Đường dẫn",
    ];
    const no = ["Thành phố", "Anh", "Tên", "Photographer", "Picnic", "Linked", "Liên hệ", "Chữ", ""];
    expect([...yes, "A\u0309nh"].filter((name) => !isPictureColumn(name))).toEqual([]);
    expect(no.filter(isPictureColumn)).toEqual([]);
  });

  test("lacksSome_aRuleFedByAnotherWorksheet_isToldAtTheWorksheetOnly", () => {
    const rule = { placeholder: "v", columns: ["Lớp"] };
    const with2 = box({ sheets: [sheet("A", ["Họ tên"]), sheet("B", ["lớp"])], texts: [rule] });
    expect(with2.books[0].sheets.map((s) => lacksSome(with2, s))).toEqual([true, false]);
    expect(lacksAll(with2, rule)).toBe(false);

    const with1 = box({ sheets: [sheet("A", ["Họ tên"])], texts: [rule] });
    expect(lacksSome(with1, with1.books[0].sheets[0])).toBe(false);
    expect(lacksAll(with1, rule)).toBe(true);
  });

  test("headerIssues_onlyWhatMattersToTheRun", () => {
    const issues = (headers: string[], path?: string) => {
      const [only] = [book([sheet("A", headers)], path)];
      const texts = [{ placeholder: "v", columns: ["Tên"] }];
      return headerIssues(box({ books: [only], texts }), only, only.sheets[0]).map((issue) => issue.type);
    };
    expect(issues(["Tên", "Lớp", "Lớp"])).toEqual([]);
    expect(issues(["Tên", "tên "])).toEqual(["twice"]);
    expect(issues(["Tên", "", ""])).toEqual(["nameless"]);
    expect(issues(["Tên;Lớp"], "/d/a.csv")).toEqual(["oneColumn"]);
  });
});

describe("rules", () => {
  const start = box({
    sheets: [sheet("A", ["Tên", "Ảnh"])],
    template: {
      path: "/t.pptx",
      slide: 1,
      file: file(slide(["HoTen"], ["Chân dung"], ["GhiChu"]), slide(["Lop"], ["Logo"])),
    },
  });
  const onSlide = (from: Box, number: number) =>
    fitRules({ ...from, template: { ...from.template, slide: number } }, "pick");

  test("fitRules_anotherSlideAndBack_bringsTheRulesBack", () => {
    const set = {
      ...fitRules(start, "pick"),
      texts: [{ placeholder: "HoTen", columns: ["Tên"] }],
      images: [picture("Chân dung")],
    };

    const away = onSlide(set, 2);
    expect(away.texts).toEqual([{ placeholder: "Lop", columns: [] }]);
    expect(away.images).toEqual([]);

    const back = onSlide(away, 1);
    expect(back.texts).toEqual([
      { placeholder: "HoTen", columns: ["Tên"] },
      { placeholder: "GhiChu", columns: [], note: true },
    ]);
    expect(back.images).toEqual([picture("Chân dung")]);
  });

  test("fitRules_theTemplateLostAPlace_keepsTheRuleInUseInSight", () => {
    const set = {
      ...start,
      texts: [
        { placeholder: "HoTen", columns: ["Tên"] },
        { placeholder: "Cu", columns: [] },
      ],
      images: [picture("Chân dung")],
      template: { path: "/t.pptx", slide: 1, file: file(slide(["Ten"], ["Ảnh thẻ"])) },
    };

    const next = fitRules(set, "file");

    expect(next.texts).toEqual([
      { placeholder: "Ten", columns: [] },
      { placeholder: "HoTen", columns: ["Tên"], gone: true },
    ]);
    expect(next.images).toEqual([{ ...picture("Chân dung"), gone: true }]);
    expect(fitRules(next, "file").images, "read once more").toHaveLength(1);
    expect(fitRules(next, "pick").images, "until another slide is chosen").toEqual([]);
  });

  test("withTemplate_another_dropsPictureRules_butNotAfterATypo", () => {
    const set = { ...start, images: [picture("Chân dung")] };
    const other = file(slide(["HoTen"], ["Chân dung"]));

    expect(withTemplate(set, "/other.pptx", other).images).toEqual([]);
    const typo = withTemplate({ ...set, template: { path: "/x.pptx", slide: 1, file: null } }, "/other.pptx", other);
    expect(typo.images).toEqual([picture("Chân dung")]);
  });

  test("copyBox_keepsTheSlide_takesTheData_andTheRulesOfTheSameName", () => {
    const from = {
      ...start,
      fillNotes: true,
      texts: [
        { placeholder: "HoTen", columns: ["Tên"] },
        { placeholder: "Lop", columns: ["Tên"] },
      ],
      images: [picture("Chân dung", ["Ảnh"])],
    };
    const to = box({
      sheets: [sheet("Z", ["X"])],
      template: { ...start.template, slide: 2 },
      images: [picture("Logo", ["X"])],
    });

    const copied = copyBox(from, to);

    expect([copied.id, copied.template.slide, copied.books, copied.fillNotes]).toEqual(["a", 2, from.books, true]);
    expect(copied.texts).toEqual([{ placeholder: "Lop", columns: ["Tên"] }]);
    expect(copied.images, "its own rules are replaced").toEqual([]);
    expect(copied.spare.images, "no place on that slide").toEqual([picture("Chân dung", ["Ảnh"])]);
  });
});

describe("boxes", () => {
  const two = file(slide(["A"]), slide(["B"]));

  test("freeSlide_theFirstNoOtherBoxHas_or0", () => {
    expect(freeSlide(two, new Set())).toBe(1);
    expect(freeSlide(two, new Set([1]))).toBe(2);
    expect(freeSlide(two, new Set([1, 2]))).toBe(0);
  });

  test("newBox_startsEmpty", () => {
    expect(newBox("b", "/t.pptx", 2, two)).toMatchObject({ books: [], images: [], texts: [{ placeholder: "B" }] });
  });

  test("joined_copiesWhatWasRead_withEveryWorksheetAndNoFilter", () => {
    const chosen = book([sheet("A", ["x"], { included: false, filter: { kind: "range", from: 1, to: 2 } })]);
    expect(joined(chosen).sheets).toEqual([sheet("A", ["x"])]);
  });

  test("runName_isThatOfTheFirstTemplate_madeFree", () => {
    const draft = { ...emptyDraft(), boxes: [newBox("a", "/m/GiayKhen.pptx"), newBox("b", "/m/TheTen.pptx")] };
    expect(runName(draft, new Set())).toBe("GiayKhen");
    expect(runName(draft, new Set(["giaykhen"]))).toBe("GiayKhen (2)");
  });
});
