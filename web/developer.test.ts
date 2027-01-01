/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: developer.test.ts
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
const read = (path: string) => readFileSync(join(ROOT, path), "utf8").replaceAll("\r\n", "\n");

const DEV = "docs/dev";
/** The developer documentation, which Docs7 publishes. */
const developer = [...new Glob(`${DEV}/**/*.md`).scanSync(ROOT)].map((path) => path.replaceAll("\\", "/")).sort();
const others = ["AGENTS.md", "CONTRIBUTING.md", "README.md", "daemon/README.md", "clients/desktop/README.md", "web/README.md"];

const GITHUB = /^https:\/\/github\.com\/thnhmai06\/SlideFiller\/(?:blob|tree)\/main\//;

/** The file a link leads to, or `null` when it leaves the repository. */
const targetOf = (page: string, path: string) => {
  if (!path) return page;
  if (GITHUB.test(path)) return path.replace(GITHUB, "");
  if (/^\w+:/.test(path)) return null;
  if (!page.startsWith(`${DEV}/`)) return join(dirname(page), path);
  // Docs7 has a page at its address: a link to the file shows its Markdown, and an index is at its folder.
  if (!path.startsWith("/") || /(\.md|\/index)$/.test(path)) return `${path} is not an address of the site`;
  const file = join(DEV, `${path}.md`);
  return existsSync(join(ROOT, file)) ? file : join(DEV, path, "index.md");
};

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
      .filter((link) => {
        const [path, anchor] = link.split("#");
        const target = targetOf(page, path);
        if (target === null) return false;
        if (!existsSync(join(ROOT, target))) return true;
        return anchor !== undefined && (statSync(join(ROOT, target)).isDirectory() || !anchorsOf(target).includes(anchor));
      });
    expect(broken).toEqual([]);
  });

for (const page of developer)
  test(`${page}: Docs7 can show it`, () => {
    const text = read(page);
    // YAML reads a colon in a title without quotes as another field.
    expect(text).toMatch(/^---\ntitle: (".+"|(?!.*: ).+)\n---\n/);
    // The page is read as MDX, where these begin code. The title takes the place of a first heading.
    const prose = proseOf(page).replace(/(`+)[\s\S]*?\1/g, "");
    expect(prose.match(/^# .*|[<{].*/gm) ?? []).toEqual([]);
  });

type Group = { group: string; pages: (string | Group)[] };
const pagesOf = (group: Group): string[] => group.pages.flatMap((page) => (typeof page === "string" ? page : pagesOf(page)));

test("the navigation has every page once", () => {
  const { navigation }: { navigation: { groups: Group[] } } = JSON.parse(read(`${DEV}/docs.json`));
  const named = navigation.groups.flatMap(pagesOf).map((page) => `${DEV}/${page}.md`);
  expect(named.sort()).toEqual(developer);
});
