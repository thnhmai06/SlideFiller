/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: run-footer.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { isStill } from "@/components/ui/motion";
import { ROUND, Shine, StickyFooter } from "@/components/ui/sticky-footer";
import { Why } from "@/components/ui/why";
import { ProblemError } from "@/daemon/client";
import type { Problem } from "@/daemon/contract";
import { pathProblem } from "@/lib/paths";
import { useServices, useWords } from "@/services/services";
import { countBook, countStep, type Level, NO_ENTRIES, STEPS } from "./checks";
import { findBooks, openBook, viewOf } from "./create-view";
import { countSlides, isReading, runName } from "./draft";
import { useDraft, useDraftState } from "./draft-context";
import { repeatedBoxes, runProblems, totals } from "./draft-store";
import { useTakenNames } from "./run-options";

type Props = {
  /** Asked when presentations would be replaced. */
  confirm: (replaced: number) => Promise<boolean>;
  /** Why the start failed, or `null` when one begins. */
  onFail: (problem: Problem | null) => void;
  /** Before a jump: a search may hide the box it goes to. */
  onJump: () => void;
};

/** The totals, the way to the next problem, and Run. */
export function RunFooter({ confirm, onFail, onJump }: Props) {
  const words = useWords();
  const text = words.create.footer;
  const draft = useDraft();
  const { navigation, machine } = useServices();
  const taken = useTakenNames();
  const sum = useDraftState(
    useShallow((state) => ({
      ...totals(state, runName(state.draft, taken).trim(), machine.os),
      boxes: state.draft.boxes.length,
      slides: state.draft.boxes.reduce((all, box) => all + countSlides(box), 0),
    })),
  );

  /* Each press goes to the next step that has one, and after the last back to the first; with Shift the other way. */
  const last = useRef<Partial<Record<Level, string>>>({});
  const jump = (level: Level, back: boolean) => {
    const state = draft.store.getState();
    const places: { key: string; box?: string; step?: (typeof STEPS)[number]; field?: "name" | "folder" }[] = [];
    if (level === "block") {
      const { noName, nameTaken, folderRefused } = runProblems(state, draft.nameNow());
      if (noName || nameTaken) places.push({ key: "name", field: "name" });
      if (folderRefused || pathProblem(machine.os, state.draft.saveFolder, "folder"))
        places.push({ key: "folder", field: "folder" });
    }
    const repeated = repeatedBoxes(state, machine.os);
    for (const box of state.draft.boxes) {
      if (isReading(box)) continue;
      const entries = state.preflight.entries.get(box.id) ?? NO_ENTRIES;
      for (const step of STEPS)
        if (countStep(box, entries, step, level) || (level === "block" && step === 1 && repeated.has(box.id)))
          places.push({ key: box.id + step, box: box.id, step });
    }
    const at = places.findIndex((place) => place.key === last.current[level]);
    const place = places[back ? (at > 0 ? at : places.length) - 1 : (at + 1) % places.length];
    if (!place) return;
    last.current[level] = place.key;
    onJump();
    const { box, step, field } = place;
    if (box) {
      findBooks(draft, box, "");
      viewOf(draft).setState(({ steps }) => ({
        open: box,
        steps: step ? { ...steps, [box]: step } : steps,
      }));
      const found = draft.store.getState().draft.boxes.find(({ id }) => id === box);
      const book = step === 2 && found?.books.find((item) => countBook(found, item, level));
      if (book) openBook(draft, box, book.path);
    }
    // Once the boxes have rolled open.
    setTimeout(() => {
      const inside = field ? `.kit-inputs__${field}` : `[data-box="${box}"]`;
      const mark = document.querySelector(`${inside}[data-issue], ${inside} [data-issue="${level}"]`);
      (
        mark ??
        document.querySelector(`${inside} .kit-steps > .sg-disc.is-open`) ??
        document.querySelector(inside)
      )?.scrollIntoView({
        block: "center",
        behavior: isStill() ? "auto" : "smooth",
      });
    }, 300);
  };

  const [sending, setSending] = useState<"sent" | "asked" | null>(null);
  /* Two presses can come before the first is drawn, and the second must not end what the first shows. */
  const started = useRef(false);
  const start = async () => {
    // Ctrl+Enter can come from inside a field: it is left first, so what was typed counts.
    const active = document.activeElement;
    if (active instanceof HTMLElement && active.closest(".kit-create")) active.blur();
    /* What is disabled while the run is sent loses the focus, and gets it back when nothing was started. */
    const refocus = () =>
      setTimeout(() => {
        const now = document.activeElement;
        if (active instanceof HTMLElement && (now === document.body || now?.matches(":disabled"))) active.focus();
      });
    await new Promise((resolve) => setTimeout(resolve));
    if (document.querySelector('[role="dialog"]')) return;
    const wrong = document.querySelector<HTMLElement>('.kit-create [aria-invalid="true"]');
    if (wrong) {
      wrong.scrollIntoView({ block: "center" });
      wrong.focus();
      return;
    }
    if (started.current) return;
    started.current = true;
    onFail(null);
    // The light goes round at least once before the screen changes, and until the daemon has the run.
    let round = Promise.resolve();
    const send = () => {
      setSending("sent");
      if (!isStill()) round = new Promise((resolve) => setTimeout(resolve, ROUND));
    };
    send();
    try {
      const name = await draft.start(
        async (replaced) => {
          setSending("asked");
          const yes = await confirm(replaced);
          if (yes) send();
          return yes;
        },
        () => round,
      );
      if (name) navigation.setState({ tab: "progress", target: { run: name } });
      else refocus();
    } catch (error) {
      refocus();
      onFail(error instanceof ProblemError ? error.problem : { type: "Daemon.Failed", message: String(error) });
    } finally {
      started.current = false;
      setSending(null);
    }
  };
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    void start();
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  const count = (level: Level, value: number) =>
    value ? (
      <Why
        level={level}
        title={words.create.level[level]}
        text={words.create.means[level]}
        className={`kit-jump kit-jump--${level}`}
        onClick={(event) => jump(level, event.shiftKey)}
      >
        <Icon name={level === "block" ? "error-circle" : "warning"} size={14} filled />{" "}
        {level === "block" ? words.create.problemsCount(value) : words.create.warnings(value)}
      </Why>
    ) : null;

  return (
    <StickyFooter
      busy={sending === "sent"}
      summary={
        sum.boxes ? (
          <>
            <span>{text.boxes(sum.boxes)}</span>
            <span>{text.presentations(sum.presentations)}</span>
            <span>{text.slides(sum.slides)}</span>
            {count("warn", sum.warnings)}
            {count("block", sum.blocks)}
          </>
        ) : (
          <span>{text.empty}</span>
        )
      }
    >
      {sum.reading ? (
        <span className="small muted" role="status">
          {text.reading(sum.reading)}
        </span>
      ) : null}
      <Button
        variant="primary"
        disabled={!sum.canStart || sending !== null}
        title={text.runTip}
        onClick={() => void start()}
      >
        <Icon name="play" size={16} filled />
        <span>{text.run}</span>
        <Shine />
      </Button>
    </StickyFooter>
  );
}
