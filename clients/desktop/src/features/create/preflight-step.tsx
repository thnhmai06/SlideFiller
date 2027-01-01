/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: preflight-step.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { Fragment, type ReactNode, useLayoutEffect, useRef } from "react";
import { Notice } from "@/components/ui/notice";
import { pointAtRow } from "@/components/ui/point-at";
import { PreflightItem } from "@/components/ui/preflight-item";
import { Sentence } from "@/components/ui/sentence";
import type { Problem } from "@/daemon/contract";
import { problemText } from "@/i18n/problem-text";
import { fileName } from "@/lib/paths";
import { unfinished } from "@/services/navigation";
import { useServices, useWords } from "@/services/services";
import { type Entry, entryIssue, hasNoRule } from "./checks";
import { findBooks, openBook, viewOf } from "./create-view";
import { type Box, countRows } from "./draft";
import { useDraft, useEntries } from "./draft-context";
import type { DraftStore } from "./draft-store";

/** As many files as are in view; the rest is a scroll away. */
const IN_VIEW = 8;

/** What rolls open on the way to a worksheet. */
const ROLLING = [".kit-book > .sg-disc__body", ".kit-steps > .sg-disc > .sg-disc__body"];

/** Opens step 2 at a worksheet, once that step and the workbook have rolled open. */
function showSheet(draft: DraftStore, box: string, { book, sheet }: Entry) {
  findBooks(draft, box, "");
  openBook(draft, box, book);
  viewOf(draft).setState(({ steps }) => ({ steps: { ...steps, [box]: 2 } }));
  requestAnimationFrame(() => {
    const at = `[data-box="${box}"] [data-book="${CSS.escape(book)}"] [data-sheet="${CSS.escape(sheet)}"]`;
    const find = () => document.querySelector<HTMLElement>(at);
    const rolls = ROLLING.flatMap((body) => find()?.closest(body)?.getAnimations() ?? []);
    void Promise.allSettled(rolls.map((roll) => roll.finished)).then(() => setTimeout(() => pointAtRow(find), 50));
  });
}

/** Step 5: the presentations the run would make of this box. */
export function PreflightStep({ box }: { box: Box }) {
  const words = useWords();
  const text = words.create.output;
  const draft = useDraft();
  const { mirror, navigation } = useServices();
  const entries = useEntries(box.id);
  const list = useRef<HTMLDivElement>(null);

  // Rows differ in height, so the first one out of view is measured.
  useLayoutEffect(() => {
    const element = list.current;
    if (!element) return;
    // The names of the workbooks lie between the files.
    const items = element.querySelectorAll<HTMLElement>(":scope > .sg-preflight");
    const [first] = items;
    const next = items[IN_VIEW];
    const gap = Number.parseFloat(getComputedStyle(element).rowGap) || 0;
    element.style.maxHeight = first && next ? `${next.offsetTop - first.offsetTop - gap}px` : "";
  });

  if (hasNoRule(box))
    return (
      <Notice tone="danger" data-issue="block">
        <Sentence text={text.noRule} />
      </Notice>
    );
  if (!entries.length) return <p className="small muted">{text.none}</p>;

  const goRun = (path: string) => {
    // A run that is over can have made the same file before.
    const runs = (mirror.getState().runs ?? []).toSorted((a, b) => Number(unfinished(b)) - Number(unfinished(a)));
    for (const run of runs) {
      for (const [template, workbook] of run.templates.flatMap((t) => t.workbooks.map((w) => [t.name, w] as const))) {
        const sheet = workbook.worksheets.find((other) => draft.samePath(other.presentation, path));
        if (!sheet) continue;
        navigation.setState({
          tab: unfinished(run) ? "progress" : "results",
          target: { run: run.name, template, workbook: workbook.name, worksheet: sheet.name },
        });
        return;
      }
    }
  };
  const hint = (problem: Problem | "tooLong"): ReactNode => {
    const { hints } = text;
    if (problem === "tooLong") return hints.tooLong;
    if (problem.type === "Workbook.NotFound") return hints.workbookNotFound;
    if (problem.type === "Template.NotFound") return hints.templateNotFound;
    if (problem.type === "Presentation.OverwritesInput") return hints.overwritesInput;
    if (problem.type === "Presentation.WillOverwrite") return hints.willOverwrite;
    if (problem.type !== "Presentation.UsedByAnotherRun") return null;
    return (
      <span>
        <button type="button" className="kit-sheetgo" title={text.goRunTip} onClick={() => goRun(problem.path)}>
          {text.goRun}
        </button>
        {hints.usedByRun}
      </span>
    );
  };
  const item = (entry: Entry) => {
    const issue = entryIssue(entry);
    const level = issue?.level ?? "ok";
    const sheet = box.books
      .find((book) => book.path === entry.book)
      ?.sheets.find((other) => other.name === entry.sheet);
    return (
      <PreflightItem
        key={entry.result.presentation}
        level={level}
        levelLabel={words.create.level[level]}
        path={entry.result.presentation}
        problem={!issue ? undefined : issue.problem === "tooLong" ? text.tooLong : problemText(words, issue.problem)}
        hint={issue ? hint(issue.problem) : null}
        source={
          <>
            {text.from}{" "}
            <button
              type="button"
              className="kit-sheetgo mono"
              title={text.goSheet}
              onClick={() => showSheet(draft, box.id, entry)}
            >
              {entry.sheet}
            </button>
          </>
        }
        aside={sheet ? words.create.footer.slides(countRows(sheet)) : null}
        data-issue={issue?.level}
      />
    );
  };

  return (
    <div className="kit-filelist">
      <strong className="kit-sec">{text.head(entries.length)}</strong>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region must be reachable by keyboard. */}
      {/* biome-ignore lint/a11y/useSemanticElements: a list of its own items is not a form group. */}
      <div className="kit-preflight" ref={list} tabIndex={0} role="group" aria-label={text.list}>
        {box.books.length < 2
          ? entries.map(item)
          : box.books.map(({ path }) => {
              const made = entries.filter((entry) => entry.book === path);
              return made.length ? (
                <Fragment key={path}>
                  <strong className="kit-preflight__book small mono" title={path}>
                    {fileName(path)}
                  </strong>
                  {made.map(item)}
                </Fragment>
              ) : null;
            })}
      </div>
    </div>
  );
}
