/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: thanks.test.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { expect, test } from "bun:test";
import { readThanks, thanksHtml } from "./thanks";

test("a project shows its name and every license, each with its link", () => {
  const html = thanksHtml(
    "# Title\n\nThanks.\n\n<!-- a note -->\n\n## Group\n\n- [A & B](https://a.example) · [MIT](https://a.example/m) · [Apache-2.0](https://a.example/a)\n",
  );
  expect(html).toContain('<p class="lead">Thanks.</p><h2>Group</h2>');
  expect(html).toContain("A &amp; B");
  expect([...html.matchAll(/href="(https[^"]+)"/g)].map((m) => m[1])).toEqual([
    "https://a.example",
    "https://a.example/m",
    "https://a.example/a",
  ]);
  expect(html).not.toContain("a note");
});

test("a line of another shape stops the build", () => {
  expect(() => thanksHtml("# T\n\n## G\n\n- A library\n")).toThrow("names no license");
  expect(() => thanksHtml("# T\n\n## G\n\n- A · [MIT](https://a.example)\n")).toThrow("is not");
});

test("a comment without an end stops the build", () => {
  expect(() => thanksHtml("# T\n\n<!-- a note\n\n## G\n\n- [A](https://a.example) · [MIT](https://a.example)\n")).toThrow("-->");
});

test("the name of a project is kept, and a text that has a Vietnamese one is not", () => {
  const html = thanksHtml("# T\n\n## G\n\n- [SQLite](https://a.example) · [Public domain](https://a.example/l)\n");
  expect(html).toContain("<span data-keep>SQLite</span>");
  expect(html).toContain("<span>Public domain</span>");
});

test("the file of the repository is read", async () => {
  expect((await readThanks()).match(/<li>/g)!.length).toBeGreaterThan(40);
});
