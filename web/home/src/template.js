/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: template.js
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/* Enough of Mustache for the example of one column, and a check of its tags. No DOM here. */

/* Tags, or braces that never close. A comment may hold single braces. The blanks around a name are cut off after, as
   several ways to divide them would make braces that never close take very long. Only a comment goes over a line break. */
const NOTE = String.raw`\s*!(?:[^{}]|\{(?!\{)|\}(?!\}))*`;
const TAG = new RegExp(
  String.raw`(\{\{\{${NOTE}\}\}\}|\{\{${NOTE}\}\})|\{\{\{([^{}\r\n\v]*)\}\}\}|\{\{([^{}\r\n\v]*)\}\}|(?!\{+[^{}\r\n\v]*\}\})\{{2,}|\}{2,}`,
  "g",
);

const same = (a, b) => a.toLowerCase() === b.toLowerCase();

/** Fills the values and shows or hides the blocks of a column. The tags of any other name stay as written. `person` is the name of the column already bound. */
export const render = (template, cell, column, person) => {
  const { parts, unpaired } = parse(template);
  if (unpaired) return template;
  const valueOf = (name) => {
    if (name === ".") return blocks.length ? blocks.at(-1).value : "";
    return same(name, column) ? cell : same(name, person) ? "Laura Bennett" : undefined;
  };
  const blocks = [];
  let out = "",
    from = 0;
  for (const { from: start, to, all, name, kind } of parts) {
    const shown = blocks.every((block) => block.shown);
    if (shown) out += template.slice(from, start);
    from = to;
    if (kind === "#" || kind === "^") {
      const value = valueOf(name);
      blocks.push({ value, shown: value === undefined || (kind === "#") === !!value.trim() });
      if (shown && value === undefined) out += all;
    } else if (kind === "/") {
      if (blocks.pop().value === undefined && shown) out += all;
    } else if (shown && kind !== "!") out += (name ? valueOf(name) : undefined) ?? all;
  }
  return out + template.slice(from);
};

/** The tags of a template, with blocks and their ends paired, and the first thing that is not right yet. */
export const parse = (text) => {
  const parts = [],
    open = [];
  let wrong = "",
    unpaired = false;
  for (const match of text.matchAll(TAG)) {
    const [all, note, raw, tag] = match,
      [, sign, rest] = /^([#^/&]?)([^]*)$/.exec((tag ?? "").trim()),
      kind = note ? "!" : sign,
      p = { from: match.index, to: match.index + all.length, all, name: (raw ?? rest).trim(), kind, cls: "" };
    parts.push(p);
    if (!note && !p.name && !/[#^/]/.test(kind)) {
      p.cls = "bad";
      wrong ||= "The braces are not closed";
    } else if (kind === "!") p.cls = "rem";
    else if (kind === "#" || kind === "^") {
      p.cls = "tag";
      open.push(p);
    } else if (kind === "/") {
      if (open.length && same(open.at(-1).name, p.name)) {
        p.cls = "tag";
        p.mate = open.pop();
        p.mate.mate = p;
      } else {
        p.cls = "bad";
        unpaired = true;
        wrong ||= `The closing tag ${all} has no opening tag`;
      }
    }
  }
  for (const p of open) {
    p.cls = "bad";
    unpaired = true;
    wrong ||= `The closing tag {{/${p.name}}} is missing`;
  }
  return { parts, wrong, unpaired };
};
