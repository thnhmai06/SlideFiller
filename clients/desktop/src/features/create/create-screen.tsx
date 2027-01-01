/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: create-screen.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { AtRoot } from "@/components/ui/at-root";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DropZone } from "@/components/ui/drop-zone";
import { fuzzySearch } from "@/components/ui/fuzzy-search";
import { Icon } from "@/components/ui/icon";
import { Leaving } from "@/components/ui/leaving";
import { Notice } from "@/components/ui/notice";
import { PageHead } from "@/components/ui/page-head";
import { SearchField } from "@/components/ui/search-field";
import { Skeleton } from "@/components/ui/skeleton";
import { usePinned } from "@/components/ui/use-pinned";
import type { Problem } from "@/daemon/contract";
import { problemText } from "@/i18n/problem-text";
import { EXTENSIONS, fileName, isKind } from "@/lib/paths";
import { useMirror, useServices, useWords } from "@/services/services";
import { type Ask, BoxCard } from "./box-card";
import { CopyDialog } from "./copy-dialog";
import { addBooks, openBoxes, viewOf } from "./create-view";
import { freeSlide } from "./draft";
import { useDraft, useDraftState } from "./draft-context";
import { FileMenu } from "./file-menu";
import { Frozen } from "./frozen";
import { RunFooter } from "./run-footer";
import { RunOptions } from "./run-options";
import { boxName } from "./template-step";

const NOTICE_TIME = 5000;

export function CreateScreen() {
  const words = useWords();
  const loading = useMirror((mirror) => mirror.runs === null);
  if (!loading) return <Screen />;
  return (
    <div className="kit-page">
      <PageHead icon="add" title={words.create.title} subtitle={words.create.subtitle} />
      <div className="kit-runlist" aria-busy="true" role="status" aria-label={words.common.loading}>
        {[0, 1, 2].map((row) => (
          <Skeleton key={row} height={54} radius="var(--radius-panel)" />
        ))}
      </div>
    </div>
  );
}

