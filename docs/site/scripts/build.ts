// Builds the whole site into build/, which is what BASE shows: the home page, the guide, the samples and the redirects.
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { $, Glob } from "bun";
import { buildHome } from "../home/build";
import { redirects } from "./redirects";
import { latestRelease } from "./release";

const site = join(import.meta.dir, "..");
const out = join(site, "build");

// First, so that a release that cannot be read stops the build before the long part.
const release = await latestRelease();

rmSync(join(import.meta.dir, "..", "build"), { recursive: true, force: true });
await $`bun run docusaurus build --out-dir build/docs`.cwd(site);
await buildHome(out, release);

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
cpSync(join(site, "samples"), join(out, "samples"), { recursive: true });
// GitHub Pages shows this for every address that has nothing. Its links are absolute.
cpSync(join(out, "docs", "en", "404.html"), join(out, "404.html"));

console.log(`Built the site of SlideFiller ${release.version} into ${out}`);
