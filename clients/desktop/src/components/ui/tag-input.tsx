/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: tag-input.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import {
  type ChangeEvent,
  type ComponentProps,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { classNames } from "@/components/ui/class-names";
import { fuzzySearch, stripAccents } from "@/components/ui/fuzzy-search";
import { Icon } from "@/components/ui/icon";

export type TagInputProps = Omit<ComponentProps<"div">, "onChange" | "children"> & {
  value: string[];
  onChange?: (value: string[]) => void;
  suggestions: string[];
  /** The name being filled; the closest suggestions come first. */
  target?: string;
  /** The suggestions that come before the others, after one that is named like the target. */
  likely?: (name: string) => boolean;
  /** The accessible name of the input and of its suggestion list. */
  label: string;
  placeholder?: string;
  /** The accessible name of a tag. It must hold what the tag shows, "rank name", for speech input. */
  tagLabel: (name: string, rank: number) => string;
  removeLabel: (name: string) => string;
  /** Announced when tags are selected. */
  selectionLabel: (names: string[]) => string;
  takenText: string;
  missingText: string;
};

const fold = (text: string) =>
  stripAccents(text)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
const pairs = (text: string) =>
  new Set(Array.from({ length: Math.max(text.length - 1, 0) }, (_, index) => text.slice(index, index + 2)));

/** How well a column name suits a target: 2 when equal, above 1 when one holds the other, else shared letter pairs. */
function suits(column: string, target: string) {
  const a = fold(column);
  const b = fold(target);
  if (!a || !b) return 0;
  if (a === b) return 2;
  if (a.includes(b) || b.includes(a)) return 1 + Math.min(a.length, b.length) / Math.max(a.length, b.length);
  const x = pairs(a);
  const y = pairs(b);
  const dice = (2 * [...x].filter((pair) => y.has(pair)).length) / (x.size + y.size || 1);
  return dice >= 0.3 ? dice : 0;
}

/** Follows the pointer on the window until it is released. */
function track(move: (event: PointerEvent) => void, done?: () => void) {
  const end = () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", end);
    window.removeEventListener("pointercancel", end);
    done?.();
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", end);
  window.addEventListener("pointercancel", end);
}

const low = (text: string) => text.trim().toLowerCase();

type InputKeyEvent = ReactKeyboardEvent<HTMLInputElement>;

const hasMod = (event: InputKeyEvent) => event.ctrlKey || event.metaKey;
/** -1 for the left arrow, 1 for the right one, 0 for any other key. */
const sideOf = ({ key }: InputKeyEvent) => (key === "ArrowLeft" ? -1 : key === "ArrowRight" ? 1 : 0);

type Run = { at: number; count: number };
type Drag = { tag: string; x: number; y: number; width: number };

/** Where the caret, the selection and the opened tags are, kept within the tags there are now. */
function placeOf(value: string[], anchor: number | null, head: number | null, edited: Run | null) {
  const count = value.length;
  const slot = head === null ? count : Math.min(head, count);
  const from = anchor === null ? slot : Math.min(anchor, count);
  const edit = edited !== null && edited.at + edited.count <= count ? edited : null;
  const lo = Math.min(from, slot);
  const hi = Math.max(from, slot);
  const replaced = edit ? value.slice(edit.at, edit.at + edit.count) : [];
  return { slot, from, edit, lo, hi, replaced, selected: !edit && hi > lo };
}

/** What the typed text finds among the names that can be taken; `replaced` are the tags it would take the place of. */
function lookUp(
  { value, suggestions, target, likely }: Pick<TagInputProps, "value" | "suggestions" | "target" | "likely">,
  text: string,
  replaced: string[],
) {
  const original = replaced.length === 1 ? (replaced[0] ?? null) : null;
  const typed = low(text);
  const query = original !== null && text === original ? "" : typed; // an untouched name offers every choice
  const choices = suggestions.filter((name) => !value.includes(name) || replaced.includes(name));
  // The sort is stable, so names that suit equally keep the column order.
  if (target) {
    const rank = (name: string) => {
      const fit = suits(name, target);
      if (fit === 2) return 4;
      return likely?.(name) ? 2 + fit : fit;
    };
    choices.sort((a, b) => rank(b) - rank(a));
  }
  const free = choices.filter((name) => !value.includes(name));
  const exact = choices.find((name) => low(name) === typed);
  // Typed again although it already is a tag: said as such, and Enter must not take a similar column instead.
  const taken = !exact && value.some((name) => !replaced.includes(name) && low(name) === typed);
  const matches = fuzzySearch(choices, query);
  const full =
    suggestions.length > 0 && value.filter((name) => suggestions.includes(name)).length === suggestions.length;
  const start = original === null ? -1 : matches.indexOf(original);
  return { original, query, free, exact, taken, matches, full, start, unmatched: typed !== "" && !exact };
}

/** The place and the look of the input among the tags. */
function inputLook({ edit, selected, lo, slot }: ReturnType<typeof placeOf>, count: number, text: string) {
  const chars = `${Math.max(text.length + 1, 2)}ch`;
  if (edit) return { mode: "is-editing", style: { order: 2 * edit.at + 1, width: `calc(${chars} + 20px)` } };
  if (selected) return { mode: "is-hidden", style: { order: 2 * lo } };
  if (slot < count) return { mode: "is-between", style: { order: 2 * slot, width: text ? chars : 2 } };
  return { mode: null, style: { order: 2 * slot } };
}

type TagMenuProps = {
  id: string;
  label: string;
  matches: string[];
  at: number;
  onHover: (index: number) => void;
  onChoose: (name: string) => void;
};

function TagMenu({ id, label, matches, at, onHover, onChoose }: TagMenuProps) {
  const menu = useRef<HTMLUListElement>(null);
  useEffect(() => {
    menu.current?.children[at]?.scrollIntoView({ block: "nearest" });
  }, [at]);
  return (
    // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: a list of options is a listbox.
    <ul className="sg-dropdown__menu" id={id} role="listbox" aria-label={label} ref={menu}>
      {matches.map((name, index) => (
        // biome-ignore lint/a11y/useKeyWithClickEvents: the input holds the focus and handles the keys.
        // biome-ignore lint/a11y/useFocusableInteractive: the focus stays on the input.
        <li
          key={name}
          id={id + index}
          // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: an item of the listbox.
          role="option"
          aria-selected={index === at}
          className={classNames("sg-dropdown__opt", "mono", index === at && "is-active")}
          onPointerDown={(event) => event.preventDefault()}
          onMouseMove={() => onHover(index)}
          onClick={() => onChoose(name)}
        >
          {name}
        </li>
      ))}
    </ul>
  );
}

function TagGhost({ drag, rank, missing }: { drag: Drag; rank: number; missing: boolean }) {
  return (
    <span
      className={classNames("sg-tag sg-tag--ghost", missing && "is-missing")}
      style={{ left: drag.x, top: drag.y, width: drag.width }}
      aria-hidden="true"
    >
      <span className="sg-tag__rank">{rank}</span>
      <span className="sg-tag__text">{drag.tag}</span>
    </span>
  );
}

function FreeTags({ names, onChoose }: { names: string[]; onChoose: (name: string) => void }) {
  if (!names.length) return null;
  return (
    <div className="sg-tags__sugg">
      {names.slice(0, 8).map((name) => (
        <button
          key={name}
          type="button"
          className="sg-tag sg-tag--sugg"
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => onChoose(name)}
        >
          <Icon name="add" size={12} />
          <span className="sg-tag__text">{name}</span>
        </button>
      ))}
    </div>
  );
}

