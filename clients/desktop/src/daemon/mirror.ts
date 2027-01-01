/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: mirror.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { createStore } from "zustand/vanilla";
import { pace } from "@/lib/pace";
import { ConnectionLost, type DaemonClient } from "./client";
import type {
  DaemonInfo,
  Events,
  Name,
  Run,
  Settings,
  Template,
  UpdateState,
  Workbook,
  Worksheet,
  WorksheetName,
} from "./contract";

/** What the daemon says, kept up to date by its events. A part is `null` until it was read for the first time. */
export type Mirror = {
  runs: Run[] | null;
  /** The rows that were at work when the runs were read. The events tell what became of them. */
  rows: Events["run.row.progressed"][];
  settings: Settings | null;
  update: UpdateState | null;
  info: DaemonInfo | null;
};

/** Reads the state at every connection and applies the events that are newer than what was read. */
export function createMirror(client: DaemonClient) {
  const store = createStore<Mirror>(() => ({ runs: null, rows: [], settings: null, update: null, info: null }));

  const runs = new Topic<Run[]>((value) => store.setState({ runs: value }));
  for (const type of Object.keys(RUN_CHANGES) as RunEvent[]) {
    client.on(type, (body) =>
      runs.change(body.revision, (now) => (RUN_CHANGES[type] as Change<RunEvent>)(now, body as never)),
    );
  }
  const settings = new Topic<Settings>((value) => store.setState({ settings: value }));
  client.on("settings.changed", (body) => settings.change(body.revision, () => body.settings));
  const update = new Topic<UpdateState>((value) => store.setState({ update: value }));
  client.on("update.changed", (body) => update.change(body.revision, () => body.update));

  client.onConnection((connected) => {
    // On a loss too: a burst not yet shown would pass for what was read after it.
    for (const topic of [runs, settings, update]) topic.restart();
    if (!connected) return;
    client.send("run.list", {}).then((read) => {
      runs.read(read.revision, read.runs);
      store.setState({ rows: read.rows ?? [] });
    }, ignoreLoss);
    client.send("settings.get", {}).then((read) => settings.read(read.revision, read.settings), ignoreLoss);
    client.send("update.get", {}).then((read) => update.read(read.revision, read.update), ignoreLoss);
    client.send("daemon.getInfo", {}).then((info) => store.setState({ info }), ignoreLoss);
  });
  return store;
}

/** The next connection reads everything again. */
function ignoreLoss(error: unknown): void {
  if (!(error instanceof ConnectionLost)) throw error;
}

const BURST = 100;

/** One part of the state with its own revision. Events that come before the first read are kept for it. */
class Topic<T> {
  private value: T | null = null;
  // Events come in bursts, dozens a second with many worksheets at work: a burst is shown once.
  private readonly due = pace(BURST, () => this.value !== null && this.show(this.value));
  private kept: { revision: number; apply: (value: T) => T }[] = [];

  constructor(private readonly show: (value: T) => void) {}

  restart(): void {
    this.due.cancel();
    this.value = null;
    this.kept = [];
  }

  read(revision: number, value: T): void {
    const newer = this.kept.filter((change) => change.revision > revision);
    this.kept = [];
    this.set(newer.reduce((now, change) => change.apply(now), value));
  }

  change(revision: number, apply: (value: T) => T): void {
    if (this.value === null) {
      this.kept.push({ revision, apply });
      return;
    }
    this.value = apply(this.value);
    this.due.ask();
  }

  private set(value: T): void {
    this.due.cancel();
    this.value = value;
    this.show(value);
  }
}

// #region Changes of the runs

type RunEvent =
  | `run.${"added" | "changed" | "deleted" | "reordered"}`
  | `run.${"template" | "workbook"}.${"changed" | "deleted"}`
  | `run.worksheet.${"changed" | "deleted" | "reordered"}`;
type Change<E extends RunEvent> = (runs: Run[], body: Events[E]) => Run[];

const RUN_CHANGES: { [E in RunEvent]: Change<E> } = {
  "run.added": (runs, { run }) => [...without(runs, run.name), run],
  "run.changed": (runs, { run }) => edit(runs, run.name, (old) => ({ ...old, ...run })),
  "run.deleted": (runs, { run }) => without(runs, run),
  "run.reordered": (runs, { runs: queue }) =>
    runs.map((run) => {
      const place = queue.indexOf(run.name);
      return place < 0 ? run : { ...run, order: place + 1 };
    }),
  "run.template.changed": (runs, { run, template }) =>
    editTemplate(runs, run, template.name, (old) => ({ ...old, ...template })),
  "run.template.deleted": (runs, { run, template }) =>
    edit(runs, run, (old) => ({ ...old, templates: without(old.templates, template) })),
  "run.workbook.changed": (runs, { run, template, workbook }) =>
    editWorkbook(runs, run, template, workbook.name, (old) => ({ ...old, ...workbook })),
  "run.workbook.deleted": (runs, { run, template, workbook }) =>
    editTemplate(runs, run, template, (old) => ({ ...old, workbooks: without(old.workbooks, workbook) })),
  "run.worksheet.changed": (runs, { run, template, workbook, worksheet }) =>
    editWorkbook(runs, run, template, workbook, (old) => ({
      ...old,
      worksheets: edit<Worksheet>(old.worksheets, worksheet.name, () => worksheet),
    })),
  "run.worksheet.deleted": (runs, { run, template, workbook, worksheet }) =>
    editWorkbook(runs, run, template, workbook, (old) => ({
      ...old,
      worksheets: without(old.worksheets, worksheet),
    })),
  "run.worksheet.reordered": (runs, { run, worksheets: queue }) => {
    // Names can hold any sign a file name can, so what joins them is one that cannot.
    const key = ({ template, workbook, worksheet }: WorksheetName) => `${template}\n${workbook}\n${worksheet}`;
    const places = new Map(queue.map((at, index) => [key(at), index + 1]));
    return edit(runs, run, (old) => ({
      ...old,
      templates: old.templates.map((template) => ({
        ...template,
        workbooks: template.workbooks.map((workbook) => ({
          ...workbook,
          worksheets: workbook.worksheets.map((sheet) => {
            const order = places.get(key({ template: template.name, workbook: workbook.name, worksheet: sheet.name }));
            return order === undefined ? sheet : { ...sheet, order };
          }),
        })),
      })),
    }));
  },
};

function edit<T extends { name: Name }>(items: T[], name: Name, change: (item: T) => T): T[] {
  return items.map((item) => (item.name === name ? change(item) : item));
}

function editTemplate(runs: Run[], run: Name, template: Name, change: (item: Template) => Template): Run[] {
  return edit(runs, run, (old) => ({ ...old, templates: edit(old.templates, template, change) }));
}

function editWorkbook(
  runs: Run[],
  run: Name,
  template: Name,
  workbook: Name,
  change: (item: Workbook) => Workbook,
): Run[] {
  return editTemplate(runs, run, template, (old) => ({ ...old, workbooks: edit(old.workbooks, workbook, change) }));
}

function without<T extends { name: Name }>(items: T[], name: Name): T[] {
  return items.filter((item) => item.name !== name);
}

// #endregion
