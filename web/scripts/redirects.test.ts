import { describe, expect, test } from "bun:test";
import { redirects } from "./redirects";

const files = redirects(["", "install/"], ["", "install/"]);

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
  test("one page for every old address and address without a language, none over the home page", () => {
    expect([...files.keys()].sort()).toEqual(
      ["docs/index.html", "docs/install/index.html", "install/index.html", "vi/index.html", "vi/install/index.html"].sort(),
    );
  });

  test("old addresses keep their language, query and hash", () => {
    const vietnamese = { languages: ["vi-VN"] };
    expect(follow("install/index.html", vietnamese)).toBe("/SlideFiller/docs/en/install/?a=1#b");
    expect(follow("vi/index.html")).toBe("/SlideFiller/docs/vi/?a=1#b");
    expect(follow("vi/install/index.html")).toBe("/SlideFiller/docs/vi/install/?a=1#b");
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

  test("a guide page that would take over an address of the site stops the build", () => {
    expect(() => redirects(["download/"], [])).toThrow("download/");
  });
});
