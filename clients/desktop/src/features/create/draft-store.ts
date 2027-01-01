/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: draft-store.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { createStore, type StoreApi } from "zustand/vanilla";
import { ConnectionLost, type DaemonClient, ProblemError } from "@/daemon/client";
import type { Name, Problem } from "@/daemon/contract";
import type { Mirror } from "@/daemon/mirror";
import { nameKey } from "@/lib/names";
import { isKind, pathKey, pathProblem } from "@/lib/paths";
import type { Files, Machine } from "@/platform/platform";
import type { KeptDraft } from "@/services/services";
import { countBox, type Entry, NO_ENTRIES } from "./checks";
import {
  type Book,
  type Box,
  copyBox,
  type Draft,
  emptyDraft,
  fitRules,
  freeSlide,
  isLocked,
  joined,
  madeSheets,
  newBook,
  newBox,
  runName,
  type TemplateFile,
  withChoices,
  withTemplate,
} from "./draft";
import { type Place, toFile, toRequest } from "./request";

/** The last answer of `generation.check`. It can be older than the last edit. */
export type Preflight = { problems: Problem[]; entries: ReadonlyMap<string, Entry[]> };
/** `locked`: a run is being started, and the user cannot change the draft. */
export type DraftState = { draft: Draft; preflight: Preflight; locked: boolean };

type Needs = { client: DaemonClient; mirror: StoreApi<Mirror>; files: Files; machine: Machine; draft: KeptDraft };

/** What the numbers of the draft are told from. */
type Answered = Pick<DraftState, "draft" | "preflight">;

const NO_PREFLIGHT: Preflight = { problems: [], entries: new Map() };
const CHECK_DELAY = 300;
const SAVE_DELAY = 300;
/** Large workbooks take memory in the daemon while they are read. */
const READS_AT_ONCE = 4;

export type DraftStore = ReturnType<typeof createDraftStore>;

export type Unlocked = "opened" | "wrong" | "lost";