function Screen() {
  const words = useWords();
  const text = words.create;
  const draft = useDraft();
  const { files } = useServices();
  const [query, setQuery] = useState("");
  const [note, setNote] = useState<{ text: string } | null>(null);
  const [failed, setFailed] = useState<Problem | null>(null);
  const [copyFrom, setCopyFrom] = useState<string | null>(null);
  const [ask, setAsk] = useState<Ask | null>(null);
  /* Whether only the boxes go; `null` while it is not asked. */
  const [clearing, setClearing] = useState<boolean | null>(null);
  const [over, setOver] = useState(false);
  const ids = useDraftState(useShallow((state) => state.draft.boxes.map((box) => box.id)));
  const found = useDraftState(
    useShallow((state) => fuzzySearch(state.draft.boxes, query, (box) => boxName(box, words)).map((box) => box.id)),
  );
  const count = ids.length;

  /* A notice leaves by itself. There is only one; saying it again restarts its time. */
  const flash = (said: string) => setNote(said ? { text: said } : null);
  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(null), NOTICE_TIME);
    return () => clearTimeout(timer);
  }, [note]);

  /* A search never hides a box that was just added. */
  const before = useRef(count);
  useEffect(() => {
    if (count > before.current || !count) setQuery("");
    before.current = count;
  }, [count]);

  /* A template makes a box of its own; workbooks go into the box that is open. */
  const add = (paths: string[]) => {
    if (draft.store.getState().locked) return;
    const books = paths.filter((path) => isKind(path, "workbook"));
    const wrong = paths.filter((path) => !isKind(path, "workbook") && !isKind(path, "template"));
    const added: string[] = [];
    const full: string[] = [];
    for (const path of paths.filter((path) => isKind(path, "template"))) {
      const id = draft.addBox(path);
      if (id) added.push(id);
      else full.push(fileName(path));
    }
    openBoxes(draft, added);
    let known = 0;
    let homeless = false;
    if (books.length) {
      const view = viewOf(draft);
      const { open } = view.getState();
      const box = draft.store.getState().draft.boxes.find((other) => other.id === open);
      if (box) {
        known = addBooks(draft, box.id, books);
        view.setState(({ steps }) => ({ steps: { ...steps, [box.id]: 2 } }));
      } else homeless = true;
    }
    flash(
      [
        ...full.map(words.rules.template.full),
        homeless ? text.needBox : "",
        wrong.length ? text.skippedKind(wrong.length, wrong.map(fileName)) : "",
        known ? text.skippedKnown(known) : "",
      ]
        .filter(Boolean)
        .join(" "),
    );
  };
  const pick = async () => {
    const paths = await files.pick({
      title: text.pickTemplate,
      kind: words.rules.template.kind,
      extensions: EXTENSIONS.template,
      many: true,
    });
    if (paths.length) add(paths);
  };

  const dropped = useEffectEvent((paths: string[]) => add(paths));
  useEffect(
    () =>
      files.onDrop({
        over: () => setOver(!draft.store.getState().locked),
        left: () => setOver(false),
        dropped: (paths) => {
          setOver(false);
          dropped(paths);
        },
      }),
    [files, draft],
  );

  /* Files saved while the app was away are read again. */
  const look = useEffectEvent(() => {
    draft
      .refresh()
      .then(({ books, templates }) => {
        if (books || templates) flash(text.reread(books, templates));
      })
      .catch(() => {});
  });
  useEffect(() => {
    const listen = () => look();
    listen();
    window.addEventListener("focus", listen);
    return () => window.removeEventListener("focus", listen);
  }, []);

  /* A question left behind by leaving the screen is answered with no, or the start would wait for ever. */
  const answer = useRef<((yes: boolean) => void) | null>(null);
  useEffect(() => () => answer.current?.(false), []);
  const confirmReplace = (replaced: number) =>
    new Promise<boolean>((resolve) => {
      answer.current = resolve;
      setAsk({
        title: text.overwrite.title(replaced),
        confirm: text.overwrite.confirm,
        icon: "warning",
        body: <p>{text.overwrite.text}</p>,
        onConfirm: () => resolve(true),
        onCancel: () => resolve(false),
      });
    });

  const head = useRef<HTMLDivElement>(null);
  usePinned(head, count > 0);
  const onCopy = useCallback((id: string) => setCopyFrom(id), []);

  return (
    <div className="kit-createwrap">
      <div className="kit-page kit-create">
        <PageHead icon="add" title={text.title} subtitle={text.subtitle}>
          <Frozen>
            <Button className="sg-btn--sm kit-destroy" onClick={() => setClearing(false)}>
              <Icon name="delete" size={14} />
              <span>{text.clearAll}</span>
            </Button>
          </Frozen>
        </PageHead>
        <RunOptions />
        <div className="kit-books">
          {count ? (
            <div ref={head} className="kit-bookshead kit-run__pin">
              <strong className="kit-sec">{text.boxes(count)}</strong>
              <SearchField
                label={text.searchBoxes}
                clearLabel={words.common.clearSearch}
                value={query}
                onChange={setQuery}
              />
            </div>
          ) : null}
          {count && !found.length ? (
            <p className="small muted" role="status">
              {text.noBoxMatch}
            </p>
          ) : null}
          <Leaving items={ids.map((id) => ({ id }))} shown={new Set(found)}>
            {({ id }) => (
              <div data-box={id}>
                <BoxCard id={id} onAsk={setAsk} onCopy={onCopy} />
              </div>
            )}
          </Leaving>
          <DropZone
            className={over ? "is-over" : undefined}
            label={text.drop}
            hint={text.dropHint}
            action={
              <Frozen>
                <AddTemplate onChoose={(path) => add([path])} onBrowse={() => void pick()} />
              </Frozen>
            }
          />
          {note ? <Notice tone="info">{note.text}</Notice> : null}
          {failed ? <Notice tone="danger">{problemText(words, failed)}</Notice> : null}
        </div>
      </div>
      <RunFooter confirm={confirmReplace} onFail={setFailed} onJump={() => setQuery("")} />
      {copyFrom ? <CopyDialog from={copyFrom} asking={!!ask} onAsk={setAsk} onClose={() => setCopyFrom(null)} /> : null}
      {ask ? (
        <AtRoot>
          <ConfirmDialog
            title={ask.title}
            icon={<Icon name={ask.icon} size={20} />}
            closeLabel={words.common.close}
            cancelLabel={words.common.cancel}
            confirmLabel={ask.confirm}
            onConfirm={() => {
              setAsk(null);
              ask.onConfirm();
            }}
            onCancel={() => {
              setAsk(null);
              ask.onCancel?.();
            }}
          >
            {ask.body}
          </ConfirmDialog>
        </AtRoot>
      ) : null}
      {clearing !== null ? (
        <AtRoot>
          <ConfirmDialog
            title={clearing ? text.clear.titleBoxes : text.clear.title}
            icon={<Icon name="delete" size={20} />}
            closeLabel={words.common.close}
            cancelLabel={words.common.cancel}
            confirmLabel={clearing ? text.clear.confirmBoxes : text.clear.confirm}
            onConfirm={() => {
              draft.clear(clearing);
              setNote(null);
              setFailed(null);
              setClearing(null);
            }}
            onCancel={() => setClearing(null)}
          >
            <p>{clearing ? text.clear.textBoxes : text.clear.text}</p>
            <p>{text.clear.undone}</p>
            {count ? (
              <Checkbox checked={clearing} onChange={setClearing}>
                {text.clear.onlyBoxes}
              </Checkbox>
            ) : null}
          </ConfirmDialog>
        </AtRoot>
      ) : null}
    </div>
  );
}

/** Adds a template slide: from a file of the run that has a free slide, or from another file. */
function AddTemplate({ onChoose, onBrowse }: { onChoose: (path: string) => void; onBrowse: () => void }) {
  const text = useWords().create;
  const draft = useDraft();
  const boxes = useDraftState((state) => state.draft.boxes);
  const loaded: string[] = [];
  for (const { id, template } of boxes) {
    const { path, slide, file } = template;
    if (!file || loaded.some((other) => draft.samePath(other, path))) continue;
    if (freeSlide(file, new Set([...draft.takenSlides(id), slide]))) loaded.push(path);
  }
  return (
    <FileMenu className="kit-addfile--up" label={text.addBox} loaded={loaded} onChoose={onChoose} onBrowse={onBrowse} />
  );
}
