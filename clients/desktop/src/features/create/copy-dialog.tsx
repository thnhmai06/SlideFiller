/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: copy-dialog.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { useState } from "react";
import { AtRoot } from "@/components/ui/at-root";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { fuzzySearch } from "@/components/ui/fuzzy-search";
import { Icon } from "@/components/ui/icon";
import { Leaving } from "@/components/ui/leaving";
import { SearchField } from "@/components/ui/search-field";
import { Sentence } from "@/components/ui/sentence";
import { nameKey } from "@/lib/names";
import { fileName, folderOf } from "@/lib/paths";
import { useWords } from "@/services/services";
import { type Ask, templateTwins } from "./box-card";
import { type Box, hasSettings, usable } from "./draft";
import { useDraft, useDraftState } from "./draft-context";

type Props = { from: string; asking: boolean; onAsk: (ask: Ask) => void; onClose: () => void };

/** Gives the data and the rules of one box to others. */
export function CopyDialog({ from, asking, onAsk, onClose }: Props) {
  const words = useWords();
  const text = words.create.copy;
  const draft = useDraft();
  const boxes = useDraftState((state) => state.draft.boxes);
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const [query, setQuery] = useState("");
  const source = boxes.find((box) => box.id === from);
  if (!source) return null;

  const name = (box: Box) => words.rules.template.summary(fileName(box.template.path), box.template.slide);
  const same = (box: Box) => draft.samePath(box.template.path, source.template.path);
  /* A box whose template is not read cannot take rules: its slide is unknown. */
  const why = (box: Box) => (!box.template.file ? text.reading : !usable(box) ? text.unread : null);
  const targets = boxes.filter((box) => box !== source);
  const shown = fuzzySearch(targets, query, (box) => fileName(box.template.path)).toSorted(
    (a, b) => Number(same(b)) - Number(same(a)),
  );
  const open = shown.filter((box) => !why(box));
  const all = open.length > 0 && open.every((box) => chosen.has(box.id));
  const take = targets.filter((box) => chosen.has(box.id));
  const set = (ids: string[], on: boolean) =>
    setChosen((now) => {
      const next = new Set(now);
      for (const id of ids) on ? next.add(id) : next.delete(id);
      return next;
    });

  const apply = () => {
    draft.copyTo(from, chosen);
    onClose();
  };
  const submit = () => {
    if (!take.some(hasSettings)) return apply();
    onAsk({
      title: text.overTitle,
      confirm: text.overConfirm,
      icon: "copy",
      body: <p>{text.overText}</p>,
      onConfirm: apply,
    });
  };
  const state = (box: Box) => why(box) ?? (same(box) ? text.same : text.other);
  const twins = templateTwins(boxes);

  return (
    <AtRoot>
      <Dialog
        wide
        className="kit-copydlg"
        // The question lies on top of this dialog, which then takes no input.
        inert={asking}
        title={text.title}
        closeLabel={words.common.close}
        icon={<Icon name="copy" size={20} />}
        onDismiss={onClose}
        actions={
          <>
            <Button onClick={onClose}>{words.common.cancel}</Button>
            <Button variant="primary" disabled={!take.length} onClick={submit}>
              {text.confirm}
            </Button>
          </>
        }
      >
        <div className="sg-confirm">
          <p>
            <Sentence text={text.intro(name(source))} />
          </p>
          <SearchField label={text.search} clearLabel={words.common.clearSearch} value={query} onChange={setQuery} />
          {targets.length > 1 ? (
            <Checkbox
              checked={all}
              mixed={!all && open.some((box) => chosen.has(box.id))}
              onChange={() =>
                set(
                  open.map((box) => box.id),
                  !all,
                )
              }
            >
              {text.selectAll(open.length)}
            </Checkbox>
          ) : null}
          <div className="kit-copylist">
            <Leaving
              items={[...shown, ...targets.filter((box) => !shown.includes(box))]}
              shown={new Set(shown.map((box) => box.id))}
            >
              {(box) => (
                <div className={why(box) ? "kit-copyrow is-off" : "kit-copyrow"} title={box.template.path}>
                  <Checkbox checked={chosen.has(box.id)} disabled={!!why(box)} onChange={(on) => set([box.id], on)}>
                    <span className="mono">{name(box)}</span>
                    {twins.has(nameKey(fileName(box.template.path))) ? (
                      <span className="kit-twin small muted">{folderOf(box.template.path)}</span>
                    ) : null}
                  </Checkbox>
                  <span className={!why(box) && same(box) ? "small muted is-same" : "small muted"}>{state(box)}</span>
                </div>
              )}
            </Leaving>
            {shown.length ? null : <p className="small muted">{words.create.noBoxMatch}</p>}
          </div>
          <ul className="kit-copynote small muted">
            {[text.noteData, text.noteRules].map(([head, body]) => (
              <li key={head}>
                <strong>{head}</strong> {body}
              </li>
            ))}
          </ul>
        </div>
      </Dialog>
    </AtRoot>
  );
}