/** The draft of New: reads its files through the daemon, asks what a run would do, and keeps it between two starts. */
export function createDraftStore({ client, mirror, files, machine, draft: file }: Needs) {
  const { os } = machine;
  const blank = emptyDraft();
  const store = createStore<DraftState>(() => ({
    draft: restore(file.kept, blank),
    preflight: NO_PREFLIGHT,
    locked: false,
  }));
  const inTurn = limit(READS_AT_ONCE);
  const same = (a: string, b: string) => pathKey(os, a) === pathKey(os, b);
  const boxes = () => store.getState().draft.boxes;
  const boxOf = (id: string) => boxes().find((box) => box.id === id);
  /** A workbook of that path in any box: they all hold the same of the file. */
  const loaded = (path: string, among = boxes()) =>
    among.flatMap((box) => box.books).find((book) => same(book.path, path));
  /** One of every file, however its path is spelled. */
  const distinct = (paths: string[]) => [...new Map(paths.map((path) => [pathKey(os, path), path])).values()];

  const change = (edit: (draft: Draft) => Draft) => store.setState(({ draft }) => ({ draft: edit(draft) }));
  const changeBoxes = (edit: (box: Box) => Box) => change((draft) => ({ ...draft, boxes: draft.boxes.map(edit) }));
  const changeBox = (id: string, edit: (box: Box) => Box) => changeBoxes((box) => (box.id === id ? edit(box) : box));
  /** What is true of a file is true in every box that has it. */
  const changeFile = (path: string, edit: (book: Book) => Book) =>
    changeBoxes((box) =>
      box.books.some((book) => same(book.path, path))
        ? { ...box, books: box.books.map((book) => (same(book.path, path) ? edit(book) : book)) }
        : box,
    );
  /** The slides of a template file that other boxes have. */
  const takenSlides = (id: string | null, path: string, among = boxes()) =>
    new Set(among.filter((box) => box.id !== id && same(box.template.path, path)).map((box) => box.template.slide));

  // #region Reading files

  /** The number of the last read of a file. The answer of an earlier one no longer counts. */
  const reads = new Map<string, number>();
  const isLast = (key: string) => {
    const mine = (reads.get(key) ?? 0) + 1;
    reads.set(key, mine);
    return () => reads.get(key) === mine;
  };

  /** `"lost"`: the connection ended before the daemon answered. */
  async function readBook(path: string, quiet = false): Promise<"lost" | undefined> {
    if (!quiet) changeFile(path, (book) => ({ ...book, reading: true }));
    const asked = loaded(path);
    if (!asked) return;
    const last = isLast(pathKey(os, path));
    try {
      const [[modified], { sheets }] = await inTurn(() =>
        Promise.all([files.modified([asked.path]), client.send("document.workbook.summarize", toFile(asked))]),
      );
      if (last()) {
        changeFile(path, (book) => ({
          ...book,
          reading: false,
          problem: null,
          modified,
          sheets: withChoices(book.sheets, sheets),
        }));
      }
    } catch (error) {
      // The box keeps saying that it reads, and the next connection reads it.
      if (error instanceof ConnectionLost) return "lost";
      if (!last()) return;
      changeFile(path, (book) => ({ ...book, reading: false, problem: problemOf(error) }));
    }
  }

  /** Reads a template once for all boxes that use it. A box without a slide yet gets the first free one. */
  async function readTemplate(path: string): Promise<void> {
    const key = pathKey(os, path);
    const last = isLast(`template ${key}`);
    let file: TemplateFile;
    try {
      const [[modified], { slides }] = await inTurn(() =>
        Promise.all([files.modified([path]), client.send("document.template.summarize", { path })]),
      );
      file = { slides, problem: null, modified };
    } catch (error) {
      if (error instanceof ConnectionLost) return;
      file = { slides: [], problem: problemOf(error), modified: null };
    }
    if (!last()) return;
    change((draft) => {
      const taken = takenSlides(null, path, draft.boxes);
      return {
        ...draft,
        boxes: draft.boxes.map((box) => {
          if (pathKey(os, box.template.path) !== key) return box;
          const { restored, file: before, ...template } = box.template;
          const slide = template.slide || freeSlide(file, taken);
          taken.add(slide);
          return fitRules({ ...box, template: { ...template, slide, file } }, before || restored ? "file" : "pick");
        }),
      };
    });
  }

  const readWaiting = () => {
    const now = boxes();
    const books = now.flatMap((box) => box.books.filter((book) => book.reading).map((book) => book.path));
    for (const path of distinct(books)) void readBook(path);
    const templates = now.flatMap(({ template }) => (template.file ? [] : [template.path]));
    for (const path of distinct(templates)) void readTemplate(path);
  };

  /** Reads again what was saved on the disk since it was read. Returns how many of each. */
  async function refresh(): Promise<{ books: number; templates: number }> {
    const now = boxes();
    const read = [
      ...new Map(
        now
          .flatMap((box) => box.books)
          .filter((book) => !book.reading && !book.problem)
          .map((book) => [pathKey(os, book.path), book]),
      ).values(),
    ];
    const used = [
      ...new Map(
        now.flatMap(({ template: { path, file } }) =>
          file && !file.problem ? [[pathKey(os, path), { path, modified: file.modified }] as const] : [],
        ),
      ).values(),
    ];
    if (!read.length && !used.length) return { books: 0, templates: 0 };
    const onDisk = await files.modified([...read, ...used].map(({ path }) => path));
    const oldBooks = read.filter((book, i) => onDisk[i] !== book.modified);
    const oldTemplates = used.filter((template, i) => onDisk[read.length + i] !== template.modified);
    await Promise.all([
      ...oldBooks.map((book) => readBook(book.path, true)),
      ...oldTemplates.map((template) => readTemplate(template.path)),
    ]);
    if (oldBooks.length || oldTemplates.length) void check();
    return { books: oldBooks.length, templates: oldTemplates.length };
  }

  // #endregion

  // #region What a run would do

  const takenNames = () => new Set(mirror.getState().runs?.map((run) => nameKey(run.name)));
  const nameNow = () => runName(store.getState().draft, takenNames()).trim();
  const canStart = () => totals(store.getState(), nameNow(), os).canStart;
  const requestNow = () => toRequest(store.getState().draft, nameNow());

  const accept = (answer: { problems: Problem[]; worksheets: Entry["result"][] }, places: Place[]) => {
    const entries = new Map<string, Entry[]>();
    answer.worksheets.forEach((result, index) => {
      const { box, book, sheet } = places[index];
      const entry = { book, sheet, result };
      const known = entries.get(box);
      if (known) known.push(entry);
      else entries.set(box, [entry]);
    });
    // What a box is told again stays the same object, so its card is not drawn anew.
    const before = store.getState().preflight.entries;
    for (const [box, now] of entries) {
      const was = before.get(box);
      if (was && JSON.stringify(was) === JSON.stringify(now)) entries.set(box, was);
    }
    store.setState({ preflight: { problems: answer.problems, entries } });
  };

  // One question at a time: each makes the daemon open every file.
  let checking = false;
  let again = false;
  async function check(): Promise<void> {
    if (checking) {
      again = true;
      return;
    }
    checking = true;
    try {
      do {
        again = false;
        const { request, places } = requestNow();
        // Without a folder there are no presentations to tell of, and the daemon refuses the question.
        if (request.saveFolder && request.recipe.mappings.length)
          accept(await client.send("generation.check", request), places);
        else store.setState({ preflight: NO_PREFLIGHT });
      } while (again);
    } catch (error) {
      // The next edit or the next connection asks again; the last answer stays meanwhile.
      if (!(error instanceof ConnectionLost)) console.error("generation.check failed");
    } finally {
      checking = false;
    }
  }

  let asked = "";
  let checkTimer: ReturnType<typeof setTimeout> | undefined;
  const considerChecking = () => {
    clearTimeout(checkTimer);
    checkTimer = setTimeout(() => {
      const question = `${JSON.stringify(requestNow().request)}\n${[...takenNames()].join("\n")}`;
      if (question === asked) return;
      asked = question;
      void check();
    }, CHECK_DELAY);
  };

  /** How often the user edited the draft. What the files say does not count. */
  let edits = 0;
  /** What the user can do to the draft. Nothing of it happens while it is locked. */
  const unlessLocked =
    <A extends unknown[], R>(action: (...args: A) => R, refused: R) =>
    (...args: A): R => {
      if (store.getState().locked) return refused;
      edits++;
      return action(...args);
    };

  /**
   * Starts the run and empties the draft. `confirm` is asked when presentations would be replaced. Returns the name of
   * the run, or `null` when nothing was started; the draft then says why. The run is sent once `shown` lets it: waiting
   * after that would leave a draft whose name is taken by its own run.
   */
  async function start(
    confirm: (replaced: number) => Promise<boolean>,
    shown?: () => Promise<void>,
  ): Promise<Name | null> {
    if (starting) return null;
    starting = true;
    // What is sent is what the user sees until the daemon has answered. File reads still arrive.
    store.setState({ locked: true });
    try {
      return await tryStart(confirm, shown);
    } finally {
      starting = false;
      store.setState({ locked: false });
    }
  }
  let starting = false;

  async function tryStart(
    confirm: (replaced: number) => Promise<boolean>,
    shown?: () => Promise<void>,
  ): Promise<Name | null> {
    if (!canStart()) return null;
    // A file saved since it was read can have lost a worksheet or a slide in use.
    await refresh();
    if (!canStart()) return null;
    const { request, places } = requestNow();
    const answer = await client.send("generation.check", request);
    accept(answer, places);
    if (answer.problems.length || answer.worksheets.some((sheet) => sheet.problems.length)) return null;
    const replaced = answer.worksheets.filter((sheet) =>
      sheet.warnings.some((warning) => warning.type === "Presentation.WillOverwrite"),
    ).length;
    if (replaced && !(await confirm(replaced))) return null;
    await shown?.();
    try {
      await client.send("generation.run", request);
    } catch (error) {
      if (error instanceof ProblemError && error.problem.type === "Generation.CheckFailed") {
        accept(error.problem, places);
        return null;
      }
      if (!(error instanceof ConnectionLost)) throw error;
      // Whether it started is unknown. Asking again could start it twice, so the list of runs has to tell. The daemon
      // may be long in coming back, so the draft is not locked meanwhile, and what is edited then is kept.
      const before = edits;
      store.setState({ locked: false });
      if (!(await appears(request.name))) throw error;
      if (edits !== before) return request.name;
    }
    clear(false);
    return request.name;
  }

  /** Whether a run of that name is there once the daemon is reached again. */
  const appears = (name: Name) =>
    new Promise<boolean>((resolve) => {
      const stop = mirror.subscribe(({ runs }, before) => {
        if (runs === before.runs) return;
        stop();
        resolve(!!runs?.some((run) => run.name === name));
      });
    });

  // #endregion

  // #region Editing

  /** A new box for a slide of that template. Returns its id, or `null` when every slide of the file is in a box. */
  function addBox(path: string): string | null {
    const known = boxes().find(({ template }) => template.file && !template.file.problem && same(template.path, path));
    const file = known?.template.file ?? null;
    const slide = file ? freeSlide(file, takenSlides(null, path)) : 0;
    if (file?.slides.length && !slide) return null;
    const id = crypto.randomUUID();
    change((draft) => ({ ...draft, boxes: [...draft.boxes, newBox(id, path, slide, file)] }));
    if (!file) void readTemplate(path);
    return id;
  }

  /** Another template for a box. `false`: every slide of that file is in another box, and nothing changed. */
  function setTemplate(id: string, path: string): boolean {
    const known = boxes().find(({ template }) => template.file && !template.file.problem && same(template.path, path));
    const file = known?.template.file ?? null;
    const slide = file ? freeSlide(file, takenSlides(id, path)) : 0;
    if (file?.slides.length && !slide) return false;
    changeBox(id, (box) => withTemplate(box, path, file, slide));
    if (!file) void readTemplate(path);
    return true;
  }

  /** A workbook for a box: what is read already of its file, or what is still to be read. */
  const bookFor = (path: string, among: Box[]) => {
    const other = loaded(path, among);
    return other ? joined(other) : newBook(path);
  };

  /** Adds to a box the workbooks it has not. Returns how many it had, and the names of files of another kind. */
  function addBooks(id: string, paths: string[]): { known: number; wrong: string[] } {
    const wrong = paths.filter((path) => !isKind(path, "workbook"));
    const unread: string[] = [];
    let known = 0;
    change((draft) => ({
      ...draft,
      boxes: draft.boxes.map((box) => {
        if (box.id !== id) return box;
        const books = [...box.books];
        for (const path of paths) {
          if (wrong.includes(path)) continue;
          if (books.some((book) => same(book.path, path))) {
            known++;
            continue;
          }
          if (!loaded(path, draft.boxes)) unread.push(path);
          books.push(bookFor(path, draft.boxes));
        }
        return { ...box, books };
      }),
    }));
    for (const path of unread) void readBook(path);
    return { known, wrong };
  }

  /** Another file in the place of a workbook. Nothing chosen for the old one stays. */
  function replaceBook(id: string, path: string, next: string): void {
    const unread = !loaded(next);
    changeBox(id, (box) => ({
      ...box,
      books: box.books.map((book) => (book.path === path ? bookFor(next, boxes()) : book)),
    }));
    if (unread) void readBook(next);
  }

  function clear(onlyBoxes: boolean): void {
    store.setState(({ draft }) => ({ draft: onlyBoxes ? { ...draft, boxes: [] } : blank, preflight: NO_PREFLIGHT }));
  }

  // #endregion

  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  const save = () => file.save(JSON.parse(JSON.stringify(store.getState().draft, withoutContents)));
  store.subscribe(({ draft }, before) => {
    if (draft === before.draft) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, SAVE_DELAY);
    considerChecking();
  });
  window.addEventListener("pagehide", save);
  mirror.subscribe(({ runs }, before) => {
    if (runs !== before.runs) considerChecking();
  });
  client.onConnection((connected) => {
    if (!connected) return;
    asked = "";
    readWaiting();
    considerChecking();
  });
  readWaiting();

  return {
    store,
    change: unlessLocked(change, undefined),
    changeBox: unlessLocked(changeBox, undefined),
    changeBook: unlessLocked(
      (id: string, path: string, edit: (book: Book) => Book) =>
        changeBox(id, (box) => ({ ...box, books: box.books.map((book) => (book.path === path ? edit(book) : book)) })),
      undefined,
    ),
    addBox: unlessLocked(addBox, null),
    removeBox: unlessLocked(
      (id: string) => change((draft) => ({ ...draft, boxes: draft.boxes.filter((box) => box.id !== id) })),
      undefined,
    ),
    addBooks: unlessLocked(addBooks, { known: 0, wrong: [] }),
    replaceBook: unlessLocked(replaceBook, undefined),
    removeBook: unlessLocked(
      (id: string, path: string) =>
        changeBox(id, (box) => ({ ...box, books: box.books.filter((book) => book.path !== path) })),
      undefined,
    ),
    readBook: unlessLocked(readBook, Promise.resolve(undefined)),
    setSeparator: unlessLocked((path: string, separator: string) => {
      changeFile(path, (book) => ({ ...book, separator }));
      return readBook(path);
    }, Promise.resolve(undefined)),
    /** What came of trying the password. */
    unlock: unlessLocked(async (path: string, password: string): Promise<Unlocked> => {
      changeFile(path, (book) => ({ ...book, password }));
      if ((await readBook(path, true)) === "lost") return "lost";
      const book = loaded(path);
      return book && !isLocked(book) ? "opened" : "wrong";
    }, Promise.resolve<Unlocked>("wrong")),
    setTemplate: unlessLocked(setTemplate, false),
    takenSlides: (id: string) => {
      const box = boxOf(id);
      return box ? takenSlides(id, box.template.path) : new Set<number>();
    },
    /** Reads a template again after it could not be used. */
    retryTemplate: unlessLocked((path: string) => {
      changeBoxes((box) =>
        same(box.template.path, path) ? { ...box, template: { ...box.template, file: null, restored: true } } : box,
      );
      void readTemplate(path);
    }, undefined),
    copyTo: unlessLocked((from: string, to: ReadonlySet<string>) => {
      const source = boxOf(from);
      if (source) changeBoxes((box) => (to.has(box.id) ? copyBox(source, box) : box));
    }, undefined),
    clear: unlessLocked(clear, undefined),
    refresh,
    start,
    nameNow,
    samePath: same,
  };
}