/**
 * An ordered list of names picked from `suggestions`, edited like text where each tag is one word.
 *
 * The caret sits between tags and a selection is a run of tags (arrows, Shift, Ctrl, pointer). Typing replaces the
 * selection, Enter or Space renames a single selected tag. The first column with a value wins, so each tag shows its
 * rank; hovering the rank turns it into the remove button. One real input carries the caret and is only moved with
 * CSS `order`, so focus and IME composition survive.
 */
export function TagInput({
  value,
  onChange,
  suggestions,
  target,
  likely,
  label,
  placeholder,
  tagLabel,
  removeLabel,
  selectionLabel,
  takenText,
  missingText,
  className,
  ...rest
}: TagInputProps) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const [anchor, setAnchor] = useState<number | null>(null); // slot where the selection started; null is the caret
  const [head, setHead] = useState<number | null>(null); // slot of the caret; null is the end
  const [edited, setEdited] = useState<Run | null>(null); // the run being renamed
  const [drag, setDrag] = useState<Drag | null>(null);
  const moved = useRef(false);
  const steered = useRef(false);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const latest = useRef(value);
  latest.current = value;
  const id = useId();

  const count = value.length;
  const place = placeOf(value, anchor, head, edited);
  const { slot, from, edit, lo, hi, replaced, selected } = place;
  const found = lookUp({ value, suggestions, target, likely }, text, replaced);
  const { original, query, free, exact, taken, matches, full } = found;
  const at = Math.max(0, Math.min(active ?? found.start, matches.length - 1));
  const look = inputLook(place, count, text);
  const shown = open && !selected && matches.length > 0;
  const invalid = (found.unmatched && !shown) || value.some((name) => !suggestions.includes(name));

  useEffect(() => {
    const element = input.current;
    if (!edited || !element) return;
    element.focus();
    element.setSelectionRange(element.value.length, element.value.length);
  }, [edited]);

  const set = (next: string[]) => {
    latest.current = next;
    onChange?.(next);
  };
  const clear = () => {
    setText("");
    setActive(null);
    steered.current = false;
  };
  const clamp = (index: number) => Math.max(0, Math.min(index, latest.current.length));
  const goTo = (index: number) => {
    setAnchor(null);
    setHead(index >= latest.current.length ? null : index);
    setEdited(null);
    setOpen(false);
    clear();
  };
  const select = (start: number, end: number) => {
    setAnchor(start === end ? null : start);
    setHead(end);
    setEdited(null);
    setOpen(false);
    clear();
  };
  const splice = (start: number, length: number, ...names: string[]) => {
    const next = latest.current.slice();
    next.splice(start, length, ...names);
    set(next);
  };
  // Leaving a rename keeps the typed column when it exists, otherwise the old ones. Returns how many tags the run holds.
  const finish = () => {
    if (!edit) return 0;
    if (!exact || exact === original) return edit.count;
    splice(edit.at, edit.count, exact);
    return 1;
  };
  const startEdit = (start: number, length: number, typedText?: string) => {
    setAnchor(null);
    setHead(start + length);
    setEdited({ at: start, count: length });
    clear();
    setText(typedText ?? latest.current[start] ?? "");
    setOpen(true);
    input.current?.focus();
  };
  const choose = (name: string) => {
    const start = edit ? edit.at : selected ? lo : slot;
    if (edit) splice(start, edit.count, name);
    else if (selected) splice(start, hi - lo, name);
    else if (!value.includes(name)) splice(start, 0, name);
    else {
      clear();
      return;
    }
    const inside = edit || selected || head !== null;
    setAnchor(null);
    setEdited(null);
    setHead(inside && start + 1 < latest.current.length ? start + 1 : null);
    clear();
  };
  const remove = (start: number, length = 1) => {
    splice(start, length);
    goTo(start);
  };
  const move = (tag: string, to: number) => {
    const next = latest.current.filter((name) => name !== tag);
    if (to < 0 || to > next.length) return;
    next.splice(to, 0, tag);
    set(next);
  };

  const press = (event: ReactPointerEvent<HTMLButtonElement>, tag: string) => {
    if (event.button !== 0) return;
    event.preventDefault();
    moved.current = false;
    if (event.shiftKey || event.ctrlKey || event.metaKey) return;
    const { clientX: x, clientY: y } = event;
    const rect = event.currentTarget.getBoundingClientRect();
    const grab = { x: x - rect.left, y: y - rect.top, width: rect.width };
    track(
      (pointer) => {
        if (!moved.current) {
          if (Math.hypot(pointer.clientX - x, pointer.clientY - y) < 5) return;
          moved.current = true;
          finish();
          goTo(latest.current.length);
        }
        setDrag({ tag, x: pointer.clientX - grab.x, y: pointer.clientY - grab.y, width: grab.width });
        const over = document.elementFromPoint(pointer.clientX, pointer.clientY)?.closest<HTMLElement>("[data-tag]");
        const name = over?.dataset.tag;
        if (!over || name === undefined || name === tag || !list.current?.contains(over)) return;
        const was = latest.current.indexOf(tag);
        const to = latest.current.indexOf(name);
        const box = over.getBoundingClientRect();
        const middle = box.left + box.width / 2;
        if (to > was ? pointer.clientX > middle : pointer.clientX < middle) move(tag, to);
      },
      () => setDrag(null),
    );
  };
  const slotAt = (x: number, y: number) =>
    [...(list.current?.querySelectorAll("[data-tag]") ?? [])].filter((element) => {
      const box = element.getBoundingClientRect();
      return box.bottom < y || (box.top <= y && box.left + box.width / 2 < x);
    }).length;
  const placeCaret = (event: ReactPointerEvent) => {
    const onInput = event.target === input.current && !edit && !text;
    if (event.button !== 0 || (event.target !== list.current && !onInput)) return;
    event.preventDefault();
    finish();
    input.current?.focus();
    const here = slotAt(event.clientX, event.clientY);
    const start = event.shiftKey ? Math.min(from, latest.current.length) : here;
    select(start, here);
    setOpen(start === here);
    track((pointer) => select(start, slotAt(pointer.clientX, pointer.clientY)));
  };
  const click = (event: ReactMouseEvent<HTMLButtonElement>, tag: string) => {
    if (event.detail && moved.current) return;
    const toggle = event.ctrlKey || event.metaKey;
    const onRank = (event.target as Element).closest(".sg-tag__rank");
    finish();
    const index = latest.current.indexOf(tag);
    if (event.shiftKey) {
      input.current?.focus();
      select(from, index < from ? index : index + 1);
    } else if (toggle) {
      const box = event.currentTarget.getBoundingClientRect();
      input.current?.focus();
      goTo(event.clientX < box.left + box.width / 2 ? index : index + 1);
    } else if (onRank) remove(index);
    else startEdit(index, 1);
  };

  // Each of these handles the keys of one state; those that return a boolean tell whether the key was theirs.
  const editKey = (event: InputKeyEvent, run: Run) => {
    const element = event.currentTarget;
    const side = sideOf(event);
    const edge = side < 0 ? 0 : element.value.length;
    const atEdge =
      !event.shiftKey && element.selectionStart === element.selectionEnd && element.selectionStart === edge;
    if (side && atEdge) {
      const held = finish();
      goTo(side < 0 ? run.at : run.at + held);
    } else if (event.key === "Escape") {
      event.stopPropagation();
      select(run.at, run.at + run.count);
    } else if (event.key === "Backspace" && !text) remove(run.at, run.count);
    else return false;
    event.preventDefault();
    return true;
  };
  const reorder = (side: number) => {
    if (!selected || lo + side < 0 || hi + side > count) return;
    const next = value.slice();
    next.splice(lo + side, 0, ...next.splice(lo, hi - lo));
    set(next);
    select(from + side, slot + side);
  };
  const arrowKey = (event: InputKeyEvent, side: number) => {
    const next = clamp(slot + side);
    if (event.altKey) reorder(side);
    else if (event.shiftKey) select(from, next);
    else if (selected) goTo(side < 0 ? lo : hi);
    else if (hasMod(event)) goTo(next);
    else if (next !== slot) select(slot, next);
  };
  const selectionKey = (event: InputKeyEvent) => {
    const { key } = event;
    if (key === "Backspace" || key === "Delete") remove(lo, hi - lo);
    else if ((key === "Enter" || key === " ") && !hasMod(event)) {
      if (hi - lo === 1) startEdit(lo, 1);
    } else if (key === "Escape") {
      event.stopPropagation();
      goTo(hi);
    } else return;
    event.preventDefault();
  };
  // The first press selects the tag beside the caret, the second removes it; with Ctrl one press is enough.
  const eraseBeside = (index: number, atOnce: boolean) => {
    if (index < 0 || index >= count) return;
    if (atOnce) remove(index);
    else select(slot, index < slot ? index : index + 1);
  };
  const tagKey = (event: InputKeyEvent) => {
    const { key } = event;
    const side = sideOf(event);
    if (side) arrowKey(event, side);
    else if (key === "Home" || key === "End") {
      const to = key === "Home" ? 0 : count;
      if (event.shiftKey) select(from, to);
      else goTo(to);
    } else if (hasMod(event) && key.toLowerCase() === "a") select(0, count);
    else if (selected) {
      selectionKey(event);
      return true;
    } else if (key === "Backspace") eraseBeside(slot - 1, hasMod(event));
    else if (key === "Delete") eraseBeside(slot, hasMod(event));
    else return false;
    event.preventDefault();
    return true;
  };
  const walk = (step: number) => {
    setOpen(true);
    steered.current = true;
    if (shown) setActive((at + step + matches.length) % matches.length);
  };
  const confirm = (match: string | undefined) => {
    if (match !== undefined && (!taken || steered.current)) choose(match);
    else {
      if (exact) choose(exact);
      setOpen(false);
    }
  };
  const listKey = (event: InputKeyEvent) => {
    const { key } = event;
    const match = shown ? matches[at] : undefined;
    if (key === "ArrowDown") walk(1);
    else if (key === "ArrowUp") walk(-1);
    else if (key === "Enter" || key === ",") confirm(match);
    else if (key === "Tab" && !event.shiftKey && match !== undefined && (query || steered.current)) choose(match);
    else if (key === "Escape" && shown) {
      event.stopPropagation();
      setOpen(false);
    } else return;
    event.preventDefault();
  };
  const inputKey = (event: InputKeyEvent) => {
    if (event.nativeEvent.isComposing) return;
    if (hasMod(event) && event.code === "Space" && !selected) {
      event.preventDefault();
      steered.current = true;
      setOpen(true);
      return;
    }
    if (edit && editKey(event, edit)) return;
    if (!edit && !text && tagKey(event)) return;
    if (!hasMod(event)) listKey(event);
  };
  const change = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value;
    if (selected) {
      startEdit(lo, hi - lo, next);
      return;
    }
    setText(next);
    setActive(null);
    setOpen(true);
  };
  const blur = () => {
    setOpen(false);
    setDrag(null);
    if (edit) {
      finish();
      clear();
    } else if (exact) choose(exact);
    setAnchor(null);
    setHead(null);
    setEdited(null);
  };

  return (
    <div className={classNames("sg-tags", invalid && "is-invalid", drag && "is-dragging", className)} {...rest}>
      <div className="sg-tags__field">
        <div className="sg-tags__list" ref={list} onPointerDown={placeCaret}>
          {value.map((tag, index) =>
            edit && index >= edit.at && index < edit.at + edit.count ? null : (
              <button
                key={tag}
                type="button"
                tabIndex={-1}
                data-tag={tag}
                style={{ order: 2 * index + 1 }}
                className={classNames(
                  "sg-tag",
                  !suggestions.includes(tag) && "is-missing",
                  selected && index >= lo && index < hi && "is-selected",
                  drag?.tag === tag && "is-dragging",
                )}
                aria-label={tagLabel(tag, index + 1)}
                onPointerDown={(event) => press(event, tag)}
                onClick={(event) => click(event, tag)}
              >
                <span className="sg-tag__rank" title={removeLabel(tag)}>
                  <span className="sg-tag__num">{index + 1}</span>
                  <span className="sg-tag__x">
                    <Icon name="dismiss" size={10} />
                  </span>
                </span>
                {/* The space splits rank and name into words for speech input; a flex box does not draw it. */}{" "}
                <span className="sg-tag__text">{tag}</span>
              </button>
            ),
          )}
          <input
            ref={input}
            className={classNames("sg-tags__input", look.mode)}
            style={look.style}
            value={text}
            readOnly={full && !selected && !edit}
            placeholder={count ? "" : placeholder}
            aria-label={label}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={shown}
            aria-controls={id}
            aria-activedescendant={shown ? id + at : undefined}
            aria-invalid={invalid}
            onChange={change}
            onFocus={() => {
              if (!edit && !selected && head === null) setOpen(true);
            }}
            onKeyDown={inputKey}
            onBlur={blur}
          />
        </div>
        {shown ? (
          <TagMenu id={id} label={label} matches={matches} at={at} onHover={setActive} onChoose={choose} />
        ) : null}
      </div>
      <span className="sg-tags__sr" aria-live="polite">
        {selected ? selectionLabel(value.slice(lo, hi)) : ""}
      </span>
      {drag ? (
        <TagGhost drag={drag} rank={value.indexOf(drag.tag) + 1} missing={!suggestions.includes(drag.tag)} />
      ) : null}
      {invalid ? (
        <span className="sg-tags__error" role="alert">
          {taken ? takenText : missingText}
        </span>
      ) : null}
      <FreeTags names={free} onChoose={choose} />
    </div>
  );
}
