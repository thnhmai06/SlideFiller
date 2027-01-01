/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: workbook-card.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Fold } from "@/components/ui/fold";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import type { Words } from "@/i18n/en";
import { problemText } from "@/i18n/problem-text";
import { nameKey } from "@/lib/names";
import { EXTENSIONS, fileName, folderOf } from "@/lib/paths";
import { useServices, useWords } from "@/services/services";
import type { Ask } from "./box-card";
import { openBook, openedBook, useView } from "./create-view";
import { type Book, type Box, countRows, hasChoices, isLocked, isOpen, isUnread, twinNames } from "./draft";
import { useDraft, useDraftState, useLocked } from "./draft-context";
import { Frozen } from "./frozen";
import { PathField } from "./path-field";
import { SheetList } from "./sheet-list";

const twins = new WeakMap<Box[], Set<string>>();
/** The file names that more than one workbook path has, found once for all cards. */
export function bookTwins(boxes: Box[]) {
  let found = twins.get(boxes);
  if (!found) {
    found = twinNames(boxes.flatMap((box) => box.books.map((book) => book.path)));
    twins.set(boxes, found);
  }
  return found;
}

const unreadText = (words: Words, { problem }: Book) => {
  const { failed } = words.create.book;
  if (!problem || problem.type === "Workbook.NotFound") return failed.missing;
  if (problem.type === "Workbook.Locked") return failed.busy;
  return problem.type === "Workbook.Corrupt" ? failed.corrupt : problemText(words, problem);
};

/** What stands in the way of a workbook that was not read, as heads say it. */
export function problemLabel(words: Words, book: Book) {
  const text = words.create.book;
  if (isLocked(book)) return text.needsPassword;
  return book.problem?.type === "Workbook.NotFound" ? text.notFound : text.unread;
}

function LockPanel({ book }: { book: Book }) {
  const words = useWords();
  const draft = useDraft();
  const text = words.create.lock;
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  const [failed, setFailed] = useState<"wrong" | "lost" | null>(null);
  return (
    <Frozen>
      <form
        className="kit-lock"
        data-issue="block"
        onSubmit={(event) => {
          event.preventDefault();
          setFailed(null);
          void draft.unlock(book.path, password).then((done) => setFailed(done === "opened" ? null : done));
        }}
      >
        <strong>{text.title}</strong>
        <span className="small muted">{text.text}</span>
        <div className="kit-lock__row">
          <span className="kit-pw">
            <Input
              type={shown ? "text" : "password"}
              autoComplete="off"
              aria-label={text.label}
              placeholder={text.placeholder}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setFailed(null);
              }}
            />
            <button
              type="button"
              className="kit-pw__btn"
              aria-label={shown ? text.hide : text.show}
              title={shown ? text.hide : text.show}
              aria-pressed={shown}
              onClick={() => setShown(!shown)}
            >
              <Icon name={shown ? "eye-off" : "eye"} size={16} />
            </button>
          </span>
          <Button type="submit" variant="primary" disabled={!password}>
            {text.unlock}
          </Button>
        </div>
        {failed ? (
          <span className="small kit-issues" role="alert">
            {text[failed]}
          </span>
        ) : null}
      </form>
    </Frozen>
  );
}

/** The focus goes to the workbook that takes the place of a removed one, else to the one above, else to "Add". One that a
 * search hides cannot take it. */
function focusNear(box: string, path: string | undefined) {
  setTimeout(() => {
    const inside = `[data-box="${box}"]`;
    const near = path
      ? document.querySelector<HTMLElement>(
          `${inside} .kit-leaving:not([hidden]) > [data-book="${CSS.escape(path)}"] .kit-destroy`,
        )
      : null;
    (near ?? document.querySelector<HTMLElement>(`${inside} .kit-addfile > .sg-btn`))?.focus({ preventScroll: true });
  });
}

type Props = { box: Box; book: Book; onAsk: (ask: Ask) => void };

