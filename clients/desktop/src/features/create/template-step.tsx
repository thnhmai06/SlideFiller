/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: template-step.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { Notice } from "@/components/ui/notice";
import type { Words } from "@/i18n/en";
import { problemText } from "@/i18n/problem-text";
import { EXTENSIONS, fileName, folderOf } from "@/lib/paths";
import { useServices, useWords } from "@/services/services";
import { type Box, fitRules, freeSlide, isEmpty, slideOf, usable } from "./draft";
import { useDraft, useDraftState, useLocked } from "./draft-context";
import { repeatedBoxes } from "./draft-store";
import { PathField } from "./path-field";
import { SlidePicker } from "./slide-picker";

/** What the head of a box says, and what the search for boxes goes by. */
export const boxName = ({ template: { path, slide } }: Box, words: Words) =>
  slide ? words.rules.template.summary(fileName(path), slide) : fileName(path);

/** What the head of the step says while it is closed. */
export function templateSummary(box: Box, words: Words): string {
  const name = fileName(box.template.path);
  return usable(box) && slideOf(box) ? words.rules.template.summary(name, box.template.slide) : name;
}

/** Step 1: the template file and the slide of this box. */
export function TemplateStep({ box }: { box: Box }) {
  const all = useWords();
  const words = all.rules.template;
  const { files, machine } = useServices();
  const draft = useDraft();
  const { path, slide, file } = box.template;
  const locked = useLocked();
  const taken = useDraftState(useShallow(() => [...draft.takenSlides(box.id)]));
  const repeated = useDraftState((state) => repeatedBoxes(state, machine.os).has(box.id));
  /* The file that was refused because other boxes have all its slides. */
  const [refused, setRefused] = useState<string | null>(null);
  const take = (next: string) => {
    const took = draft.setTemplate(box.id, next);
    setRefused(took ? null : fileName(next));
    return took;
  };
  const pick = async () => {
    const [next] = await files.pick({ title: words.choose, kind: words.kind, extensions: EXTENSIONS.template });
    if (next) take(next);
  };
  const failed = file?.problem ? problemText(all, file.problem) : file && isEmpty(file) ? words.empty : null;
  const full =
    refused ?? (file && !slide && file.slides.length && !freeSlide(file, new Set(taken)) ? fileName(path) : null);

  return (
    <>
      <div className="kit-pathrow">
        <strong className="kit-sec">{words.path}</strong>
        <Icon name="slide" size={16} />
        <PathField
          kind="template"
          label={words.path}
          path={path}
          onSettle={(next) => {
            setRefused(null);
            // The same file under another spelling is not another template.
            if (usable(box) && draft.samePath(next, path)) return false;
            return take(next);
          }}
          onPick={() => void pick()}
        >
          <IconButton size={32} label={words.openFile} disabled={!!file?.problem} onClick={() => void files.open(path)}>
            <Icon name="open" size={16} />
          </IconButton>
          <IconButton size={32} label={words.openFolder} onClick={() => void files.reveal(folderOf(path))}>
            <Icon name="folder-open" size={16} />
          </IconButton>
        </PathField>
      </div>
      {full ? (
        <Notice tone="danger" data-issue={slide ? undefined : "block"}>
          {words.full(full)}
        </Notice>
      ) : null}
      {repeated ? (
        <Notice tone="danger" data-issue="block">
          {problemText(all, { type: "Generation.TemplateRepeated", path, slide, message: "" })}
        </Notice>
      ) : null}
      {!file ? (
        <p className="small muted" role="status">
          {words.reading}
        </p>
      ) : failed ? (
        <div className="kit-unread" data-issue="block">
          <Notice tone="danger">{failed}</Notice>
          <Button className="sg-btn--sm" disabled={locked} onClick={() => draft.retryTemplate(path)}>
            <Icon name="arrow-reset" size={14} />
            <span>{words.retry}</span>
          </Button>
        </div>
      ) : (
        <SlidePicker
          // Another template starts its strip anew.
          key={path}
          path={path}
          modified={file.modified}
          slides={file.slides}
          chosen={slide}
          taken={new Set(taken)}
          onSelect={(next) =>
            draft.changeBox(box.id, (now) => fitRules({ ...now, template: { ...now.template, slide: next } }, "pick"))
          }
        />
      )}
    </>
  );
}
