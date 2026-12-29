/* Every Vietnamese text of the markup and the scripts has an English one. */
import { expect, test } from "bun:test";
import { join } from "node:path";
import { PAGES } from "./src/pages.js";
import { english } from "./src/words.js";

/** Names of people, which read the same in both languages. */
const SAME = ["Mai Thành", "Mai Trần", "Linh Phạm", "Nguyễn Hoàng Bảo Ngọc"];
/** The deck of the download page holds these with their English beside them. */
const PAIRED = ["Tạo mới", "Tiến độ", "Kết quả"];
const VIETNAMESE = /[À-ỹĐđ]/;
const missing = (texts: string[]) =>
  texts.map((s) => s.trim()).filter((s) => VIETNAMESE.test(s) && ![...SAME, ...PAIRED].includes(s) && !english(s));
const read = (name: string) => Bun.file(join(import.meta.dir, name)).text();

test("markup", async () => {
  const drop = { element: (e: HTMLRewriterTypes.Element) => void e.remove() };
  const html = new HTMLRewriter().on("[data-keep], script, style", drop).transform(await read("index.html"));
  const texts: string[] = [];
  let text = "";
  new HTMLRewriter()
    .on("*", {
      element(e) {
        for (const name of ["alt", "aria-label", "title", "placeholder"]) texts.push(e.getAttribute(name) ?? "");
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
  expect(texts.length).toBeGreaterThan(100);
  expect(missing(texts)).toEqual([]);
});

test("scripts", async () => {
  /* Comments are matched too, so that a quote inside one does not start a string. */
  const TOKEN = /\/\*[\s\S]*?\*\/|\/\/.*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`/g;
  const texts: string[] = [];
  for (const file of new Bun.Glob("src/*.js").scanSync(import.meta.dir)) {
    if (file.endsWith("words.js") || file.endsWith("pages.js")) continue;
    for (const [token] of (await read(file)).matchAll(TOKEN)) {
      if (token.startsWith("/")) continue;
      const literal = token.slice(1, -1).replace(/\$\{[^}]*\}/g, "1");
      /* A JSON cell is translated word by word, and an install step around its command. */
      if (literal.startsWith("{\\n")) texts.push(...[...literal.matchAll(/"([^"]+)"/g)].map((m) => m[1]));
      else texts.push(...(token[0] === "`" ? [literal] : literal.split("`")));
    }
  }
  expect(texts.length).toBeGreaterThan(100);
  expect(missing(texts)).toEqual([]);
});

test("pages", () => {
  for (const page of Object.values(PAGES)) expect([page.vi.length, page.en.length]).toEqual([2, 2]);
});