/** The numbers of the footer, and whether the run can start. `name` is the name the run gets. */
export function totals({ draft, preflight }: Answered, name: string, os: Machine["os"]) {
  let presentations = 0;
  let warnings = 0;
  const { noName, nameTaken, folderRefused } = runProblems({ draft, preflight }, name);
  let blocks = (noName || nameTaken ? 1 : 0) + (folderRefused || pathProblem(os, draft.saveFolder, "folder") ? 1 : 0);
  blocks += repeatedBoxes({ draft, preflight }, os).size;
  for (const box of draft.boxes) {
    const entries = preflight.entries.get(box.id) ?? NO_ENTRIES;
    presentations += madeSheets(box).length;
    warnings += countBox(box, entries, "warn");
    blocks += countBox(box, entries, "block");
  }
  // A file that several boxes have is read once.
  const reading = new Set(
    draft.boxes.flatMap(({ template, books }) => [
      ...(template.file ? [] : [pathKey(os, template.path)]),
      ...books.filter((book) => book.reading).map((book) => pathKey(os, book.path)),
    ]),
  ).size;
  return { presentations, warnings, blocks, reading, canStart: !blocks && !reading && presentations > 0 };
}

const NO_BOXES: ReadonlySet<string> = new Set();
/** The boxes whose template slide the daemon found in two of them. One that was changed since no longer counts. */
export function repeatedBoxes({ draft, preflight }: Answered, os: Machine["os"]): ReadonlySet<string> {
  const key = (path: string, slide: number) => `${slide} ${pathKey(os, path)}`;
  const told = new Set(
    preflight.problems.flatMap((p) => (p.type === "Generation.TemplateRepeated" ? [key(p.path, p.slide)] : [])),
  );
  if (!told.size) return NO_BOXES;
  return new Set(
    [...told].flatMap((slide) => {
      const same = draft.boxes.filter(({ template }) => key(template.path, template.slide) === slide);
      return same.length > 1 ? same.map((box) => box.id) : [];
    }),
  );
}

