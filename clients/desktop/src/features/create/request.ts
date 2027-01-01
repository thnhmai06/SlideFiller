/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: request.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { GenerationRequest, Mapping, RowFilter, WorkbookFile } from "@/daemon/contract";
import {
  type Book,
  countRows,
  type Draft,
  type Filter,
  isOpen,
  isSet,
  isValid,
  type Numbers,
  slideOf,
  textsOf,
  usable,
} from "./draft";

/** Which worksheet of the draft an item of the answer is about: the daemon answers in the order of the request. */
export type Place = { box: string; book: string; sheet: string };

/** The request for the parts of the draft that can be asked about. The others have a problem the app knows itself. */
export function toRequest(draft: Draft, name: string): { request: GenerationRequest; places: Place[] } {
  const places: Place[] = [];
  const mappings: Mapping[] = [];
  for (const box of draft.boxes) {
    if (!usable(box) || !slideOf(box)) continue;
    // One that gives no row makes no file.
    const sources = box.books
      .filter(isOpen)
      .flatMap((book) =>
        book.sheets
          .filter((sheet) => sheet.included && isValid(sheet.filter) && countRows(sheet))
          .map((sheet) => ({ book, sheet })),
      );
    if (!sources.length) continue;
    mappings.push({
      sources: sources.map(({ book, sheet }) => ({
        workbook: toFile(book),
        worksheet: sheet.name,
        rowFilter: toFilter(sheet.filter),
      })),
      template: { path: box.template.path, slide: box.template.slide },
      texts: textsOf(box)
        .filter((rule) => !rule.gone && isSet(rule))
        .map((rule) => ({ placeholders: [rule.placeholder], columns: rule.columns })),
      images: box.images
        .filter((rule) => !rule.gone && isSet(rule))
        .map(({ shape, columns, crops, fallback }) => ({
          shapes: [shape],
          columns,
          crops,
          ...(fallback ? { fallbackImagePath: fallback } : {}),
        })),
      fillNotes: box.fillNotes,
    });
    for (const { book, sheet } of sources) places.push({ box: box.id, book: book.path, sheet: sheet.name });
  }
  const { saveFolder, presentationType, allowLocalPaths } = draft;
  return { request: { name, saveFolder, presentationType, allowLocalPaths, recipe: { mappings } }, places };
}

export const toFile = ({ path, password, separator }: Book): WorkbookFile => ({
  path,
  ...(password ? { password } : {}),
  ...(separator ? { separator } : {}),
});

export function toFilter(filter: Filter): RowFilter {
  const { kind } = filter;
  const { from, to, part, parts } = filter as Numbers;
  if (kind === "range") return { mode: "IndexRange", start: from, end: to };
  if (kind === "part") return { mode: "PartitionBlock", partitionIndex: part - 1, partitionCount: parts };
  return { mode: "All" };
}
