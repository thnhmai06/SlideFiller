/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: box-card.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { memo, type ReactNode } from "react";
import { Fold } from "@/components/ui/fold";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { Why } from "@/components/ui/why";
import { formatCount } from "@/lib/format";
import { nameKey } from "@/lib/names";
import { fileName, folderOf } from "@/lib/paths";
import { useServices, useWords } from "@/services/services";
import { countBox, countStep, type Entry, type Level, type Step } from "./checks";
import { firstStep, useView, viewOf } from "./create-view";
import { DataStep } from "./data-step";
import {
  type Box,
  countRows,
  countSlides,
  hasSettings,
  isOpen,
  isReading,
  madeSheets,
  sheetsOf,
  twinNames,
  usable,
} from "./draft";
import { useBox, useDraft, useDraftState, useEntries, useLocked } from "./draft-context";
import { repeatedBoxes } from "./draft-store";
import { PictureStep, pictureSummary } from "./picture-step";
import { PreflightStep } from "./preflight-step";
import { boxName, TemplateStep, templateSummary } from "./template-step";
import { TextStep, textSummary } from "./text-step";
import { problemLabel } from "./workbook-card";

/** What is asked before something is lost. */
export type Ask = {
  title: string;
  confirm: string;
  icon: "delete" | "arrow-swap" | "warning" | "copy";
  body: ReactNode;
  onConfirm: () => void;
  onCancel?: () => void;
};

const twins = new WeakMap<Box[], Set<string>>();
/** The file names that more than one template path has, found once for all cards. */
export function templateTwins(boxes: Box[]) {
  let found = twins.get(boxes);
  if (!found) {
    found = twinNames(boxes.map((box) => box.template.path));
    twins.set(boxes, found);
  }
  return found;
}

function Count({ level, count }: { level: Level; count: number }) {
  const words = useWords();
  const text = level === "block" ? words.create.problemsCount(count) : words.create.warnings(count);
  return (
    <Why
      level={level}
      title={words.create.level[level]}
      text={words.create.means[level]}
      className={level === "block" ? "kit-issues" : "kit-warns"}
    >
      <Icon name={level === "block" ? "error-circle" : "warning"} size={14} filled title={text} />{" "}
      <span aria-hidden="true">{formatCount(count)}</span>
    </Why>
  );
}

/** The focus goes to the box that takes the place of a removed one, else to the one above, else to "Add". */
function focusNear(id: string | undefined) {
  setTimeout(() => {
    const near = id ? `[data-box="${id}"] .sg-disc__btn` : ".kit-books .sg-drop button";
    document.querySelector<HTMLElement>(near)?.focus({ preventScroll: true });
  });
}

type CardProps = { id: string; onAsk: (ask: Ask) => void; onCopy: (id: string) => void };

/** One template slide of the run, its data and its five steps. */
export const BoxCard = memo(function BoxCard(props: CardProps) {
  const box = useBox(props.id);
  return box ? <Card {...props} box={box} /> : null;
});

