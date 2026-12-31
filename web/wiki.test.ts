/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: wiki.test.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { Glob } from "bun";
import { expect, test } from "bun:test";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const read = (path: string) => readFileSync(join(ROOT, path), "utf8");

/** The developer documentation, which DeepWiki is made from. */
const developer = [...new Glob("docs/dev/**/*.md").scanSync(ROOT)].map((path) => path.replaceAll("\\", "/")).sort();
const others = ["AGENTS.md", "CONTRIBUTING.md", "README.md", "daemon/README.md", "clients/desktop/README.md", "web/README.md"];

type Note = { content: string };
type Page = { title: string; purpose: string; parent?: string; page_notes: Note[] };
const wiki: { repo_notes: Note[]; pages: Page[] } = JSON.parse(read(".devin/wiki.json"));

/** The text without its blocks of code, where nothing is a link or a heading. */
const proseOf = (path: string) => read(path).replace(/^( *)```[\s\S]*?^\1```$/gm, "");

/** The anchors GitHub gives the headings of a page. */
const anchorsOf = (path: string) => {
  const seen = new Map<string, number>();
  return [...proseOf(path).matchAll(/^#{1,6} (.+)$/gm)].map(([, heading]) => {
    const anchor = heading
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\p{M}_\- ]/gu, "")
      .replaceAll(" ", "-");
    const count = seen.get(anchor) ?? 0;
    seen.set(anchor, count + 1);
    return count ? `${anchor}-${count}` : anchor;
  });
};

for (const page of [...developer, ...others])
  test(`${page}: every link leads somewhere`, () => {
    const broken = [...proseOf(page).matchAll(/\]\(([^)\s]+)\)/g)]
      .map(([, link]) => link)
      .filter((link) => !/^\w+:/.test(link))
      .filter((link) => {
        const [path, anchor] = link.split("#");
        const target = path ? join(dirname(page), path) : page;
        if (!existsSync(join(ROOT, target))) return true;
        return anchor !== undefined && (statSync(join(ROOT, target)).isDirectory() || !anchorsOf(target).includes(anchor));
      });
    expect(broken).toEqual([]);
  });

test("the index names every page of the developer documentation", () => {
  const index = read("docs/dev/README.md");
  const missing = developer.filter(
    (page) => page !== "docs/dev/README.md" && !index.includes(`](${page.slice("docs/dev/".length)})`),
  );
  expect(missing).toEqual([]);
});

test("the wiki is made from every page, and from none that is gone", () => {
  const named = wiki.pages.flatMap((page) => page.page_notes.flatMap((note) => note.content.match(/docs\/dev\/[\w/-]+\.md/g) ?? []));
  expect(named.sort()).toEqual(developer);
});

// https://docs.devin.ai/work-with-devin/deepwiki
test("the wiki keeps the limits of DeepWiki", () => {
  const titles = wiki.pages.map((page) => page.title);
  const notes = [...wiki.repo_notes, ...wiki.pages.flatMap((page) => page.page_notes)];
  expect(titles.length).toBeLessThanOrEqual(30);
  expect(new Set(titles).size).toBe(titles.length);
  expect(wiki.pages.filter((page) => !page.title || !page.purpose)).toEqual([]);
  expect(wiki.pages.filter((page) => page.parent && !titles.includes(page.parent))).toEqual([]);
  expect(notes.length).toBeLessThanOrEqual(100);
  expect(notes.filter((note) => note.content.length > 10_000)).toEqual([]);
});
