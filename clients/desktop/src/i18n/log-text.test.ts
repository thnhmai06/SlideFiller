/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: log-text.test.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import type { Content, Problem } from "@/daemon/contract";
import { en } from "./en";
import { logText } from "./log-text";
import { vi } from "./vi";

const line = (content: object | null, level = "Information") =>
  ({ level, content: content as Content | Problem | null, message: "raw" }) as const;

const text = { kind: "Text", name: "SĐT" };
const image = { kind: "Image", name: "Ảnh" };

test.each([
  [{ type: "Item.ColumnBlank", item: text, column: "SĐT" }, 'Text "SĐT": cột "SĐT" trống'],
  [{ type: "Item.NextColumn", item: text, column: "Di động" }, 'Text "SĐT": chuyển sang cột "Di động"'],
  [{ type: "Item.Filled", item: text, column: "Di động" }, 'Text "SĐT": lấy từ cột "Di động"'],
  [
    { type: "Item.Missing", item: text, columns: ["SĐT", "Di động"], result: "Empty" },
    'Text "SĐT": để trống (mọi cột đều không có chữ: "SĐT", "Di động")',
  ],
  [{ type: "Item.Retrying", item: image, attempt: 2, of: 5, seconds: 2 }, 'Image "Ảnh": thử lại sau 2 giây (lần 2/5)'],
  [
    { type: "Item.ColumnFailed", item: image, cause: { type: "Picture.LinkUnreachable", column: "Ảnh", status: 404 } },
    'Image "Ảnh": không tải được từ cột "Ảnh" (lỗi 404)',
  ],
  [
    { type: "Item.ColumnFailed", item: image, cause: { type: "Picture.NotAPicture", column: null } },
    'Image "Ảnh": không dùng được ảnh thay thế (không phải là ảnh)',
  ],
  [
    { type: "Item.Downloaded", item: image, bytes: 2516582, seconds: 1.3 },
    'Image "Ảnh": đã tải xong (2.4 MB, 1.3 giây)',
  ],
  [
    { type: "Item.NextCrop", item: image, crop: { type: "Anchor", anchorType: "Image", anchorRatio: { x: 0, y: 0 } } },
    'Image "Ảnh": chuyển sang cắt giữa ảnh',
  ],
  [
    { type: "Item.Missing", item: image, columns: [], result: "TemplatePicture" },
    'Image "Ảnh": giữ ảnh của file mẫu (không có ảnh dùng được)',
  ],
  [
    {
      type: "Row.Done",
      slide: 10,
      texts: { filled: 1, of: 2 },
      images: { filled: 0, of: 0 },
      warnings: 1,
      seconds: 1.8,
    },
    "Đã xong hàng 12 (slide 10, 1/2 text, 1 cảnh báo, 1.8 giây)",
  ],
  [
    { type: "Run.Finished", templates: 2, worksheets: 12500, warnings: 2, failed: 0, seconds: 252.4 },
    "Đã xong lượt chạy (2 slide mẫu, 12500 trang tính, 2 cảnh báo, 4 phút 12 giây)",
  ],
  [
    { type: "Template.Done", template: "GiayKhen", worksheets: 3, warnings: 0, failed: 1 },
    'Đã xong phần ứng với mẫu "GiayKhen" (3 trang tính, 1 lỗi)',
  ],
  [{ type: "Template.Opened", path: "/d/GiayKhen.pptx", slide: 2 }, 'Đã mở "GiayKhen.pptx", dùng slide 2'],
])("logText_oneStep_isOneSentenceWithItsDetails (%#)", (content, expected) => {
  expect(logText(vi, line(content), { row: 12 })).toBe(expected);
});

test("logText_everyExampleOfTheContract_hasWordsInBothLanguages", () => {
  const examples: Record<string, object> = JSON.parse(
    readFileSync("../../daemon/tests/fixtures/protocol/contents.json", "utf8"),
  );
  expect(Object.keys(examples).sort()).toEqual(Object.keys(en.log.lines).sort());
  for (const content of Object.values(examples))
    for (const words of [en, vi]) {
      const said = logText(words, line(content), { workbook: "A.xlsx", row: 12 });
      expect(said).not.toBe("raw");
      expect(said).not.toMatch(/undefined|NaN|[“”✓→⚠✗←]/);
    }
});

test("logText_ofAnOlderVersion_keepsItsSentence", () => {
  expect(logText(en, line({ type: "Row.Done", slide: 4 }))).toBe("raw");
});

test("logText_aProblem_isAnError_unlessItIsAWarning", () => {
  const locked = { type: "Workbook.Locked", message: "m", path: "/d/A.xlsx" };
  expect(logText(en, line(locked, "Error"))).toBe('Error: "A.xlsx" is open in another program');
  const column = { type: "Worksheet.ColumnNotFound", message: "m", path: "/d", worksheet: "A", column: "Photo" };
  expect(logText(en, line(column, "Warning"))).toBe('The worksheet has no column "Photo"');
});

test("logText_whatThisVersionDoesNotKnow_keepsItsSentence", () => {
  expect(logText(en, line(null))).toBe("raw");
  expect(logText(en, line({ type: "Picture.New", message: "said by a newer one" }, "Warning"))).toBe(
    "said by a newer one",
  );
  expect(logText(en, line({ type: "Row.New" }))).toBe("raw");
});
