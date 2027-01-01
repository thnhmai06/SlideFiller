/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: draft-store.test.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { DaemonClient } from "@/daemon/client";
import type { CheckedWorksheet, GenerationRequest, Problem, WorkbookFile } from "@/daemon/contract";
import { FakePipe } from "@/daemon/fake-pipe";
import { createMirror } from "@/daemon/mirror";
import type { Files } from "@/platform/platform";
import { countStep, NO_ENTRIES } from "./checks";
import { emptyDraft, isLocked } from "./draft";
import { createDraftStore, totals } from "./draft-store";

const HOLD = undefined;
const BOOK = "/d/DiemHK2.xlsx";
const TEMPLATE = "/t/the.pptx";
const summary = { sheets: [{ name: "Lop10A", rows: 32, headers: ["Tên"] }] };
const template = {
  slides: [{ slide: 1, width: 10, height: 10, placeholders: ["HoTen"], notePlaceholders: [], shapes: [] }],
};

let pipe: FakePipe;
let replies: Record<string, (body: never) => unknown>;
let onDisk: Record<string, number>;
let stored: object | null;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("window", new EventTarget());
  stored = null;
  onDisk = { [BOOK]: 1, [TEMPLATE]: 1 };
  replies = {
    "run.list": () => ({ revision: 0, runs: [] }),
    "document.workbook.summarize": () => summary,
    "document.template.summarize": () => template,
    "generation.check": (request: GenerationRequest) => ({ problems: [], worksheets: checked(request) }),
    "generation.run": ({ name }: GenerationRequest) => ({ run: name }),
  };
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function checked(request: GenerationRequest, more: Partial<CheckedWorksheet> = {}): CheckedWorksheet[] {
  return request.recipe.mappings.flatMap(({ sources }) =>
    sources.map(({ worksheet }) => ({
      workbook: "DiemHK2",
      worksheet,
      presentation: `/s/DiemHK2/${worksheet}.pptx`,
      rows: 32,
      problems: [],
      warnings: [],
      ...more,
    })),
  );
}

function open() {
  pipe = new FakePipe();
  pipe.reply = (message, body) => replies[message]?.(body as never) ?? HOLD;
  const client = new DaemonClient(pipe);
  const mirror = createMirror(client);
  const files = { modified: async (paths: string[]) => paths.map((path) => onDisk[path] ?? null) } as Files;
  const draft = {
    kept: stored,
    save: (content: object) => {
      stored = content;
    },
  };
  return createDraftStore({
    client,
    mirror,
    files,
    draft,
    machine: { os: "linux", tray: true },
  });
}
const settle = () => vi.advanceTimersByTimeAsync(1000);
const boxes = (draft: ReturnType<typeof open>) => draft.store.getState().draft.boxes;
/** The workbooks of the first box. */
const books = (draft: ReturnType<typeof open>) => boxes(draft)[0].books;
/** A box of the template, which is what workbooks go into. */
const addBox = (draft: ReturnType<typeof open>) => draft.addBox(TEMPLATE) as string;
const sent = (message: string) => pipe.sent.filter(({ params }) => params[0] === message);
/** The daemon refuses the request that it gets next. */
const refuse = (message: string, problem: Partial<Problem>) => {
  replies[message] = () => {
    const index = pipe.sent.length - 1;
    queueMicrotask(() => pipe.refuse(index, { message: "m", ...problem }));
    return HOLD;
  };
};

/** One box with a workbook and a rule: what a run needs. */
async function ready() {
  const draft = open();
  pipe.connect();
  draft.change((now) => ({ ...now, saveFolder: "/s" }));
  const id = addBox(draft);
  draft.addBooks(id, [BOOK]);
  await settle();
  draft.changeBox(id, (box) => ({ ...box, texts: [{ placeholder: "HoTen", columns: ["Tên"] }] }));
  await settle();
  return { draft, id };
}

