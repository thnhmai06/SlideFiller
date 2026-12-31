/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: runs.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { fuzzySearch } from "@/components/ui/fuzzy-search";
import type { Name, Run, Status, Template, Worksheet, WorksheetName, WorksheetRef } from "@/daemon/contract";
import { fileName } from "@/lib/paths";

/** A worksheet with its place: what the commands and most rows work on. */
export type Sheet = Worksheet & { run: Name; template: Name; workbook: Name; path: string; key: string };

/** Names can hold any sign a file name can, so what joins them is one that cannot. */
export const keyOf = ({ run, template, workbook, worksheet }: WorksheetRef) =>
  `${run}\n${template}\n${workbook}\n${worksheet}`;
export const refOf = ({ run, template, workbook, name }: Sheet): WorksheetRef => ({
  run,
  template,
  workbook,
  worksheet: name,
});

export function sheetAt(run: Name, template: Name, workbook: Name, path: string, sheet: Worksheet): Sheet {
  const key = keyOf({ run, template, workbook, worksheet: sheet.name });
  return { ...sheet, run, template, workbook, path, key };
}

const sheets = new WeakMap<Run, Sheet[]>();
/** The worksheets of a run in the order of its templates and workbooks. The answer is the same array for the same run. */
export function sheetsOf(run: Run): Sheet[] {
  let all = sheets.get(run);
  if (!all) {
    all = run.templates.flatMap(({ name: template, workbooks }) =>
      workbooks.flatMap(({ name: workbook, path, worksheets }) =>
        worksheets.map((sheet) => sheetAt(run.name, template, workbook, path, sheet)),
      ),
    );
    sheets.set(run, all);
  }
  return all;
}

// #region States

type Has = { status: Status };
export const canPause = ({ status }: Has) => status === "Running" || status === "Pending";
export const canResume = ({ status }: Has) => status === "Paused" || status === "Failed";
/** Over for good: nothing makes it go on. */
export const isOver = ({ status }: Has) => status === "Complete" || status === "Cancelled";
export const canStop = (item: Has) => !isOver(item);
/** Not at work and waiting for nothing. A failed one can still be resumed. */
export const hasEnded = (item: Has) => isOver(item) || item.status === "Failed";
/** Its file is not held by the daemon and has slides. */
export const canOpen = (sheet: Worksheet) => !canPause(sheet) && sheet.current > 0;

/** One status for several worksheets: what they are doing now. It is a failure only once nothing in them can go on. */
export function stateOf(items: Has[]): Status {
  const doing = (["Running", "Pending", "Paused", "Failed", "Cancelled"] as const).find((status) =>
    items.some((item) => item.status === status),
  );
  return doing ?? "Complete";
}

export type Totals = { slides: number; total: number | null; failed: number };
export function totalsOf(items: Worksheet[]): Totals {
  const sum: Totals = { slides: 0, total: 0, failed: 0 };
  for (const { current, total, status } of items) {
    sum.slides += current;
    sum.total = sum.total === null || total === null ? null : sum.total + total;
    if (status === "Failed") sum.failed++;
  }
  return sum;
}

/** The problem all failed worksheets share, or `null`. */
export function sharedError(items: Worksheet[]) {
  const failed = items.filter((sheet) => sheet.status === "Failed");
  const first = failed[0]?.error;
  if (!first) return null;
  const same = JSON.stringify(first);
  return failed.every((sheet) => JSON.stringify(sheet.error) === same) ? first : null;
}

/** How many of them have a file, and how many of those files lack slides. */
export function filesOf(items: Worksheet[]) {
  const made = items.filter((sheet) => sheet.current > 0);
  return {
    made: made.length,
    short: made.filter((sheet) => sheet.total === null || sheet.current < sheet.total).length,
  };
}

// #endregion

// #region Order

const inQueue = (a: number | null, b: number | null) => (a ?? Number.MAX_SAFE_INTEGER) - (b ?? Number.MAX_SAFE_INTEGER);
const endOf = (items: Worksheet[]) => items.reduce((last, { finished }) => Math.max(last, time(finished)), 0);
const time = (at: string | null) => (at ? Date.parse(at) : 0);