/** What is wrong with the run as a whole. The daemon says so; a name that was changed since no longer counts. */
export function runProblems({ draft, preflight }: Answered, name: string) {
  const noName = draft.boxes.length > 0 && !name;
  const nameTaken = preflight.problems.some(
    (p) => p.type === "Generation.NameTaken" && nameKey(p.name) === nameKey(name),
  );
  const folderRefused = [...preflight.entries.values()].some((entries) =>
    entries.some(({ result }) =>
      result.problems.some(
        (p) => p.type === "Presentation.FolderNotWritable" && result.presentation.startsWith(draft.saveFolder),
      ),
    ),
  );
  return { noName, nameTaken, folderRefused };
}

const problemOf = (error: unknown): Problem =>
  error instanceof ProblemError ? error.problem : { type: "Daemon.Failed", message: String(error) };

// #region The stored draft

/** What the files say is read again, and a password is never stored. */
function withoutContents(key: string, value: unknown): unknown {
  if (key === "password" || key === "file" || key === "headers" || key === "problem" || key === "modified")
    return undefined;
  return value;
}

function restore(kept: unknown, blank: Draft): Draft {
  try {
    const stored = kept as Draft | null;
    // The draft of an earlier build has no boxes, and is not taken over.
    if (!Array.isArray(stored?.boxes)) return blank;
    return {
      ...blank,
      ...stored,
      boxes: stored.boxes.map((box) => ({
        ...box,
        template: { ...box.template, file: null, restored: true },
        books: box.books.map((book) => ({
          ...book,
          reading: true,
          problem: null,
          modified: null,
          sheets: book.sheets.map((sheet) => ({ ...sheet, headers: [] })),
        })),
      })),
    };
  } catch {
    return blank;
  }
}

// #endregion

/** Lets at most `most` tasks run at once; the others wait in their order. */
function limit(most: number) {
  let running = 0;
  const waiting: (() => void)[] = [];
  return async <T>(task: () => Promise<T>): Promise<T> => {
    if (running < most) running++;
    else await new Promise<void>((resolve) => waiting.push(resolve)); // it is given the place of the one that ends
    try {
      return await task();
    } finally {
      const next = waiting.shift();
      if (next) next();
      else running--;
    }
  };
}
