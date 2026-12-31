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

/** Sections, inverted sections, values and the fields of a JSON cell. `person` is the name of the column already bound. */
export const render = (template, cell, column, person) => {
  const raw = cell.trim();
  let value = raw;
  try {
    const json = JSON.parse(raw);
    if (json && typeof json === "object") value = json;
  } catch {}
  const list =
    typeof value === "string"
      ? /^false$/i.test(value)
        ? []
        : value.includes(",")
          ? value
              .split(",")
              .map((x) => x.trim())
              .filter(Boolean)
          : value
            ? [value]
            : []
      : [value].flat();
  const show = (x) => (typeof x === "object" ? JSON.stringify(x) : String(x));
  const expand = (text, item) =>
    text
      .replace(/\{\{([#^])\s*([^{}]+?)\s*\}\}([^]*?)\{\{\/\s*\2\s*\}\}/g, (all, kind, name, body) =>
        name !== column
          ? all
          : kind === "^"
            ? list.length
              ? ""
              : expand(body, item)
            : list.map((x) => expand(body, x)).join(""),
      )
      .replace(/\{\{\{\s*([^{}]+?)\s*\}\}\}|\{\{\s*([^{}#^/]+?)\s*\}\}/g, (all, a, b) => {
        const name = a ?? b;
        if (name === ".") return item === undefined ? all : show(item);
        if (name === person) return "Laura Bennett";
        if (name === column) return raw;
        if (item && typeof item === "object" && name in item) return show(item[name]);
        const field = name.startsWith(column + ".") ? name.slice(column.length + 1) : null;
        return field === null ? all : typeof value === "object" && field in value ? show(value[field]) : "";
      });
  return expand(template);
};

/* Tags, or braces that never close. */
const TAG = /\{\{\{\s*([^{}]+?)\s*\}\}\}|\{\{\s*([#^/!&]?)\s*([^{}]+?)\s*\}\}|\{{2,}|\}{2,}/g;

/** The tags of a template, with blocks and their ends paired, and the first thing that is not right yet. */
export const parse = (text) => {
  const parts = [],
    open = [];
  let wrong = "";
  for (const match of text.matchAll(TAG)) {
    const [all, raw, kind, name] = match,
      p = { from: match.index, to: match.index + all.length, all, name, cls: "" };
    parts.push(p);
    if (raw === undefined && name === undefined) {
      p.cls = "bad";
      wrong ||= "The braces are not closed";
    } else if (kind === "!") p.cls = "rem";
    else if (kind === "#" || kind === "^") {
      p.cls = "tag";
      open.push(p);
    } else if (kind === "/") {
      if (open.at(-1)?.name === name) {
        p.cls = "tag";
        p.mate = open.pop();
        p.mate.mate = p;
      } else {
        p.cls = "bad";
        wrong ||= `The closing tag ${all} has no opening tag`;
      }
    }
  }
  for (const p of open) {
    p.cls = "bad";
    wrong ||= `The closing tag {{/${p.name}}} is missing`;
  }
  return { parts, wrong };
};
