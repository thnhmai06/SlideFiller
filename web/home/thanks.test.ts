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

test("the file of the repository is read", async () => {
  expect((await readThanks()).match(/<li>/g)!.length).toBeGreaterThan(40);
});
