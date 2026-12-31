/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: checks.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { CheckedWorksheet, Problem } from "@/daemon/contract";
import {
  type Book,
  type Box,
  countRows,
  headerIssues,
  isOpen,
  isReading,
  isSet,
  isValid,
  lacksAll,
  lacksSome,
  sheetsOf,
  slideOf,
  textsOf,
  usable,
} from "./draft";

/** What is in the way of the run (`block`) or may surprise the user (`warn`). Counts add up: steps, box, whole draft. */
export type Level = "block" | "warn";
export type Step = 1 | 2 | 3 | 4 | 5;
export const STEPS: Step[] = [1, 2, 3, 4, 5];

/** What the daemon would do with one worksheet, from the last answer of `generation.check`. */
export type Entry = { book: string; sheet: string; result: CheckedWorksheet };
export const NO_ENTRIES: Entry[] = [];

/** Told where the user can put it right, so step 5 does not repeat it. */
const TOLD_ELSEWHERE = new Set<Problem["type"]>([
  "Presentation.FolderNotWritable",
  "Workbook.NoRows",
  "Worksheet.NoRows",
  "Worksheet.InvalidRowFilter",
  "Worksheet.ColumnNotFound",
  "Worksheet.DuplicateColumn",
  "Template.InvalidSlide",
  "Template.NothingToReplace",
  "Template.ShapeNotFound",
  "Template.PlaceholderNotFound",
  "Picture.FallbackNotFound",
]);
/** Windows programs, Office among them, cannot open a longer path. The daemon can write one. */
const LONGEST_PATH = 259;
export const isTooLong = (path: string) => /^([A-Za-z]:|\\\\)/.test(path) && path.length > LONGEST_PATH;

/** What step 5 says about a presentation. */
export function entryIssue({ result }: Entry): { level: Level; problem: Problem | "tooLong" } | null {
  const own = (problem: Problem) => !TOLD_ELSEWHERE.has(problem.type);
  const block = result.problems.find(own);
  if (block) return { level: "block", problem: block };
  const warning = result.warnings.find(own);
  if (warning) return { level: "warn", problem: warning };
  return isTooLong(result.presentation) ? { level: "warn", problem: "tooLong" } : null;
}
const countEntries = (entries: Entry[], level: Level) =>
  entries.filter((entry) => entryIssue(entry)?.level === level).length;

/**
 * No workbook, no worksheet chosen, or the chosen ones give no row. A filter that is not valid is told on its own row,
 * and a workbook that is not read on its own card.
 */
export const hasNoData = (box: Box) =>
  box.books.every(isOpen) &&
  sheetsOf(box)
    .filter((sheet) => sheet.included)
    .every((sheet) => isValid(sheet.filter) && !countRows(sheet));

/** Nothing would be replaced, so every slide would be a copy of the template. */
export const hasNoRule = (box: Box) =>
  usable(box) &&
  !!slideOf(box) &&
  !textsOf(box).some((rule) => !rule.gone && isSet(rule)) &&
  !box.images.some((rule) => !rule.gone && isSet(rule));

/** The picture rules whose alternative picture is not on the disk. */
export function lostFallbacks(box: Box, entries: Entry[]) {
  const lost = new Set(
    entries.flatMap(({ result }) =>
      result.warnings.flatMap((warning) => (warning.type === "Picture.FallbackNotFound" ? [warning.path] : [])),
    ),
  );
  return lost.size ? box.images.filter((rule) => !rule.gone && lost.has(rule.fallback)) : [];
}

/** What is wrong with one workbook of a box and its worksheets. */
export function countBook(box: Box, book: Book, level: Level): number {
  if (level === "warn")
    return book.sheets.reduce((sum, s) => sum + (lacksSome(box, s) ? 1 : 0) + headerIssues(box, book, s).length, 0);
  const unread = !book.reading && book.problem ? 1 : 0;
  return unread + book.sheets.filter((s) => s.included && !isValid(s.filter)).length;
}

export function countStep(box: Box, entries: Entry[], step: Step, level: Level): number {
  if (level === "block") {
    if (step === 1) return !box.template.file || (usable(box) && slideOf(box)) ? 0 : 1;
    if (step === 2) return hasNoData(box) ? 1 : box.books.reduce((sum, book) => sum + countBook(box, book, level), 0);
    if (step === 5) return countEntries(entries, "block") + (hasNoRule(box) ? 1 : 0);
    return 0;
  }
  if (step === 2) return box.books.reduce((sum, book) => sum + countBook(box, book, level), 0);
  if (step === 5) return countEntries(entries, "warn");
  if (step === 1 || !usable(box)) return 0;
  if (step === 3) return textsOf(box).filter((rule) => rule.gone || !isSet(rule) || lacksAll(box, rule)).length;
  return lostFallbacks(box, entries).length + box.images.filter((rule) => rule.gone || lacksAll(box, rule)).length;
}

/** Kept per box and answer, since neither changes: the totals ask for every box after each edit. */
const counted = new WeakMap<Box, WeakMap<Entry[], Partial<Record<Level, number>>>>();

export function countBox(box: Box, entries: Entry[], level: Level): number {
  const byEntries = counted.get(box) ?? new WeakMap<Entry[], Partial<Record<Level, number>>>();
  counted.set(box, byEntries);
  const counts = byEntries.get(entries) ?? {};
  byEntries.set(entries, counts);
  const count =
    counts[level] ?? (isReading(box) ? 0 : STEPS.reduce((sum, step) => sum + countStep(box, entries, step, level), 0));
  counts[level] = count;
  return count;
}