function Card({ box, onAsk, onCopy }: CardProps & { box: Box }) {
  const words = useWords();
  const text = words.create.box;
  const { machine } = useServices();
  const draft = useDraft();
  const { id, template } = box;
  const { path } = template;
  const open = useView((view) => view.open === id);
  const current = useView((view) => view.steps[id]) ?? firstStep(box);
  const entries = useEntries(id);
  const twin = useDraftState((state) => templateTwins(state.draft.boxes).has(nameKey(fileName(path))));
  const alone = useDraftState((state) => state.draft.boxes.length < 2);
  const repeated = useDraftState((state) => repeatedBoxes(state, machine.os).has(id));

  const view = viewOf(draft);
  const locked = useLocked();
  const blocks = countBox(box, entries, "block") + (repeated ? 1 : 0);
  const warnings = countBox(box, entries, "warn");
  const name = boxName(box, words);

  const remove = () => {
    const away = () => {
      const list = draft.store.getState().draft.boxes;
      const at = list.findIndex((other) => other.id === id);
      const near = list[at + 1] ?? list[at - 1];
      draft.removeBox(id);
      focusNear(near?.id);
    };
    if (!hasSettings(box)) return away();
    onAsk({
      title: text.removeTitle,
      confirm: text.removeConfirm,
      icon: "delete",
      body: (
        <>
          <p>{text.removeText(name)}</p>
          <p>{text.loses}</p>
        </>
      ),
      onConfirm: away,
    });
  };

  const slides = countSlides(box);
  const failed = box.books.find((book) => !book.reading && !isOpen(book));
  const summary = isReading(box) ? (
    words.create.book.reading
  ) : failed ? (
    <strong className="kit-issues">
      <Icon name="error-circle" size={14} filled /> {problemLabel(words, failed)}
    </strong>
  ) : (
    <>
      {words.create.book.summary(madeSheets(box).length, slides)}
      {warnings ? (
        <>
          {" · "}
          <Count level="warn" count={warnings} />
        </>
      ) : null}
      {blocks ? (
        <>
          {" · "}
          <Count level="block" count={blocks} />
        </>
      ) : null}
    </>
  );

  return (
    <Fold
      reveal
      className="kit-box"
      title={
        <span className="mono" title={path}>
          <strong>{name}</strong>
          {twin ? <span className="kit-twin small muted">{folderOf(path)}</span> : null}
        </span>
      }
      open={open}
      onToggle={() => view.setState(({ steps }) => ({ open: open ? null : id, steps: { ...steps, [id]: current } }))}
      summary={summary}
      tone={blocks ? "error" : undefined}
      actions={
        <>
          <IconButton
            size={32}
            label={text.copy}
            disabled={locked || alone || !usable(box) || !hasSettings(box)}
            onClick={() => onCopy(id)}
          >
            <Icon name="copy" size={16} />
          </IconButton>
          <IconButton
            className="kit-destroy kit-destroy--head"
            size={32}
            label={text.remove(name)}
            disabled={locked}
            onClick={remove}
          >
            <Icon name="delete" size={16} />
          </IconButton>
        </>
      }
    >
      <Steps box={box} entries={entries} current={current} repeated={repeated} onAsk={onAsk} />
    </Fold>
  );
}

type StepsProps = { box: Box; entries: Entry[]; current: Step | 0; repeated: boolean; onAsk: (ask: Ask) => void };

function Steps({ box, entries, current, repeated, onAsk }: StepsProps) {
  const words = useWords();
  const view = viewOf(useDraft());
  const slides = countSlides(box);
  const sheets = sheetsOf(box);
  const chosen = sheets.filter((sheet) => sheet.included);
  const rows = chosen.reduce((sum, sheet) => sum + countRows(sheet), 0);
  const titles = words.create.steps;
  const step = (n: Step, title: string, summary: string, body: ReactNode) => {
    const block = countStep(box, entries, n, "block") + (n === 1 && repeated ? 1 : 0);
    const warn = countStep(box, entries, n, "warn");
    return (
      <Fold
        reveal
        badge={n}
        title={title}
        tone={block ? "error" : undefined}
        summary={
          <>
            {summary}
            {warn ? (
              <>
                {summary ? " · " : ""}
                <Count level="warn" count={warn} />
              </>
            ) : null}
            {block ? (
              <>
                {summary || warn ? " · " : ""}
                <Count level="block" count={block} />
              </>
            ) : null}
          </>
        }
        open={current === n}
        onToggle={() => view.setState(({ steps }) => ({ steps: { ...steps, [box.id]: current === n ? 0 : n } }))}
      >
        {body}
      </Fold>
    );
  };
  return (
    <div className="kit-steps">
      {step(1, titles.template, templateSummary(box, words), <TemplateStep box={box} />)}
      {step(
        2,
        titles.data,
        words.create.dataSummary(chosen.length, sheets.length, rows),
        <DataStep box={box} onAsk={onAsk} />,
      )}
      {step(3, titles.texts, textSummary(box, words), <TextStep box={box} />)}
      {step(4, titles.pictures, pictureSummary(box, words), <PictureStep box={box} />)}
      {step(5, titles.output, words.create.book.summary(madeSheets(box).length, slides), <PreflightStep box={box} />)}
    </div>
  );
}