test("saveFolder_startsEmpty_andNothingIsAskedOrStartedWithoutOne", async () => {
  expect(open().store.getState().draft.saveFolder).toBe("");
  const { draft } = await ready();
  const asked = sent("generation.check").length;

  draft.change((now) => ({ ...now, saveFolder: "" }));
  await settle();

  expect(await draft.start(async () => true)).toBeNull();
  expect(sent("generation.check")).toHaveLength(asked);
  expect(sent("generation.run")).toHaveLength(0);
});

test("addBooks_beforeTheDaemonAnswers_readsOnceConnected", async () => {
  const draft = open();
  draft.addBooks(addBox(draft), [BOOK]);
  await settle();
  expect(books(draft)[0].reading).toBe(true);

  pipe.connect();
  await settle();

  expect(books(draft)[0]).toMatchObject({
    reading: false,
    problem: null,
    sheets: [{ name: "Lop10A", included: true }],
  });
});

test("addBooks_twiceOrAnotherKind_isTold", () => {
  const draft = open();
  expect(draft.addBooks(addBox(draft), [BOOK, BOOK, "/d/note.txt"])).toEqual({ known: 1, wrong: ["/d/note.txt"] });
  expect(books(draft)).toHaveLength(1);
});

test("readBook_theConnectionBreaks_readsAgainInsteadOfFailing", async () => {
  replies["document.workbook.summarize"] = () => HOLD;
  const draft = open();
  pipe.connect();
  draft.addBooks(addBox(draft), [BOOK]);
  await settle();
  pipe.disconnect();
  await settle();
  expect(books(draft)[0]).toMatchObject({ reading: true, problem: null });

  replies["document.workbook.summarize"] = () => summary;
  pipe.connect();
  await settle();
  expect(books(draft)[0].reading).toBe(false);
});

test("unlock_theRightPassword_opensTheFile_andIsNeverStored", async () => {
  const draft = open();
  pipe.connect();
  const encrypted = ({ password }: WorkbookFile) => {
    if (password === "secret-7") return summary;
    const index = pipe.sent.length - 1;
    const type = password ? "Workbook.WrongPassword" : "Workbook.PasswordRequired";
    queueMicrotask(() => pipe.refuse(index, { type, message: "m", path: BOOK }));
    return HOLD;
  };
  replies["document.workbook.summarize"] = encrypted;
  draft.addBooks(addBox(draft), [BOOK]);
  await settle();
  expect(isLocked(books(draft)[0])).toBe(true);

  const wrong = draft.unlock(BOOK, "nope");
  await settle();
  expect(await wrong).toBe("wrong");
  const right = draft.unlock(BOOK, "secret-7");
  await settle();
  expect(await right).toBe("opened");
  expect(JSON.stringify(stored)).not.toContain("secret-7");
});

test("check_anEdit_asksOnceItIsQuiet_andNotAgainForTheSame", async () => {
  const { draft, id } = await ready();
  const before = sent("generation.check").length;

  for (const to of [5, 6, 7]) {
    draft.changeBook(id, BOOK, (book) => ({
      ...book,
      sheets: book.sheets.map((sheet) => ({ ...sheet, filter: { kind: "range", from: 1, to } })),
    }));
  }
  draft.change((now) => ({ ...now }));
  await settle();

  const asked = sent("generation.check").slice(before);
  expect(asked).toHaveLength(1);
  expect(asked[0].params[1]).toMatchObject({
    recipe: { mappings: [{ sources: [{ rowFilter: { mode: "IndexRange", start: 1, end: 7 } }] }] },
  });
});

test("start_twiceAtOnce_startsOneRun_andEmptiesTheDraft", async () => {
  const { draft } = await ready();

  const both = Promise.all([draft.start(async () => true), draft.start(async () => true)]);
  await settle();

  expect(await both).toEqual(["the", null]);
  expect(sent("generation.run")).toHaveLength(1);
  expect(boxes(draft)).toEqual([]);
});