/** One workbook of a box: its file and its worksheets. */
export function WorkbookCard({ box, book, onAsk }: Props) {
  const words = useWords();
  const text = words.create.book;
  const { files } = useServices();
  const draft = useDraft();
  const { path } = book;
  const twin = useDraftState((state) => bookTwins(state.draft.boxes).has(nameKey(fileName(path))));
  const [taken, setTaken] = useState<string | null>(null);
  const open = useView((view) => openedBook(view, box) === path);
  const locked = isLocked(book);
  const frozen = useLocked();
  const unread = isUnread(book);
  const name = fileName(path);

  const remove = () => {
    const away = () => {
      const at = box.books.indexOf(book);
      const near = box.books[at + 1] ?? box.books[at - 1];
      draft.removeBook(box.id, path);
      focusNear(box.id, near?.path);
    };
    if (!hasChoices(book)) return away();
    const ask = words.create.remove;
    onAsk({
      title: ask.title,
      confirm: ask.confirm,
      icon: "delete",
      body: (
        <>
          <p>{ask.text(name)}</p>
          <p>{ask.loses}</p>
        </>
      ),
      onConfirm: away,
    });
  };

  /* Another file starts over, so it asks first when there is something to lose. `false`: it was not taken. */
  const replace = (next: string) => {
    setTaken(null);
    if (draft.samePath(next, path)) return true;
    if (box.books.some((other) => other !== book && draft.samePath(other.path, next))) {
      setTaken(fileName(next));
      return false;
    }
    const swap = () => {
      draft.replaceBook(box.id, path, next);
      openBook(draft, box.id, next);
    };
    if (!hasChoices(book)) {
      swap();
      return true;
    }
    const ask = words.create.replace;
    onAsk({
      title: ask.title,
      confirm: ask.confirm,
      icon: "arrow-swap",
      body: (
        <>
          <p>{ask.text(name, fileName(next))}</p>
          <p>{ask.loses}</p>
        </>
      ),
      onConfirm: swap,
    });
    return false;
  };
  const pickOther = async () => {
    const [next] = await files.pick({
      title: words.create.pickTitle,
      kind: words.create.pickKind,
      extensions: EXTENSIONS.workbook,
    });
    if (next) replace(next);
  };

  const chosen = book.sheets.filter((sheet) => sheet.included);
  return (
    <Fold
      reveal
      className="kit-book"
      aria-label={name}
      data-book={path}
      open={open}
      onToggle={() => openBook(draft, box.id, open ? null : path)}
      title={
        <span className="mono" title={path}>
          <strong>{name}</strong>
          {twin ? <span className="kit-twin small muted">{folderOf(path)}</span> : null}
        </span>
      }
      summary={
        book.reading ? (
          text.reading
        ) : !isOpen(book) ? (
          <strong className="kit-issues">
            <Icon name="error-circle" size={14} filled /> {problemLabel(words, book)}
          </strong>
        ) : (
          words.create.dataSummary(
            chosen.length,
            book.sheets.length,
            chosen.reduce((sum, sheet) => sum + countRows(sheet), 0),
          )
        )
      }
      actions={
        <IconButton
          className="kit-destroy kit-destroy--head"
          size={32}
          label={text.remove(name)}
          disabled={frozen}
          onClick={remove}
        >
          <Icon name="delete" size={16} />
        </IconButton>
      }
    >
      <div className="kit-pathrow">
        <strong className="kit-sec">{text.path}</strong>
        <Icon name="workbook" size={16} />
        <PathField path={path} kind="workbook" label={text.path} onSettle={replace} onPick={() => void pickOther()}>
          <IconButton size={32} label={text.openFile} disabled={unread} onClick={() => void files.open(path)}>
            <Icon name="open" size={16} />
          </IconButton>
          <IconButton size={32} label={text.openFolder} onClick={() => void files.reveal(path)}>
            <Icon name="folder-open" size={16} />
          </IconButton>
        </PathField>
      </div>
      {taken ? <Notice tone="danger">{text.taken(taken)}</Notice> : null}
      {unread && !book.reading ? (
        <div className="kit-unread" data-issue="block">
          <Notice tone="danger">{unreadText(words, book)}</Notice>
          <Button className="sg-btn--sm" disabled={frozen} onClick={() => void draft.readBook(path)}>
            <Icon name="arrow-reset" size={14} />
            <span>{text.retry}</span>
          </Button>
        </div>
      ) : null}
      {book.reading ? (
        <div className="kit-reading" aria-busy="true">
          <Skeleton height={44} radius="var(--radius-input)" />
          <span className="small muted" role="status">
            {text.readingLong}
          </span>
        </div>
      ) : unread ? null : locked ? (
        <LockPanel book={book} />
      ) : (
        <SheetList box={box} book={book} />
      )}
    </Fold>
  );
}
