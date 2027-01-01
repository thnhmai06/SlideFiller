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

// Builds the whole site into build/, which is what BASE shows: the home page, the documentation, the samples and the redirects.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { $, Glob } from "bun";
import { buildHome } from "../home/build";
import { redirects } from "./redirects";

const site = join(import.meta.dir, "..");
const out = join(site, "build");

rmSync(join(import.meta.dir, "..", "build"), { recursive: true, force: true });
await $`bun run docusaurus build --out-dir build/docs`.cwd(site);
await buildHome(out);

const pages = (language: string) =>
  [...new Glob("**/index.html").scanSync(join(out, "docs", language))].map((file) =>
    file.replaceAll("\\", "/").slice(0, -"index.html".length),
  );
for (const [file, html] of redirects(pages("en"), pages("vi"))) {
  const path = join(out, file);
  mkdirSync(dirname(path), { recursive: true });
  // "wx": a redirect never takes the place of a page that is there.
  writeFileSync(path, html, { flag: "wx" });
}

// The published workbooks link to samples/photos/N.png.
cpSync(join(site, "../docs/guide/samples"), join(out, "samples"), { recursive: true });
// GitHub Pages shows this for every address that has nothing. Its links are absolute.
const missing = readFileSync(join(out, "docs", "en", "404.html"), "utf8");
// Docusaurus names the page only once its script runs.
writeFileSync(join(out, "404.html"), missing.replace(">SlideFiller</title>", ">Page Not Found | SlideFiller</title>"));

console.log(`Built the site into ${out}`);