test("setTemplate_whileItIsRead_countsNoProblemInItsStep", async () => {
  const draft = open();
  pipe.connect();
  const id = addBox(draft);
  await settle();
  draft.changeBox(id, (box) => ({ ...box, template: { ...box.template, slide: 9 } }));
  expect(countStep(boxes(draft)[0], NO_ENTRIES, 1, "block")).toBe(1);

  replies["document.template.summarize"] = () => HOLD;
  draft.setTemplate(id, "/t/khac.pptx");
  await settle();

  expect(countStep(boxes(draft)[0], NO_ENTRIES, 1, "block")).toBe(0);
});

test("start_theScreenIsNotReady_sendsTheRunOnlyAfterIt", async () => {
  const { draft } = await ready();
  let go = () => {};
  const shown = new Promise<void>((resolve) => {
    go = resolve;
  });

  const started = draft.start(
    async () => true,
    () => shown,
  );
  await settle();
  expect(sent("generation.run")).toHaveLength(0);
  expect(boxes(draft)).toHaveLength(1);

  go();
  await settle();
  expect(await started).toBe("the");
});

test("start_presentationsExist_asksFirst", async () => {
  const { draft } = await ready();
  replies["generation.check"] = (request) => ({
    problems: [],
    worksheets: checked(request, { warnings: [{ type: "Presentation.WillOverwrite", message: "m", path: "/s" }] }),
  });
  const confirm = vi.fn(async () => false);

  const started = draft.start(confirm);
  await settle();

  expect(await started).toBeNull();
  expect(confirm).toHaveBeenCalledExactlyOnceWith(1);
  expect(sent("generation.run")).toHaveLength(0);
  expect(boxes(draft)).toHaveLength(1);
});

test("start_theDaemonRefuses_keepsTheDraftAndSaysWhy", async () => {
  const { draft } = await ready();
  const problem = { type: "Presentation.UsedByAnotherRun", message: "m", path: "/s/DiemHK2/Lop10A.pptx" } as const;
  const [request] = sent("generation.check").map(({ params }) => params[1] as GenerationRequest);
  refuse("generation.run", {
    type: "Generation.CheckFailed",
    problems: [],
    worksheets: checked(request, { problems: [problem] }),
  });

  const started = draft.start(async () => true);
  await settle();

  expect(await started).toBeNull();
  expect(boxes(draft)).toHaveLength(1);
  expect(totals(draft.store.getState(), "the", "linux")).toMatchObject({ blocks: 1, canStart: false });
});

test("start_theConnectionBreaks_looksInTheListAndNeverAsksAgain", async () => {
  const { draft } = await ready();
  replies["generation.run"] = () => HOLD;

  const started = draft.start(async () => true);
  await settle();
  pipe.disconnect();
  replies["run.list"] = () => ({ revision: 1, runs: [{ name: "the", workbooks: [] }] });
  pipe.connect();
  await settle();

  expect(await started).toBe("the");
  expect(sent("generation.run")).toHaveLength(1);
});

test("refresh_aFileSavedAgain_isReadAgainWithItsChoices", async () => {
  const { draft } = await ready();
  expect(await draft.refresh()).toEqual({ books: 0, templates: 0 });

  onDisk[BOOK] = 2;
  replies["document.workbook.summarize"] = () => ({ sheets: [{ name: "Lop10A", rows: 50, headers: ["Tên"] }] });
  expect(await draft.refresh()).toEqual({ books: 1, templates: 0 });
  expect(boxes(draft)[0]).toMatchObject({ books: [{ sheets: [{ rows: 50 }] }], texts: [{ columns: ["Tên"] }] });
});