/** What can go on comes first, in the order of the queue; what has ended comes last, the most recent first. */
function byTurn(a: Worksheet[], b: Worksheet[]): number {
  const [x, y] = [a.every(hasEnded), b.every(hasEnded)];
  if (x !== y) return x ? 1 : -1;
  return (x ? endOf(b) - endOf(a) : 0) || inQueue(firstOf(a), firstOf(b));
}
const firstOf = (items: Worksheet[]) =>
  items.reduce<number | null>((first, { order }) => (order === null ? first : Math.min(first ?? order, order)), null);

export type Book = { name: Name; path: string; warnings: number; sheets: Sheet[] };
/** `sheets` are those of its workbooks, in the order they are shown. */
export type Group = { template: Template; books: Book[]; sheets: Sheet[] };

const groups = new WeakMap<Template, Group>();
/** A template of a run, its workbooks and worksheets as they are shown. The same answer for the same template. */
export function groupOf(run: Name, template: Template): Group {
  let group = groups.get(template);
  if (!group) {
    const books = template.workbooks.map(({ name, path, warnings, worksheets }) => {
      const sheets = worksheets.map((sheet) => sheetAt(run, template.name, name, path, sheet));
      return { name, path, warnings, sheets: sheets.sort((a, b) => byTurn([a], [b])) };
    });
    books.sort((a, b) => byTurn(a.sheets, b.sheets));
    group = { template, books, sheets: books.flatMap((book) => book.sheets) };
    groups.set(template, group);
  }
  return group;
}

const shown = new WeakMap<Run, Group[]>();
/** The templates of a run as they are shown. */
export function templatesOf(run: Run): Group[] {
  let all = shown.get(run);
  if (!all) {
    all = run.templates.map((template) => groupOf(run.name, template));
    all.sort((a, b) => byTurn(a.sheets, b.sheets));
    shown.set(run, all);
  }
  return all;
}

/** The runs of Progress, first in the queue first, and those of Results, newest first. */
export function runsOf(runs: Run[], held: ReadonlySet<Name>): { progress: Run[]; results: Run[] } {
  const progress: Run[] = [];
  const results: Run[] = [];
  for (const run of runs) (hasEnded(run) && !held.has(run.name) ? results : progress).push(run);
  progress.sort((a, b) => inQueue(a.order, b.order) || time(a.created) - time(b.created));
  results.sort((a, b) => time(b.finished ?? b.created) - time(a.finished ?? a.created));
  return { progress, results };
}

/** `ids` with the one at `from` moved to `to`. */
export function moved<T>(ids: T[], from: number, to: number): T[] {
  const next = ids.toSpliced(from, 1);
  next.splice(to, 0, ids[from]);
  return next;
}

const queued = (run: Run) =>
  sheetsOf(run)
    .filter((sheet) => sheet.order !== null && !hasEnded(sheet))
    .sort((a, b) => inQueue(a.order, b.order));
const place = ({ template, workbook, name }: Sheet): WorksheetName => ({ template, workbook, worksheet: name });
type Move = { worksheets: WorksheetName[]; before: WorksheetName | null };
type Is = (sheet: Sheet) => boolean;

/**
 * What to ask for so that `moved` come just before the first of `before`, or last among the `siblings`. Last among them
 * is not last in the queue, where worksheets of others can stand between.
 */
function move(run: Run, moved: Is, siblings: Is, before: Is | null) {
  const queue = queued(run);
  const others = queue.filter((sheet) => !moved(sheet));
  const last = others.findLastIndex(siblings);
  const next = before
    ? others.find((sheet) => siblings(sheet) && before(sheet))
    : others[last < 0 ? others.length : last + 1];
  return { moved: queue.filter(moved).map(place), before: next ? place(next) : null };
}

/** What to ask for so that a template comes just before another one, or last. */
export function templateMove(run: Run, template: Name, before: Name | null): Move {
  const next: Is | null = before === null ? null : (sheet) => sheet.template === before;
  const to = move(
    run,
    (sheet) => sheet.template === template,
    () => true,
    next,
  );
  return { worksheets: to.moved, before: to.before };
}

/** What to ask for so that a workbook comes just before another one of its template, or last among them. */
export function bookMove(run: Run, template: Name, book: Name, before: Name | null): Move {
  const next: Is | null = before === null ? null : (sheet) => sheet.workbook === before;
  const to = move(
    run,
    (sheet) => sheet.template === template && sheet.workbook === book,
    (sheet) => sheet.template === template,
    next,
  );
  return { worksheets: to.moved, before: to.before };
}

