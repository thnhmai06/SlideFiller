/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: notices.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/**
 * Gathers the licenses of everything that a package contains, from the libraries themselves: the NuGet packages of the
 * published daemon, the crates of the app and the npm packages of its page. `licenses/` holds the texts of what brings
 * none, and the usual texts for libraries that only name their license.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join, resolve } from "node:path";

/** A library of the package. */
export type Library = { name: string; license: string; owner: string; texts: string[] };

const INTRO = `SlideFiller is under the Apache License 2.0. It contains the libraries, fonts, models and photos below, each under its own license.

Libraries under the LGPL, such as libvips, libheif and libde265, are files of their own in the folder "daemon". You may replace
them with versions you changed. Their source code is linked in the notices of NetVips.Native and Magick.NET below, or at
https://github.com/kleisauke/libvips-packaging and https://github.com/dlemstra/Magick.Native.
`;

const RULE = "=".repeat(80);

/** The names of the licenses in an expression whose text `licenses/` has. */
const USUAL = /\b(MIT|Apache-2\.0|LGPL-3\.0|MPL-2\.0)\b/;

/** Writes the notices: each text once, under all that share it. */
export function writeNotices(libraries: Library[], kept: Record<string, string>): string {
  const byText = new Map<string, Library[]>();
  const named: Library[] = [];
  for (const library of libraries) {
    if (!library.texts.length) {
      if (!USUAL.test(library.license) && !kept[library.name.split(" ")[0]])
        throw new Error(`${library.name} has no license text (${library.license}).`);
      named.push(library);
    }
    for (const text of new Set(library.texts)) byText.set(text, [...(byText.get(text) ?? []), library]);
  }
  const line = ({ name, license, owner }: Library) => [name, license, owner].filter(Boolean).join(" | ");
  return [
    INTRO,
    `${RULE}\nUnder the license they name, whose text is in this file\n${RULE}\n\n${named.map(line).join("\n")}\n`,
    ...[...byText].map(([text, all]) => `${RULE}\n${all.map(line).join("\n")}\n${RULE}\n\n${text}\n`),
    ...Object.entries(kept).map(([name, text]) => `${RULE}\n${name}\n${RULE}\n\n${text}\n`),
  ].join("\n");
}

/** The notices of the package whose published daemon is in the folder. */
export function noticesOf(daemon: string): string {
  const desktop = resolve(import.meta.dirname, "..");
  const licenses = join(desktop, "licenses");
  const kept = readdirSync(licenses)
    .sort()
    .map((file) => [basename(file, ".txt"), read(join(licenses, file))]);
  return writeNotices([...nuget(daemon), ...crates(desktop), ...npm(desktop)], Object.fromEntries(kept));
}

const read = (path: string) =>
  readFileSync(path, "utf8")
    .replace(/^\uFEFF/, "")
    .replaceAll("\r\n", "\n")
    .trim();

function textsIn(folder: string): string[] {
  return readdirSync(folder)
    .filter((file) => /^(un)?licen[cs]e|^(copying|copyright|notice|third-?party)/i.test(file))
    .map((file) => join(folder, file))
    .filter((path) => statSync(path).isFile())
    .map(read);
}

function output(program: string, args: string[], cwd: string): string {
  const { status, stdout, stderr, error } = spawnSync(program, args, { cwd, encoding: "utf8", maxBuffer: 1 << 28 });
  if (status !== 0) throw error ?? new Error(`${program} ${args.join(" ")}: ${stderr}`);
  return stdout;
}

function nuget(daemon: string): Library[] {
  const cache = output("dotnet", ["nuget", "locals", "global-packages", "--list"], daemon)
    .replace(/^.*?: /, "")
    .trim();
  const { libraries } = JSON.parse(read(join(daemon, "SlideFiller.Daemon.deps.json")));
  return Object.entries<{ type: string }>(libraries)
    .filter(([, { type }]) => type === "package" || type === "runtimepack")
    .map(([key]) => {
      // .NET itself is listed as a "runtimepack" and lies in the cache like the others.
      const [id, version] = key.replace(/^runtimepack\./, "").split("/");
      const folder = join(cache, id.toLowerCase(), version.toLowerCase());
      const about = read(join(folder, `${id.toLowerCase()}.nuspec`));
      const field = (name: string) => about.match(new RegExp(`<${name}\\b[^>]*>([^<]*)<`))?.[1].trim() ?? "";
      const license = /<license type="expression"/.test(about) ? field("license") : "";
      return {
        name: `${id} ${version}`,
        license,
        owner: field("copyright") || field("authors"),
        texts: textsIn(folder),
      };
    });
}

function crates(desktop: string): Library[] {
  const app = join(desktop, "src-tauri");
  type Crate = { name: string; version: string; license: string | null; authors: string[]; manifest_path: string };
  const { packages } = JSON.parse(output("cargo", ["metadata", "--format-version", "1", "--locked"], app));
  const used = output("cargo", ["tree", "--locked", "-e", "normal", "--prefix", "none", "-f", "{p}"], app);
  const names = new Set(used.split("\n").map((line) => line.split(" ").slice(0, 2).join(" v").replace(" vv", " ")));
  return (packages as Crate[])
    .filter(({ name, version }) => name !== "slidefiller-desktop" && names.has(`${name} ${version}`))
    .map(({ name, version, license, authors, manifest_path }) => ({
      name: `${name} ${version}`,
      license: license ?? "",
      owner: authors.join(", "),
      texts: textsIn(join(manifest_path, "..")),
    }));
}

function npm(desktop: string): Library[] {
  const about = (folder: string) => JSON.parse(read(join(folder, "package.json")));
  const found = new Map<string, Library>();
  const add = (names: string[]) => {
    for (const id of names) {
      const folder = join(desktop, "node_modules", id);
      if (found.has(id) || !existsSync(folder)) continue;
      const { version, license, author, dependencies } = about(folder);
      const owner = typeof author === "string" ? author : (author?.name ?? "");
      found.set(id, { name: `${id} ${version}`, license, owner, texts: textsIn(folder) });
      add(Object.keys(dependencies ?? {}));
    }
  };
  add(Object.keys(about(desktop).dependencies));
  return [...found.values()];
}
