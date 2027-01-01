/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: create.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { formatCount, formatNumber } from "@/lib/format";
import { own } from "../own-name";

/** For heads and totals. */
const many = (count: number, one: string, more = `${one}s`) => `${formatCount(count)} ${count === 1 ? one : more}`;
/** Inside a sentence. */
const some = (count: number, one: string) => `${formatNumber(count)} ${one}${count === 1 ? "" : "s"}`;

/** The screen of New: its workbooks, step 1, step 5 and the footer. */
export const create = {
  title: "New",
  subtitle: "Start a new batch run.",

  path: {
    empty: "Choose a save folder.",
    notFull: (os: string) => `Enter a full path, such as ${os === "windows" ? "D:\\Slides" : "/home/me/Slides"}.`,
    badEnd: "A folder or file name cannot end with a space or a dot.",
    reserved: (name: string) => `Windows does not allow the name “${name}”.`,
    tooLong: "A folder or file name is longer than 255 characters.",
    extension: (extensions: string[]) => `Only ${extensions.map((e) => `.${e}`).join(", ")} files are accepted.`,
    refused: 'A path cannot contain < > " | ? * and a colon can only follow the drive letter.',
    choose: "Choose…",
    change: "Change",
  },

  clearAll: "Clear all",
  name: "Run name",
  nameTip: "A name to tell this run apart from the others.",
  noName: "The run has no name. Enter one.",
  nameTaken: (where: "progress" | "results") =>
    `There is already a run with this name. Rename it, or delete the old run in ${own(where === "progress" ? "Progress" : "Results")}.`,
  folder: "Save folder",
  folderTip: "Where the presentations are saved.",
  folderRefused: "Cannot write to this folder. Choose another one.",
  format: "File format",
  formatTip: ".pptx: PowerPoint presentation.\n.ppsx: PowerPoint slide show.",
  formatLabel: "Format of the output files",
  localPaths: "Allow pictures from this computer",
  localPathsTip: "Lets cells name picture files on this computer by their local path.",

  boxes: (count: number) => `Template slides (${formatCount(count)}):`,
  searchBoxes: "Search template slides",
  noBoxMatch: "No matching template slides.",
  drop: "Drop PowerPoint templates here",
  dropHint: "Supported: .pptx, .potx.",
  addBox: "Add template file",
  pickTemplate: "Choose template files",
  needBox: "Open or add a template slide first.",
  add: "Add workbook",
  otherFile: "Choose another file…",
  pickTitle: "Choose workbooks",
  pickKind: "Workbooks",
  pickFolderTitle: "Choose the save folder",
  skippedKind: (count: number, names: string[]) =>
    `Skipped ${some(count, "file")} that ${count === 1 ? "is not a template or a workbook" : "are not templates or workbooks"}: ${names
      .slice(0, 3)
      .map((name) => `“${name}”`)
      .join(", ")}${names.length > 3 ? "…" : ""}.`,
  skippedKnown: (count: number) => `Skipped ${some(count, "workbook")} already in the list.`,
  reread: (books: number, templates: number) =>
    `Reloaded ${[books ? some(books, "workbook") : "", templates ? some(templates, "template") : ""].filter(Boolean).join(" and ")} after recent changes.`,

  book: {
    path: "Workbook file path",
    openFile: "Open file",
    openFolder: "Open folder",
    remove: (name: string) => `Remove workbook ${name}`,
    taken: (name: string) => `Workbook “${name}” is already in this template slide.`,
    reading: "Reading the file…",
    readingLong: "Reading the file. You can set up other workbooks in the meantime.",
    notFound: "File not found",
    unread: "Cannot read the file",
    needsPassword: "Password required",
    failed: {
      missing: "The file does not exist or cannot be reached.",
      corrupt: "Cannot read this file. It may be damaged or in the wrong format.",
      busy: "The file is locked by another program. Close that program and try again.",
    },
    retry: "Try again",
    summary: (presentations: number, slides: number) =>
      `${many(presentations, "presentation")} · ${many(slides, "slide")}`,
  },

  box: {
    copy: "Copy to…",
    remove: (name: string) => `Remove template slide ${name}`,
    removeTitle: "Remove template slide?",
    removeConfirm: "Remove template slide",
    removeText: (name: string) => `Remove “${name}” from this run.`,
    loses: "Its data and replacement rules will be lost. The files stay on your computer.",
  },

  lock: {
    title: "This file is password-protected.",
    text: "Enter the password to read its worksheets.",
    label: "Workbook password",
    placeholder: "Password",
    unlock: "Unlock",
    wrong: "Incorrect password.",
    lost: "The connection was lost, so the file is still locked. Press Unlock again.",
    show: "Show password",
    hide: "Hide password",
  },

  steps: {
    template: "Template",
    data: "Data",
    texts: "Replace Text",
    pictures: "Replace Pictures",
    output: "Output",
  },
  dataSummary: (chosen: number, all: number, rows: number) =>
    `${formatCount(chosen)}/${many(all, "worksheet")} · ${many(rows, "row")}`,

  level: { ok: "OK", warn: "Warning", block: "Problem" },
  means: {
    block: "Must be fixed before the run can start.",
    warn: "The run can start, but the result may not be what you want. Worth a look.",
  },
  warnings: (count: number) => many(count, "warning"),
  problemsCount: (count: number) => many(count, "problem"),

  data: {
    separator: "Separator",
    separators: {
      auto: "Detect automatically",
      comma: "Comma ( , )",
      semicolon: "Semicolon ( ; )",
      tab: "Tab",
      pipe: "Pipe ( | )",
    },
    selectAll: "Select all",
    selectFound: (count: number) => `Select all results (${formatNumber(count)})`,
    searchBooks: "Search workbooks",
    books: "Workbooks",
    noBookMatch: "No matching workbooks.",
    search: "Search worksheets",
    sheets: "Worksheets",
    noMatch: "No matching worksheets.",
    noData: "There is no data to continue with.",
    include: (name: string) => `Use worksheet ${name}`,
    rows: (count: number) => some(count, "row"),
    badFilter: "Invalid filter",
    slides: (count: number) => some(count, "slide"),
    skipped: "Skipped",
    orphan: "The data of this worksheet is not used in step 3 or step 4.",
    oneColumn: "Only one column was read. Check the separator above.",
    nameless:
      "The first row does not look like a row of column names. Column names must be in the first row of the worksheet that has content.",
    twice: (names: string) => `Several columns are named ${names}. Only the first one is used.`,
    filter: "Rows to use",
    all: "All",
    range: "Range",
    part: "Parts",
    from: "From",
    to: "To",
    partNumber: "Part",
    partCount: "Number of parts",
    preview: "Preview",
    using: (first: number, last: number, total: number) =>
      `Uses rows ${formatNumber(first)} to ${formatNumber(last)} (total: ${formatNumber(total)}).`,
    noneInRange: "No content in this range. No file will be created.",
    emptySheet: "This worksheet has no content. No file will be created.",
    showing: (count: number) => `Showing the first ${formatNumber(count)} rows used.`,
    previewOf: (name: string) => `Preview of ${name}`,
    rowNumber: "Row number",
    nameLess: "(unnamed)",
    noContent: "No content.",
  },

  output: {
    noRule: "Set up at least one replacement to continue.",
    none: "No presentations will be created.",
    head: (count: number) => `${many(count, "presentation")} to create in this run:`,
    list: "Presentations to create",
    from: "From worksheet",
    goSheet: "Show this worksheet in step 2",
    tooLong: "Path too long",
    goRun: "An active run",
    goRunTip: "Show this worksheet in its run",
    hints: {
      workbookNotFound: "The workbook file was not found. Put it back, or remove this workbook and add another file.",
      templateNotFound: "The template file was not found. Choose the template again in step 1.",
      overwritesInput: "The output file is also an input file. Change the save folder or leave this worksheet out.",
      usedByRun: " also writes to this file. Wait for it to finish, or change the save folder.",
      tooLong:
        "The path is longer than 259 characters, so PowerPoint may not open the file. Choose a shorter save folder.",
      willOverwrite: "This file already exists in the folder; the new run will replace it.",
    },
  },

  remove: {
    title: "Remove workbook?",
    confirm: "Remove workbook",
    text: (name: string) => `Remove “${name}” from this template slide.`,
    loses: "Its chosen worksheets and filters will be lost. The file stays on your computer.",
  },
  replace: {
    title: "Change workbook?",
    confirm: "Change",
    text: (from: string, to: string) => `Change “${from}” to “${to}”.`,
    loses: "The chosen worksheets and filters of this workbook will be lost.",
  },
  clear: {
    title: "Clear all?",
    titleBoxes: "Remove all template slides?",
    confirm: "Clear all",
    confirmBoxes: "Remove all template slides",
    text: "Everything prepared for the run will be deleted.",
    textBoxes: "All template slides and their settings will be removed.",
    undone: "This cannot be undone.",
    onlyBoxes: "Only remove the template slides",
  },
  overwrite: {
    title: (count: number) => `Replace ${some(count, "existing presentation")}?`,
    confirm: "Replace",
    text: "The old presentations are lost as soon as the first slides are saved.",
  },

  copy: {
    title: "Copy settings",
    confirm: "Copy settings",
    intro: (name: string) =>
      `Copy ${own("Data")}, ${own("Replace Text")} and ${own("Replace Pictures")} of “${name}” to:`,
    search: "Search by template file name",
    selectAll: (count: number) => `Select all (${formatNumber(count)})`,
    reading: "reading the template",
    unread: "template cannot be read",
    same: "same template file",
    other: "another template file",
    noteData: ["Data:", "workbooks, chosen worksheets and filters replace the old data."],
    noteRules: ["Rules:", "only placeholders and shapes of the same name take them. The template slide stays."],
    overTitle: "Overwrite old settings?",
    overConfirm: "Overwrite",
    overText: "Some template slides already have settings. They will be replaced.",
  },

  footer: {
    boxes: (count: number) => many(count, "template slide"),
    presentations: (count: number) => many(count, "presentation"),
    slides: (count: number) => many(count, "slide"),
    empty: "No template slides yet.",
    reading: (count: number) => `Reading ${some(count, "file")}…`,
    run: "Run",
    runTip: "Run (Ctrl+Enter)",
  },
};