/** What to ask for so that a worksheet comes just before another one of its workbook, or last among them. */
export function sheetMove(run: Run, sheet: WorksheetName, before: Name | null): Move {
  const { template, workbook, worksheet } = sheet;
  const mine: Is = (other) => other.template === template && other.workbook === workbook;
  const next: Is | null = before === null ? null : (other) => other.name === before;
  const to = move(run, (other) => mine(other) && other.name === worksheet, mine, next);
  return { worksheets: [sheet], before: to.before };
}

// #endregion

// #region Finding

export type Find = { typed: string; states: Status[] };
export const NO_FIND: Find = { typed: "", states: [] };
export const isFinding = ({ typed, states }: Find) => typed.trim() !== "" || states.length > 0;

export type Found = {
  /** Every run, those that match first. */
  runs: Run[];
  matching: ReadonlySet<Name>;
  /** The keys of the worksheets in sight. */
  sheets: ReadonlySet<string>;
  /** The runs of which some worksheets are out of sight. */
  partly: ReadonlySet<Name>;
};

/**
 * What a search and a filter leave in sight. A run whose name matches shows all it has, another one only what matches in it.
 * `whole`: runs the user wants to see whole. `held`: runs that stay whatever their state. `byMatch`: the best match first.
 */
export function findRuns(
  runs: Run[],
  { typed, states }: Find,
  { whole, held, byMatch }: { whole: ReadonlySet<Name>; held: ReadonlySet<Name>; byMatch: boolean },
): Found {
  const query = typed.trim();
  const named = query ? fuzzySearch(runs, query, (run) => run.name) : runs;
  const isNamed = new Set(named);
  const inside = new Set<Sheet>();
  if (query) {
    const rest = runs.filter((run) => !isNamed.has(run)).flatMap(sheetsOf);
    for (const text of [
      (s: Sheet) => s.template,
      (s: Sheet) => s.workbook,
      (s: Sheet) => s.name,
      (s: Sheet) => fileName(s.presentation),
    ]) {
      for (const sheet of fuzzySearch(rest, query, text)) inside.add(sheet);
    }
  }
  const [sheets, partly, matching] = [new Set<string>(), new Set<Name>(), new Set<Name>()];
  for (const run of runs) {
    const all = sheetsOf(run);
    const anyState = !states.length || held.has(run.name);
    const hits = all.filter(
      (sheet) => (isNamed.has(run) || inside.has(sheet)) && (anyState || states.includes(sheet.status)),
    );
    if (!hits.length) continue;
    matching.add(run.name);
    const partial = hits.length < all.length;
    if (partial && !whole.has(run.name)) partly.add(run.name);
    for (const sheet of partial && whole.has(run.name) ? all : hits) sheets.add(sheet.key);
  }
  const rank = (run: Run) => (!matching.has(run.name) ? 2 : isNamed.has(run) ? 0 : 1);
  const ordered = byMatch && query ? [...named, ...runs.filter((run) => !isNamed.has(run))] : runs;
  return { runs: ordered.toSorted((a, b) => rank(a) - rank(b)), matching, sheets, partly };
}

/** How long ago, the nearer the finer. Weeks start on Monday. */
export type Age =
  "today" | "yesterday" | "thisWeek" | "lastWeek" | "thisMonth" | "lastMonth" | "thisYear" | "lastYear" | "older";
export function ageOf(at: string, now: Date): Age {
  const date = new Date(at);
  // Counted in UTC, where every day has 24 hours.
  const day = (x: Date) => Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) / 864e5;
  const week = (x: Date) => Math.floor((day(x) + 3) / 7);
  const days = day(now) - day(date);
  const weeks = week(now) - week(date);
  const years = now.getFullYear() - date.getFullYear();
  const months = years * 12 + now.getMonth() - date.getMonth();
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (weeks === 0) return "thisWeek";
  if (weeks === 1) return "lastWeek";
  if (months === 0) return "thisMonth";
  if (months === 1) return "lastMonth";
  if (years === 0) return "thisYear";
  return years === 1 ? "lastYear" : "older";
}

// #endregion
