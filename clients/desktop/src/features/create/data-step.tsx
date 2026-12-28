import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { Button } from "@/components/ui/button";
import { fuzzySearch } from "@/components/ui/fuzzy-search";
import { Icon } from "@/components/ui/icon";
import { Leaving } from "@/components/ui/leaving";
import { isStill } from "@/components/ui/motion";
import { Notice } from "@/components/ui/notice";
import { SearchField } from "@/components/ui/search-field";
import { nameKey } from "@/lib/names";
import { EXTENSIONS, fileName, folderOf } from "@/lib/paths";
import { useServices, useWords } from "@/services/services";
import type { Ask } from "./box-card";
import { hasNoData } from "./checks";
import { addBooks, findBooks, useView } from "./create-view";
import type { Box } from "./draft";
import { useDraft, useDraftState } from "./draft-context";
import { bookTwins, WorkbookCard } from "./workbook-card";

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

/**
 * Adds workbooks to the box. It offers those that other boxes have loaded, and a file dialog; with none loaded it opens
 * the dialog at once.
 */
function AddWorkbook({ box, onSkip }: { box: Box; onSkip: (text: string) => void }) {
  const words = useWords();
  const text = words.create;
  const draft = useDraft();
  const { files } = useServices();
  const loaded = useDraftState(
    useShallow((state) => {
      const paths: string[] = [];
      const known = box.books.map((book) => book.path);
      for (const { path } of state.draft.boxes.flatMap((other) => other.books)) {
        if (known.some((other) => draft.samePath(other, path))) continue;
        known.push(path);
        paths.push(path);
      }
      return paths;
    }),
  );
  const twins = useDraftState((state) => bookTwins(state.draft.boxes));
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = () => root.current?.querySelector<HTMLElement>(":scope > .sg-btn");
  const items = () => [...(root.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
  const shown = open && loaded.length > 0;
  useEffect(() => {
    if (shown) root.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }, [shown]);

  const close = () => {
    setOpen(false);
    button()?.focus();
  };
  const add = (paths: string[]) => {
    const { known, wrong } = addBooks(draft, box.id, paths);
    onSkip(
      [wrong.length ? text.skippedNoBook(wrong.length, wrong.map(fileName)) : "", known ? text.skippedKnown(known) : ""]
        .filter(Boolean)
        .join(" "),
    );
  };
  const pick = async () => {
    const paths = await files.pick({
      title: text.pickTitle,
      kind: text.pickKind,
      extensions: EXTENSIONS.workbook,
      many: true,
    });
    if (paths.length) add(paths);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (!shown) {
      if (event.key === "ArrowDown" && loaded.length) {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }
    const all = items();
    const at = all.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1 + all.length, Home: 0, End: all.length - 1 }[event.key];
    if (event.key === "Escape") close();
    else if (to !== undefined) all[to % all.length]?.focus();
    else return;
    event.preventDefault();
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the keys come from the button and the items inside.
    <div
      ref={root}
      className="sg-dropdown kit-addbook"
      onKeyDown={onKeyDown}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <Button
        variant="primary"
        aria-haspopup={loaded.length ? "menu" : undefined}
        aria-expanded={loaded.length ? shown : undefined}
        onClick={() => (loaded.length ? setOpen(!open) : void pick())}
      >
        <Icon name="add" size={16} />
        <span>{text.add}</span>
        {loaded.length ? <Icon name="chevron-down" size={16} /> : null}
      </Button>
      {shown ? (
        <div className="sg-dropdown__menu" role="menu" aria-label={text.add}>
          {loaded.map((path) => (
            <button
              key={path}
              type="button"
              role="menuitem"
              tabIndex={-1}
              className="sg-dropdown__opt"
              title={path}
              onClick={() => {
                close();
                add([path]);
              }}
            >
              <span className="mono">{fileName(path)}</span>
              {twins.has(nameKey(fileName(path))) ? (
                <span className="kit-twin small muted">{folderOf(path)}</span>
              ) : null}
              <span className="kit-addbook__mark small muted">{text.loaded}</span>
            </button>
          ))}
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            className="sg-dropdown__opt"
            onClick={() => {
              close();
              void pick();
            }}
          >
            {text.otherFile}
          </button>
        </div>
      ) : null}
    </div>
  );
}
