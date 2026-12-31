/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: template-item.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { memo } from "react";
import type { Name, Template } from "@/daemon/contract";
import { problemText } from "@/i18n/problem-text";
import { formatNumber } from "@/lib/format";
import { fileName, folderOf } from "@/lib/paths";
import { useServices, useWords } from "@/services/services";
import { BookItem } from "./book-item";
import { OpenMessage, type Reorder, RunFold, splitKeys, useOpen, useRowParts } from "./row-parts";
import { useFrame } from "./run-dialogs";
import { RowLog } from "./run-logs";
import { FileButton, Info, RunRow } from "./run-row";
import { bookMove, groupOf, hasEnded, isFinding, isOver, sharedError } from "./runs";
import { openKey, useRuns, useRunsView } from "./runs-view";
import { useGlide } from "./use-glide";
import { useMany } from "./use-many";
import { useReorder } from "./use-reorder";

export type TemplateItemProps = {
  run: Name;
  /** The run has ended. */
  over: boolean;
  template: Template;
  /** The keys of the worksheets of the run that are out of sight, joined by tabs. */
  hidden: string;
  /** Another template of the run is in a file of the same name. */
  twin: boolean;
  draggable: boolean;
  dragging: boolean;
  reorder: Reorder;
};

export const TemplateItem = memo(function TemplateItem(props: TemplateItemProps) {
  const { run, over, template, hidden, twin, draggable, dragging, reorder } = props;
  const { name, path } = template;
  const words = useWords();
  const view = useRunsView();
  const { mirror } = useServices();
  const { tab, jump } = useFrame();
  const open = useRuns((now) => now.open[openKey.template(run)] === name);
  const finding = useRuns((now) => isFinding(now.find[tab]));
  const choosing = useRuns((now) => now.chosen[tab] !== null);
  const { books, sheets } = groupOf(run, template);
  const out = splitKeys(hidden);
  const visible = out.size ? sheets.filter((sheet) => !out.has(sheet.key)) : sheets;
  const shown = books.filter((book) => book.sheets.some(({ key }) => !out.has(key)));
  const files = useOpen();
  const what = words.runs.item.template(name);
  const parts = useRowParts({ run, over, sheets, visible, what });
  const reason = sharedError(sheets);
  const names = template.workbooks.map((workbook) => fileName(workbook.path).toLowerCase());

  const canDrag = tab === "progress" && !finding && !choosing;
  const movable = canDrag ? shown.filter((book) => !book.sheets.every(hasEnded)).map((book) => book.name) : [];
  const handles = useReorder(movable, (moved, before) => {
    const now = mirror.getState().runs?.find((item) => item.name === run);
    if (now) view.moveSheets(run, bookMove(now, name, moved, before));
  });
  const list = useGlide<HTMLDivElement>(!finding);
  const many = useMany(list, open ? shown.length : 0);

  const slide = words.runs.row.slide(formatNumber(template.slide));
  // Its presentations are in {saveFolder}/{template}/{workbook}.
  const folder = sheets[0] ? folderOf(folderOf(sheets[0].presentation)) : null;
  return (
    <RunFold
      open={open}
      draggable={draggable}
      dragging={dragging}
      gone={parts.gone}
      head={(ref) => (
        <>
          <RunRow
            {...parts.row}
            level={1}
            refBox={ref}
            icon="slide"
            name={name}
            mono
            tip={path}
            open={open}
            after={
              <span className="kit-run__where small muted" title={path}>
                {twin ? `${folderOf(path).split(/[\\/]/).slice(-2).join("/")} · ${slide}` : slide}
              </span>
            }
            onToggle={() => view.openIn(openKey.template(run), open ? null : name)}
            grab={draggable ? (event) => reorder.grab(name, event) : undefined}
            onStep={draggable ? (by, at) => reorder.step(name, by, at) : undefined}
            files={
              <>
                {folder && sheets.every(hasEnded) ? (
                  <FileButton
                    icon="folder-open"
                    off={parts.gone}
                    label={words.runs.item.openFolderOf(folder)}
                    onClick={() => files.folder(folder)}
                  />
                ) : null}
                <FileButton
                  icon="open"
                  off={parts.gone}
                  label={words.runs.item.openFile(fileName(path))}
                  onClick={() => files.presentation(path)}
                />
              </>
            }
            info={
              <Info
                warns={template.warnings}
                errors={parts.failed}
                inside={parts.failed > 0 && parts.state !== "Failed"}
                reason={reason ? problemText(words, reason) : null}
                onJump={(level, back) => jump(`${run}\n${name}`, run, sheets, level, back)}
              >
                {parts.status}
              </Info>
            }
          />
          <OpenMessage message={files.message} />
        </>
      )}
    >
      <RowLog
        id={`${run}\n${name}`}
        lines={(state) => state.logs[run]?.templates[name]}
        name={name}
        live={!sheets.every(isOver)}
        rows={10}
        compact
      />
      <div ref={list} data-draglist="" data-holds={2} {...many}>
        {shown.map((book) => {
          const workbook = template.workbooks.find((item) => item.name === book.name);
          const file = fileName(book.path).toLowerCase();
          return workbook ? (
            <BookItem
              key={book.name}
              run={run}
              over={over}
              template={name}
              workbook={workbook}
              order={book.sheets.map((sheet) => sheet.name).join("\t")}
              hidden={hidden}
              twin={names.filter((other) => other === file).length > 1}
              draggable={movable.includes(book.name)}
              dragging={handles.dragged === book.name}
              reorder={handles.reorder}
            />
          ) : null;
        })}
      </div>
    </RunFold>
  );
});