test("restore_readsTheFilesAgain_andKeepsTheRulesThatLostTheirPlace", async () => {
  await ready();
  expect(JSON.stringify(stored)).not.toContain("placeholders");
  replies["document.template.summarize"] = () => ({ slides: [{ ...template.slides[0], placeholders: ["Ten"] }] });

  const draft = open();
  expect(books(draft)[0].reading).toBe(true);
  pipe.connect();
  await settle();

  expect(books(draft)[0]).toMatchObject({ reading: false, sheets: [{ rows: 32 }] });
  expect(boxes(draft)[0].texts).toEqual([
    { placeholder: "Ten", columns: [] },
    { placeholder: "HoTen", columns: ["Tên"], gone: true },
  ]);
});

test("name_followsTheFirstTemplate_pastTheOnesTaken", async () => {
  replies["run.list"] = () => ({ revision: 1, runs: [{ name: "THE", workbooks: [] }] });
  const { draft } = await ready();
  expect(draft.nameNow()).toBe("the (2)");
});

test("check_theSameAnswerForAWorkbook_keepsItsEntries", async () => {
  const { draft, id } = await ready();
  const before = draft.store.getState().preflight.entries.get(id);

  draft.change((now) => ({ ...now, name: "Again", named: true }));
  await settle();

  expect(sent("generation.check").length).toBeGreaterThan(1);
  expect(draft.store.getState().preflight.entries.get(id)).toBe(before);
});

const TWO_SLIDES = { slides: [template.slides[0], { ...template.slides[0], slide: 2 }] };

test("addBox_takesTheFirstFreeSlide_andNothingWhenNoneIsFree", async () => {
  replies["document.template.summarize"] = () => TWO_SLIDES;
  const draft = open();
  pipe.connect();
  addBox(draft);
  await settle();

  addBox(draft);
  expect(boxes(draft).map((box) => box.template.slide)).toEqual([1, 2]);
  expect(draft.addBox(TEMPLATE)).toBeNull();
  expect(boxes(draft)).toHaveLength(2);
  expect(sent("document.template.summarize")).toHaveLength(1);
});

test("addBox_whileTheFileIsRead_takesTheFreeSlidesOnceItIs", async () => {
  replies["document.template.summarize"] = () => TWO_SLIDES;
  const draft = open();
  addBox(draft);
  addBox(draft);
  pipe.connect();
  await settle();

  expect(boxes(draft).map((box) => box.template.slide)).toEqual([1, 2]);
});

/** Two boxes with the same workbook. */
async function shared() {
  replies["document.template.summarize"] = () => TWO_SLIDES;
  const { draft, id } = await ready();
  const other = addBox(draft);
  draft.addBooks(other, [BOOK]);
  draft.changeBox(other, (box) => ({ ...box, texts: [{ placeholder: "HoTen", columns: ["Tên"] }] }));
  await settle();
  return { draft, id, other };
}

test("addBooks_aWorkbookOfAnotherBox_isNotReadAgain_andATickStaysInItsBox", async () => {
  const { draft, id } = await shared();
  expect(sent("document.workbook.summarize")).toHaveLength(1);

  draft.changeBook(id, BOOK, (book) => ({ ...book, sheets: [{ ...book.sheets[0], included: false }] }));

  expect(boxes(draft).map((box) => box.books[0].sheets[0].included)).toEqual([false, true]);
});

test("unlock_aWorkbookOfTwoBoxes_takesOnePasswordAndOneRead", async () => {
  const locked = ({ password }: WorkbookFile) => {
    if (password) return summary;
    const index = pipe.sent.length - 1;
    queueMicrotask(() => pipe.refuse(index, { type: "Workbook.PasswordRequired", message: "m", path: BOOK }));
    return HOLD;
  };
  replies["document.workbook.summarize"] = locked;
  replies["document.template.summarize"] = () => TWO_SLIDES;
  const draft = open();
  pipe.connect();
  draft.addBooks(addBox(draft), [BOOK]);
  await settle();
  draft.addBooks(addBox(draft), [BOOK]);
  expect(boxes(draft)).toHaveLength(2);

  const opened = draft.unlock(BOOK, "secret-7");
  await settle();

  expect(await opened).toBe("opened");
  expect(boxes(draft).map((box) => box.books[0].sheets.length)).toEqual([1, 1]);
  expect(sent("document.workbook.summarize")).toHaveLength(2);
});

