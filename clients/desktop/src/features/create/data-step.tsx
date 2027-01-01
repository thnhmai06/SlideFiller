/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: data-step.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { useEffect, useRef, useState } from "react";
import { fuzzySearch } from "@/components/ui/fuzzy-search";
import { Leaving } from "@/components/ui/leaving";
import { isStill } from "@/components/ui/motion";
import { Notice } from "@/components/ui/notice";
import { SearchField } from "@/components/ui/search-field";
import { EXTENSIONS, fileName } from "@/lib/paths";
import { useServices, useWords } from "@/services/services";
import type { Ask } from "./box-card";
import { hasNoData } from "./checks";
import { addBooks, findBooks, useView } from "./create-view";
import type { Box } from "./draft";
import { useDraft, useDraftState } from "./draft-context";
import { FileMenu } from "./file-menu";
import { Frozen } from "./frozen";
import { WorkbookCard } from "./workbook-card";

const NOTICE_TIME = 5000;
/** As long as a new row needs to roll open and fill. */
const FOLLOW_TIME = 700;

/** Step 2: the workbooks of the box, each with its worksheets. */
export function DataStep({ box, onAsk }: { box: Box; onAsk: (ask: Ask) => void }) {
  const words = useWords();
  const text = words.create.data;
  const draft = useDraft();
  const query = useView((view) => view.find[box.id] ?? "");
  const count = box.books.length;
  const found = fuzzySearch(box.books, query, (book) => fileName(book.path));
  const many = count > 1;
  const [note, setNote] = useState<{ text: string } | null>(null);
  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(null), NOTICE_TIME);
    return () => clearTimeout(timer);
  }, [note]);

  /* A search never hides a workbook that was just added, and the list goes to it. */
  const list = useRef<HTMLDivElement>(null);
  const before = useRef(count);
  useEffect(() => {
    const added = count > before.current;
    before.current = count;
    if (added || !count) findBooks(draft, box.id, "");
    if (added && list.current) return follow(list.current);
  }, [count, draft, box.id]);

  return (
    <>
      <div className="kit-bookshead">
        <AddWorkbook box={box} onSkip={(text) => setNote(text ? { text } : null)} />
        {count ? (
          <SearchField
            label={text.searchBooks}
            clearLabel={words.common.clearSearch}
            value={query}
            onChange={(typed) => findBooks(draft, box.id, typed)}
          />
        ) : null}
      </div>
      {note ? <Notice tone="info">{note.text}</Notice> : null}
      {count && !found.length ? (
        <p className="small muted" role="status">
          {text.noBookMatch}
        </p>
      ) : null}
      {/* Several workbooks scroll in their own area, so the steps below stay in reach, also by keyboard. */}
      <div
        ref={list}
        className={many ? "kit-books kit-many" : "kit-books"}
        {...(many ? { tabIndex: 0, role: "region", "aria-label": text.books } : null)}
      >
        <Leaving
          items={box.books.map((book) => ({ id: book.path, book }))}
          shown={new Set(found.map((book) => book.path))}
          filling={({ book }) => book.reading}
        >
          {({ book }) => <WorkbookCard box={box} book={book} onAsk={onAsk} />}
        </Leaving>
      </div>
      {hasNoData(box) ? (
        <Notice tone="danger" data-issue="block">
          {text.noData}
        </Notice>
      ) : null}
    </>
  );
}

/** Brings the last row of a list into view while the row rolls open. The user's own scrolling ends it. */
function follow(list: HTMLElement) {
  const row = list.lastElementChild as HTMLElement | null;
  const until = performance.now() + FOLLOW_TIME;
  let frame = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
    list.removeEventListener("wheel", stop);
    list.removeEventListener("pointerdown", stop);
  };
  const step = () => {
    if (!row || performance.now() > until) return stop();
    const left = Math.min(row.offsetTop, list.scrollHeight - list.clientHeight) - list.scrollTop;
    // A part of the way in each frame, whole pixels at least, so it slows down as it arrives.
    list.scrollTop += isStill() ? left : Math.sign(left) * Math.ceil(Math.abs(left) / 5);
    frame = requestAnimationFrame(step);
  };
  list.addEventListener("wheel", stop, { passive: true });
  list.addEventListener("pointerdown", stop);
  frame = requestAnimationFrame(step);
  return stop;
}

/** Adds workbooks to the box. It offers those that only other boxes have. */
function AddWorkbook({ box, onSkip }: { box: Box; onSkip: (text: string) => void }) {
  const text = useWords().create;
  const draft = useDraft();
  const { files } = useServices();
  const boxes = useDraftState((state) => state.draft.boxes);
  const known = box.books.map((book) => book.path);
  const loaded: string[] = [];
  for (const { path } of boxes.flatMap((other) => other.books))
    if (![...known, ...loaded].some((other) => draft.samePath(other, path))) loaded.push(path);

  const add = (added: string[]) => {
    const skipped = addBooks(draft, box.id, added);
    onSkip(skipped ? text.skippedKnown(skipped) : "");
  };
  const browse = async () => {
    const picked = await files.pick({
      title: text.pickTitle,
      kind: text.pickKind,
      extensions: EXTENSIONS.workbook,
      many: true,
    });
    if (picked.length) add(picked);
  };

  return (
    <Frozen>
      <FileMenu label={text.add} loaded={loaded} onChoose={(path) => add([path])} onBrowse={() => void browse()} />
    </Frozen>
  );
}
