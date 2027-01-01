/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: redirects.test.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { describe, expect, test } from "bun:test";
import { PAGES as HOME_PAGES, localize } from "../home/src/pages.js";
import { MOVED, redirects } from "./redirects";

const PAGES = [...new Set([...Object.values(MOVED), "features/new/"])];
const files = redirects(PAGES, PAGES);

/** Runs the script of a redirect page and returns where it goes. */
function follow(file: string, { languages = ["en-US"], stored = null as string | null, forbidden = false } = {}) {
  const script = files.get(file)!.split("<script>")[1].split("</script>")[0];
  let target = "";
  const location = { search: "?a=1", hash: "#b", replace: (to: string) => (target = to) };
  const localStorage = {
    getItem: () => {
      if (forbidden) throw new Error("forbidden");
      return stored;
    },
  };
  new Function("location", "localStorage", "navigator", script)(location, localStorage, { languages });
  return target;
}

describe("redirects", () => {
  test("every page has an address without a language, and every old page its old addresses", () => {
    for (const path of PAGES) expect(files.has(`docs/${path}index.html`)).toBe(true);
    for (const path of Object.keys(MOVED)) if (path) expect(files.has(`vi/${path}index.html`)).toBe(true);
    expect(files.has("first-run/index.html")).toBe(true);
    expect(files.has("docs/vi/first-run/index.html")).toBe(true);
  });

  test("no page is taken over", () => {
    for (const { path } of Object.values(HOME_PAGES))
      for (const en of [true, false])
        expect(files.has(`${localize(path, en).replace("/SlideFiller/", "")}index.html`)).toBe(false);
    for (const path of PAGES) expect(files.has(`docs/en/${path}index.html`)).toBe(false);
  });

  test("old addresses keep their language, query and hash", () => {
    const vietnamese = { languages: ["vi-VN"] };
    expect(follow("install/index.html", vietnamese)).toBe("/SlideFiller/docs/en/install/?a=1#b");
    expect(follow("vi/install/index.html")).toBe("/SlideFiller/docs/vi/install/?a=1#b");
    expect(follow("vi/errors/index.html")).toBe("/SlideFiller/docs/vi/troubleshooting/?a=1#b");
    expect(follow("docs/en/errors/index.html", vietnamese)).toBe("/SlideFiller/docs/en/troubleshooting/?a=1#b");
    expect(follow("docs/errors/index.html", vietnamese)).toBe("/SlideFiller/docs/vi/troubleshooting/?a=1#b");
  });

  test.each([
    [{ languages: ["en-US", "vi"] }, "en"],
    [{ languages: ["fr", "vi-VN", "en"] }, "vi"],
    [{ languages: ["fr"] }, "en"],
    [{ languages: ["vi"], stored: "en" }, "en"],
    [{ languages: ["en"], stored: "vi" }, "vi"],
    [{ languages: ["vi"], forbidden: true }, "vi"],
  ])("without a language, %o goes to %s", (visitor, language) => {
    expect(follow("docs/install/index.html", visitor)).toBe(`/SlideFiller/docs/${language}/install/?a=1#b`);
  });

  test("an old page that went to a page that is not there stops the build", () => {
    expect(() => redirects(PAGES, ["install/"])).toThrow("of the vi documentation");
  });
});