test("check_twoBoxesWithOneWorkbook_asksOneMappingForEach", async () => {
  await shared();

  const request = sent("generation.check").at(-1)?.params[1] as GenerationRequest;

  expect(request.recipe.mappings.map(({ sources, template }) => [sources.length, template.slide])).toEqual([
    [1, 1],
    [1, 2],
  ]);
});

test("totals_theDaemonFindsASlideTwice_blocksUntilItIsChanged", async () => {
  const { draft, other } = await shared();
  replies["generation.check"] = (request) => ({
    problems: [{ type: "Generation.TemplateRepeated", message: "m", path: TEMPLATE, slide: 1 }],
    worksheets: checked(request),
  });
  draft.changeBox(other, (box) => ({ ...box, template: { ...box.template, slide: 1 } }));
  await settle();
  expect(totals(draft.store.getState(), "the", "linux")).toMatchObject({ blocks: 2, canStart: false });

  draft.changeBox(other, (box) => ({ ...box, template: { ...box.template, slide: 2 } }));
  expect(totals(draft.store.getState(), "the", "linux")).toMatchObject({ blocks: 0 });
});

test("restore_theDraftOfAnEarlierBuild_givesAnEmptyOne", () => {
  stored = { name: "Old", named: true, saveFolder: "/s", books: [{ id: "a", path: BOOK }] };

  expect(open().store.getState().draft).toEqual(emptyDraft());
});

// #region While a run is being started

/** Every way the user has to change the draft. */
async function editAll(draft: ReturnType<typeof open>, id: string) {
  draft.change((now) => ({ ...now, saveFolder: "/other" }));
  draft.changeBox(id, (box) => ({ ...box, texts: [] }));
  draft.changeBook(id, BOOK, (book) => ({ ...book, sheets: [] }));
  expect(draft.addBox("/t/other.pptx")).toBeNull();
  draft.removeBox(id);
  expect(draft.addBooks(id, ["/d/more.xlsx"])).toEqual({ known: 0, wrong: [] });
  draft.replaceBook(id, BOOK, "/d/more.xlsx");
  draft.removeBook(id, BOOK);
  expect(draft.setTemplate(id, "/t/other.pptx")).toBe(false);
  await draft.setSeparator(BOOK, ";");
  expect(await draft.unlock(BOOK, "x")).toBe("wrong");
  draft.retryTemplate(TEMPLATE);
  draft.copyTo(id, new Set([id]));
  draft.clear(false);
}

const hold = () => {
  let go = () => {};
  const promise = new Promise<void>((resolve) => {
    go = resolve;
  });
  return { promise, go };
};
const isLockedDraft = (draft: ReturnType<typeof open>) => draft.store.getState().locked;

test("start_untilTheDaemonAnswers_noEditChangesTheDraft", async () => {
  const { draft, id } = await ready();
  const shown = hold();
  const started = draft.start(
    async () => true,
    () => shown.promise,
  );
  expect(isLockedDraft(draft)).toBe(true);
  await settle();
  const before = draft.store.getState().draft;

  await editAll(draft, id);

  expect(draft.store.getState().draft).toBe(before);
  shown.go();
  await settle();
  expect(await started).toBe("the");
  expect(isLockedDraft(draft)).toBe(false);
  expect(boxes(draft)).toHaveLength(0);
});

