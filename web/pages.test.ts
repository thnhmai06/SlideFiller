/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: pages.test.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { Glob } from "bun";
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (path: string) => readFileSync(join(import.meta.dirname, path), "utf8");
const VIETNAMESE = "../docs/guide/vi";
const GUIDES = { English: "../docs/guide/en", Vietnamese: VIETNAMESE };

/** Told by the sentence of another problem, so they share its entry. */
const SHARED: Record<string, string> = { "protocol-invalidbody": "protocol-unknownmessage" };

const problems = [...read("../clients/desktop/src/i18n/en/problems.ts").matchAll(/^ {2}"(\w+\.\w+)": /gm)].map(
  ([, name]) => name.toLowerCase().replace(".", "-"),
);

for (const [language, folder] of Object.entries(GUIDES))
  test(`${language}: every problem of the app has an entry`, () => {
    const entries = new Set([...read(`${folder}/troubleshooting.md`).matchAll(/\{#([\w-]+)\}/g)].map(([, id]) => id));
    expect(problems.length).toBeGreaterThan(40);
    expect([...new Set(problems)].filter((name) => !entries.has(SHARED[name] ?? name))).toEqual([]);
  });

/** The pages written by hand; the changelog is made by the build. */
const pagesOf = (folder: string) =>
  [...new Glob("**/*.md").scanSync(join(import.meta.dirname, folder))]
    .map((page) => page.replaceAll("\\", "/"))
    .filter((page) => page !== "changelog.md")
    .sort();

test("both languages have the same pages", () => {
  expect(pagesOf(GUIDES.English)).toEqual(pagesOf(VIETNAMESE));
});

for (const page of pagesOf(VIETNAMESE))
  test(`${page} has the same headings in both languages`, () => {
    const ids = (folder: string) => [...read(`${folder}/${page}`).matchAll(/\{#([\w-]+)\}$/gm)].map(([, id]) => id);
    expect(ids(GUIDES.English)).toEqual(ids(VIETNAMESE));
  });
