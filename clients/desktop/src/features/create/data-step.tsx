import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Notice } from "@/components/ui/notice";
import { nameKey } from "@/lib/names";
import { EXTENSIONS, fileName, folderOf } from "@/lib/paths";
import { useServices, useWords } from "@/services/services";
import type { Ask } from "./box-card";
import { hasNoData } from "./checks";
import type { Box } from "./draft";
import { useDraft, useDraftState } from "./draft-context";
import { bookTwins, WorkbookCard } from "./workbook-card";

const NOTICE_TIME = 5000;

/** Step 2: the workbooks of the box, each with its worksheets. */
export function DataStep({ box, onAsk }: { box: Box; onAsk: (ask: Ask) => void }) {
  const words = useWords();
  const [note, setNote] = useState<{ text: string } | null>(null);
  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(null), NOTICE_TIME);
    return () => clearTimeout(timer);
  }, [note]);

  return (
    <>
      <AddWorkbook box={box} onSkip={(text) => setNote(text ? { text } : null)} />
      {note ? <Notice tone="info">{note.text}</Notice> : null}
      {box.books.map((book) => (
        <WorkbookCard key={book.path} box={box} book={book} onAsk={onAsk} />
      ))}
      {hasNoData(box) ? (
        <Notice tone="danger" data-issue="block">
          {words.create.data.noData}
        </Notice>
      ) : null}
    </>
  );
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
    const { known } = draft.addBooks(box.id, paths);
    onSkip(known ? text.skippedKnown(known) : "");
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
