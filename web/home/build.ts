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

/* Builds the three pages of the home site from index.html, with their assets under outDir/home/. */
import { cp, mkdir } from "node:fs/promises";
import { basename, join } from "node:path";
import { ORIGIN, PAGES } from "./src/pages.js";
import { readThanks } from "./thanks";

const BLOCKS = "h[1-6]|p|li|div|section|blockquote|figcaption|figure|td|th|tr|table|thead|tbody|ol|ul|nav|main|footer";

/* The source is indented for reading; scripts that read a text must not get its line breaks. */
export const squeeze = (html: string) =>
  html
    .replace(new RegExp(`(<(?:${BLOCKS})\\b[^<>]*>)\\s*\\n\\s*`, "g"), "$1")
    .replace(new RegExp(`\\s*\\n\\s*(</(?:${BLOCKS})>)`, "g"), "$1")
    .replace(/[ \t]*\n\s*/g, " ");

/* What search engines are told about the app. */
const APP = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "SlideFiller",
  description: PAGES.home.en[1],
  url: ORIGIN + PAGES.home.path,
  image: `${ORIGIN}/SlideFiller/home/img/demo-en.webp`,
  downloadUrl: ORIGIN + PAGES.download.path,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Windows, macOS, Linux",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  author: { "@type": "Person", name: "Mai Thành", url: "https://github.com/thnhmai06" },
};

/* The documentation has a sitemap for each language. */
const sitemap = () =>
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Object.values(PAGES)
  .map((page) => `<url><loc>${ORIGIN}${page.path}</loc></url>`)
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
  const source = head + "<body>" + squeeze(body.replace("<!--icons-->", await read("icons.svg")).replace("<!--thanks-->", () => thanks));

  for (const [view, page] of Object.entries(PAGES)) {
    const [title, description] = page.en;
    let html = source
      .replaceAll("%TITLE%", title)
      .replaceAll("%DESCRIPTION%", description)
      .replaceAll("%URL%", ORIGIN + page.path)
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
      html = html.replace("</head>", `<script type="application/ld+json">${JSON.stringify(APP)}</script></head>`);
    if (view === "download") html = html.replace(/(id="last">.*?<a class="btn big")/s, "$1 hidden");
    await Bun.write(join(outDir, page.path.replace("/SlideFiller/", ""), "index.html"), html);
  }
  await Bun.write(join(outDir, "sitemap.xml"), sitemap());
}
