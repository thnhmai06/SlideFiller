/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: thanks.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/* The page of the acknowledgements, made from ACKNOWLEDGEMENTS.md in the root of the repository. */
import { join } from "node:path";
import { vietnamese } from "./src/words.js";

const FILE = join(import.meta.dir, "../../ACKNOWLEDGEMENTS.md");
const LINK = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/;

const safe = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const NEW_TAB = `<svg class="ic out" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-open"></use></svg><span class="sr">(opens a new tab)</span>`;

function link(text: string, line: string): string {
  const [, name, address] = LINK.exec(text) ?? [];
  if (!name) throw new Error(`ACKNOWLEDGEMENTS.md: "${line}" is not "- [Name](link) · [License](link)".`);
  const keep = vietnamese(name) ? "" : " data-keep"; // the name of a project is not translated
  return `<a href="${safe(address)}" target="_blank" rel="noopener"><span${keep}>${safe(name)}</span>${NEW_TAB}</a>`;
}

/** The text over the lists and the lists, as HTML. A line that is no project stops the build. */
export function thanksHtml(markdown: string): string {
  const [intro, ...groups] = markdown
    .replaceAll("\r", "")
    .split("<!--")
    .map((part, index) => {
      if (!index) return part;
      const end = part.indexOf("-->");
      if (end < 0) throw new Error("ACKNOWLEDGEMENTS.md: a comment has no -->.");
      return part.slice(end + 3); // what stands outside the comments
    })
    .join("")
    .split(/^## /m);
  const lead = intro.replace(/^# .*$/m, "").trim();
  const lists = groups.map((group) => {
    const [title, ...lines] = group.split("\n").filter((line) => line.trim());
    const items = lines.map((line) => {
      const [name, ...licenses] = line.replace(/^- /, "").split(" · ");
      if (!licenses.length) throw new Error(`ACKNOWLEDGEMENTS.md: "${line}" names no license.`);
      return `<li>${link(name, line)}<span>${licenses.map((license) => link(license, line)).join(" ")}</span></li>`;
    });
    return `<h2>${safe(title)}</h2><ul class="thanks">${items.join("")}</ul>`;
  });
  return `<p class="lead">${safe(lead)}</p>${lists.join("")}`;
}

export const readThanks = async () => thanksHtml(await Bun.file(FILE).text());
