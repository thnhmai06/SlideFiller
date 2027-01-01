/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: build.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/* Builds the pages of the home site from index.html, each in English and in Vietnamese, with their assets under outDir/home/. */
import { cp, mkdir } from "node:fs/promises";
import { basename, join } from "node:path";
import { ORIGIN, PAGES, localize, viewAt } from "./src/pages.js";
import { ATTRS, OWN, vietnamese } from "./src/words.js";
import { readThanks } from "./thanks";

const BLOCKS = "h[1-6]|p|li|div|section|blockquote|figcaption|figure|td|th|tr|table|thead|tbody|ol|ul|nav|main|footer";

/* The source is indented for reading; scripts that read a text must not get its line breaks. */
export const squeeze = (html: string) =>
  html
    .replace(new RegExp(`(<(?:${BLOCKS})\\b[^<>]*>)\\s*\\n\\s*`, "g"), "$1")
    .replace(new RegExp(`\\s*\\n\\s*(</(?:${BLOCKS})>)`, "g"), "$1")
    .replace(/[ \t]*\n\s*/g, " ");

const plain = (html: string) => html.replaceAll("&nbsp;", " ").replaceAll("&amp;", "&");
const escaped = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

/** The same body in Vietnamese, worded as language.js does it in the browser. */
export const translate = (body: string) => {
  let own = 0,
    kept = 0,
    text = "";
  return new HTMLRewriter()
    .on(OWN, {
      element(e) {
        /* Both in one handler: an element keeps only the last handler of its end. */
        const keep = Number(e.hasAttribute("data-keep"));
        own++;
        kept += keep;
        e.onEndTag(() => {
          own--;
          kept -= keep;
        });
      },
    })
    .on("*", {
      element(e) {
        for (const name of kept ? [] : ATTRS) {
          const vi = vietnamese(plain(e.getAttribute(name) ?? ""));
          if (vi) e.setAttribute(name, vi.replaceAll("&", "&amp;"));
        }
      },
    })
    .on('a[href^="/SlideFiller/"]', {
      element(a) {
        const to = a.getAttribute("href")!;
        a.setAttribute("href", viewAt(to) ? localize(to, false) : to.replace("/docs/en/", "/docs/vi/"));
      },
    })
    .onDocument({
      text(chunk) {
        text += chunk.text;
        if (!chunk.lastInTextNode) return void chunk.remove();
        const vi = own ? undefined : vietnamese(plain(text));
        chunk.replace(vi ? escaped(vi) : text, { html: true });
        text = "";
      },
    })
    .transform(body);
};

const LANGUAGES = ["en", "vi"] as const;
const urlOf = (path: string, language: string) => ORIGIN + localize(path, language === "en");
const imageOf = (language: string) => `${ORIGIN}/SlideFiller/home/img/demo-${language}.webp`;

/* What search engines are told about the app. */
const app = (language: (typeof LANGUAGES)[number]) => ({
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "SlideFiller",
  description: PAGES.home[language][1],
  url: urlOf(PAGES.home.path, language),
  image: imageOf(language),
  downloadUrl: urlOf(PAGES.download.path, language),
  applicationCategory: "BusinessApplication",
  operatingSystem: "Windows, macOS, Linux",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  author: { "@type": "Person", name: "Mai Thành", url: "https://github.com/thnhmai06" },
});

/* The documentation has a sitemap for each language. */
const sitemap = () =>
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Object.values(PAGES)
  .flatMap((page) => LANGUAGES.map((language) => `<url><loc>${urlOf(page.path, language)}</loc></url>`))
  .join("\n")}
</urlset>
`;

export async function buildHome(outDir: string): Promise<void> {
  const assets = join(outDir, "home");
  await mkdir(assets, { recursive: true });
  for (const folder of ["img", "fonts"])
    await cp(join(import.meta.dir, folder), join(assets, folder), { recursive: true });
  const bundle = async (entry: string, target: "browser" | "bun") => {
    const built = await Bun.build({
      entrypoints: [join(import.meta.dir, entry)],
      outdir: assets,
      naming: "[name]-[hash].[ext]",
      minify: true,
      target,
      external: ["/SlideFiller/*"],
    });
    return "/SlideFiller/home/" + basename(built.outputs[0].path);
  };
  const script = await bundle("src/main.js", "browser");
  /* The "bun" target leaves the CSS as written: the browser one rewrites light-dark() into a polyfill. */
  const style = await bundle("styles/main.css", "bun");
  const thanks = await readThanks();
  const read = (name: string) => Bun.file(join(import.meta.dir, name)).text();
  /* The head keeps its lines: its script has // comments to lose otherwise. */
  const [head, body] = (await read("index.html")).split("<body>");
  const english = squeeze(body.replace("<!--icons-->", await read("icons.svg")).replace("<!--thanks-->", () => thanks));
  const choose = (html: string) =>
    html.replace('value="en" selected', 'value="en"').replace('value="vi"', 'value="vi" selected');
  const sources = {
    en: head + "<body>" + english,
    vi: head.replace('<html lang="en">', '<html lang="vi">') + "<body>" + translate(choose(english)),
  };

  const pages = Object.entries(PAGES).flatMap(([view, page]) => LANGUAGES.map((language) => ({ view, page, language })));
  for (const { view, page, language } of pages) {
    const [title, description] = page[language];
    let html = sources[language]
      .replaceAll("%TITLE%", title)
      .replaceAll("%DESCRIPTION%", description)
      .replaceAll("%URL%", urlOf(page.path, language))
      .replaceAll("%ENGLISH_URL%", urlOf(page.path, "en"))
      .replace("%VIETNAMESE_URL%", urlOf(page.path, "vi"))
      .replace("%IMAGE%", imageOf(language))
      .replace("%YEAR%", String(new Date().getFullYear()))
      .replace("%VIETNAMESE%", JSON.stringify(page.vi))
      .replace("%CSS%", style)
      .replace("%JS%", script);
    /* The right view is in the static HTML, so the home page never flashes on the others. */
    if (view !== "home")
      html = html
        .replace('<main id="home">', '<main id="home" hidden>')
        .replace(`<main id="${view}" hidden>`, `<main id="${view}">`);
    if (view === "home")
      html = html.replace("</head>", `<script type="application/ld+json">${JSON.stringify(app(language))}</script></head>`);
    if (view === "download") html = html.replace(/(id="last">.*?<a class="btn big")/s, "$1 hidden");
    await Bun.write(join(outDir, localize(page.path, language === "en").replace("/SlideFiller/", ""), "index.html"), html);
  }
  await Bun.write(join(outDir, "sitemap.xml"), sitemap());
}
