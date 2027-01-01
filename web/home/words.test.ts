/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: words.test.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/* The markup and the scripts are English, and every text of theirs has a Vietnamese one. */
import { expect, test } from "bun:test";
import { join } from "node:path";
import { translate } from "./build";
import { PAGES, localize, viewAt } from "./src/pages.js";
import { RULES, WORDS, english, vietnamese } from "./src/words.js";
import { readThanks } from "./thanks";

/** Names, which read the same in both languages. */
const SAME = ["Mai Thành", "© Mai Thành.", "Nguyễn Hoàng Văn", "Mai Trần", "Linh Phạm", "Nguyễn Hoàng Bảo Ngọc"];
/** The deck of the download page holds these with their English beside them. */
const PAIRED = ["Thay thế Văn bản", "Thay thế Hình ảnh", "Tiến độ"];
const VIETNAMESE = /[À-ỹĐđ]/;
const flat = (s: string) => s.trim().replace(/\s+/g, " ");
const foreign = (texts: string[]) =>
  texts.map(flat).filter((s) => VIETNAMESE.test(s) && ![...SAME, ...PAIRED].includes(s) && !vietnamese(s));
const read = (name: string) => Bun.file(join(import.meta.dir, name)).text();

const markup = async () => {
  const drop = { element: (e: HTMLRewriterTypes.Element) => void e.remove() };
  const page = (await read("index.html")).replace("<!--thanks-->", await readThanks());
  const html = new HTMLRewriter().on("[data-keep], script, style", drop).transform(page);
  const texts: string[] = [];
  let text = "";
  new HTMLRewriter()
    .on("*", {
      element(e) {
        for (const name of ["alt", "aria-label", "title", "placeholder", "data-hole"])
          texts.push(e.getAttribute(name) ?? "");
      },
    })
    .onDocument({
      text(chunk) {
        text += chunk.text;
        if (!chunk.lastInTextNode) return;
        texts.push(text.replaceAll("&nbsp;", " ").replaceAll("&amp;", "&"));
        text = "";
      },
    })
    .transform(html);
  return texts.map(flat).filter(Boolean);
};

const scripts = async () => {
  /* Comments are matched too, so that a quote inside one does not start a string. */
  const TOKEN = /\/\*[\s\S]*?\*\/|\/\/.*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`/g;
  const texts: string[] = [];
  for (const file of new Bun.Glob("src/*.js").scanSync(import.meta.dir)) {
    if (file.endsWith("words.js") || file.endsWith("pages.js")) continue;
    for (const [token] of (await read(file)).matchAll(TOKEN)) {
      if (token.startsWith("/")) continue;
      const literal = token
        .slice(1, -1)
        .replace(/\$\{[^}]*\}/g, "1")
        .replaceAll("\\\\", "\\");
      /* An install step is translated around its command. */
      texts.push(...(token[0] === "`" ? [literal] : literal.split("`")));
    }
  }
  return texts.map(flat).filter(Boolean);
};

/** Texts of the markup that read the same in both languages. */
const NAMES = [
  "%TITLE%",
  "Windows",
  "macOS",
  "Linux",
  "GitHub",
  "GitHub Sponsors",
  "Ko-fi",
  "Mustache",
  "SlideFiller",
  "Laura Bennett",
  "Logo",
  "MT",
  "HV",
  "@thnhmai06",
  "@NAV-adsf23fd",
  "Apache License 2.0",
  "Daemon",
];

test("markup", async () => {
  const texts = await markup();
  expect(texts.length).toBeGreaterThan(100);
  expect(foreign(texts)).toEqual([]);
  expect(texts.filter((s) => /\p{L}{2}/u.test(s) && ![...SAME, ...NAMES].includes(s) && !vietnamese(s))).toEqual([]);
});

test("scripts", async () => {
  const texts = await scripts();
  expect(texts.length).toBeGreaterThan(100);
  expect(foreign(texts)).toEqual([]);
});

/* Those without a mark over a letter, such as file names, are not found by their letters. */
test("no Vietnamese text is in the source", async () => {
  const texts = [...(await markup()), ...(await scripts())];
  const english = WORDS.map(([en]) => flat(en!));
  const left = WORDS.map(([, vi]) => flat(vi!)).filter((vi) => texts.includes(vi) && !english.includes(vi));
  expect(left.filter((vi) => !PAIRED.includes(vi))).toEqual([]);
});

/* A text of a script that is worded anew leaves its old pair behind. */
test("no word is left over", async () => {
  const texts = [...(await markup()), ...(await scripts())];
  expect(WORDS.map(([en]) => flat(en!)).filter((en) => !texts.includes(en))).toEqual([]);
  expect(RULES.filter(([rule]) => !texts.some((s) => (rule as RegExp).test(s))).map(([rule]) => String(rule))).toEqual(
    [],
  );
});

/* The scripts of a Vietnamese address get their English back from what the build has written. */
test("every text of the markup has a way back to English", async () => {
  const texts = await markup();
  expect(texts.filter((s) => (english(vietnamese(s) ?? s) ?? vietnamese(s) ?? s) !== s)).toEqual([]);
});

test("translate", () => {
  expect(translate('<p title="Download">\n About <b data-keep title="Download">About</b> Download</p>')).toBe(
    '<p title="Tải xuống">\n Giới thiệu <b data-keep title="Download">About</b> Tải xuống</p>',
  );
  expect(translate('<a href="/SlideFiller/">x</a><a href="/SlideFiller/docs/en/faq/">y &lt; z</a>')).toBe(
    '<a href="/SlideFiller/vi/">x</a><a href="/SlideFiller/docs/vi/faq/">y &lt; z</a>',
  );
});

test("addresses", () => {
  for (const [view, { path }] of Object.entries(PAGES))
    for (const en of [true, false]) {
      expect(viewAt(localize(path, en))).toBe(view);
      expect(localize(localize(path, en), true)).toBe(path);
    }
  expect(viewAt("/SlideFiller/vi/install/")).toBeUndefined();
});

test("pages", () => {
  for (const page of Object.values(PAGES)) expect([page.vi.length, page.en.length]).toEqual([2, 2]);
});