test("start_refusedCancelledOrFailed_unlocksWithTheDraftAsItWas", async () => {
  const { draft } = await ready();
  const before = draft.store.getState().draft;
  replies["generation.check"] = (request) => ({
    problems: [],
    worksheets: checked(request, { warnings: [{ type: "Presentation.WillOverwrite", message: "m", path: "/s" }] }),
  });

  // The question is cancelled.
  const cancelled = draft.start(async () => {
    expect(isLockedDraft(draft)).toBe(true);
    return false;
  });
  await settle();
  expect(await cancelled).toBeNull();
  expect(isLockedDraft(draft)).toBe(false);

  // The daemon fails.
  refuse("generation.run", { type: "Daemon.Failed" });
  const failed = draft.start(async () => true).catch((error: Error) => error);
  await settle();
  expect(await failed).toBeInstanceOf(Error);
  expect(isLockedDraft(draft)).toBe(false);
  expect(draft.store.getState().draft).toEqual(before);
});

test("start_theConnectionBreaks_unlocksWhileItWaits", async () => {
  const { draft } = await ready();
  replies["generation.run"] = () => HOLD;
  const started = draft.start(async () => true);
  await settle();

  pipe.disconnect();
  await settle();
  expect(isLockedDraft(draft)).toBe(false);
  expect(boxes(draft)).toHaveLength(1);

  // What is edited meanwhile is kept, although the run did start.
  draft.change((now) => ({ ...now, name: "next" }));
  replies["run.list"] = () => ({ revision: 1, runs: [{ name: "the", workbooks: [] }] });
  pipe.connect();
  await settle();
  expect(await started).toBe("the");
  expect(boxes(draft)).toHaveLength(1);
});

test("refresh_whileLocked_stillTakesWhatTheFilesSay", async () => {
  const { draft } = await ready();
  const shown = hold();
  const started = draft.start(
    async () => true,
    () => shown.promise,
  );
  await settle();
  onDisk[BOOK] = 2;
  replies["document.workbook.summarize"] = () => ({ sheets: [{ name: "Lop10A", rows: 40, headers: ["Tên"] }] });

  await draft.refresh();

  expect(books(draft)[0].sheets[0].rows).toBe(40);
  shown.go();
  await settle();
  await started;
});

// #endregion

test("check_notesOff_sendsNoRuleThatBelongsToTheNotes", async () => {
  const { draft, id } = await ready();
  const texts = [
    { placeholder: "HoTen", columns: ["Tên"] },
    { placeholder: "GhiChu", columns: ["Tên"], note: true },
  ];
  draft.changeBox(id, (box) => ({ ...box, texts, fillNotes: false }));
  await settle();

  const asked = sent("generation.check").at(-1)?.params[1] as GenerationRequest;
  expect(asked.recipe.mappings[0].texts.map((rule) => rule.placeholders)).toEqual([["HoTen"]]);
});

test("unlock_withoutAConnection_saysSoAndKeepsThePassword", async () => {
  const draft = open();
  pipe.connect();
  replies["document.workbook.summarize"] = () => {
    const index = pipe.sent.length - 1;
    queueMicrotask(() => pipe.refuse(index, { type: "Workbook.PasswordRequired", message: "m", path: BOOK }));
    return HOLD;
  };
  draft.addBooks(addBox(draft), [BOOK]);
  await settle();
  pipe.disconnect();

  const unlocked = draft.unlock(BOOK, "secret-7");
  await settle();

  expect(await unlocked).toBe("lost");
  expect(books(draft)[0].password).toBe("secret-7");
});

test("check_manyWorksheets_keepsTheirOrderInEveryBox", async () => {
  const names = ["A", "B", "C"];
  replies["document.template.summarize"] = () => TWO_SLIDES;
  replies["document.workbook.summarize"] = () => ({ sheets: names.map((name) => ({ name, rows: 1, headers: [] })) });
  const draft = open();
  pipe.connect();
  draft.change((now) => ({ ...now, saveFolder: "/s" }));
  const ids = [addBox(draft), addBox(draft)];
  for (const id of ids) draft.addBooks(id, [BOOK]);
  await settle();

  for (const id of ids) {
    const entries = draft.store.getState().preflight.entries.get(id);
    expect(entries?.map((entry) => entry.sheet)).toEqual(names);
  }
});
