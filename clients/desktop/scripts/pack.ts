/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: pack.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/**
 * Makes the package of this system: the app with the daemon beside it, as Velopack updates them.
 *
 *   bun scripts/pack.ts [--output <folder>] [--arch x64]
 *
 * `--arch x64` makes the package of an Intel Mac on an Apple silicon one, which runs its daemon with Rosetta.
 * `RELEASE_DATE` (yyyy-MM-dd) is the day of the release, today when it is not set.
 */
import { spawn } from "node:child_process";
import { once } from "node:events";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { releaseNotes } from "./notes";
import { noticesOf } from "./notices";
import { infoPlist } from "./plist";

const desktop = resolve(import.meta.dirname, "..");
const root = resolve(desktop, "../..");
const { output, arch } = parseArgs({
  options: {
    output: { type: "string", default: join(desktop, "release") },
    arch: { type: "string", default: process.arch },
  },
}).values;

const [system, icon] = {
  win32: ["win", "icon.ico"] as const,
  linux: ["linux", "icon.png"] as const,
  darwin: ["osx", "icon.icns"] as const,
}[process.platform as "win32" | "linux" | "darwin"];
const target = `${system}-${arch}`; // both the runtime of .NET and the channel of the updates
const triple = arch === process.arch ? "" : "x86_64-apple-darwin";
if (triple && target !== "osx-x64") throw new Error(`The package of ${target} is made on such a machine only.`);
const exe = process.platform === "win32" ? ".exe" : "";
const date = process.env.RELEASE_DATE || new Date().toISOString().slice(0, 10);

const app = JSON.parse(readFileSync(join(desktop, "src-tauri/tauri.conf.json"), "utf8"));
const version: string = app.version;
const project = join(root, "daemon/src/SlideFiller.Daemon/SlideFiller.Daemon.csproj");
if (!readFileSync(project, "utf8").includes(`<Version>${version}</Version>`)) {
  throw new Error(`The daemon does not have the version of the app, ${version}.`);
}

async function run(program: string, ...rest: string[]): Promise<void> {
  console.log(`> ${[program, ...rest].join(" ")}`);
  const env = { ...process.env, RELEASE_DATE: date };
  const child = spawn(program, rest, { cwd: desktop, env, stdio: ["ignore", "inherit", "inherit"] });
  const [status] = await once(child, "exit");
  if (status !== 0) throw new Error(`${program} ended with ${status}.`);
}

const work = mkdtempSync(join(tmpdir(), "slidefiller-pack-"));
const content = join(work, "app");
mkdirSync(content);

// Both at once, as neither needs the other: linking the app leaves most of the processor free.
await Promise.all([
  run("bun", "run", "tauri", "build", "--no-bundle", ...(triple ? ["--target", triple] : [])),
  // The daemon has a folder of its own, apart from the app.
  run("dotnet", "publish", project, "-c", "Release", "-r", target, "--self-contained", "-o", join(content, "daemon")),
]);
copyFileSync(
  join(desktop, "src-tauri/target", triple, "release", `SlideFiller${exe}`),
  join(content, `SlideFiller${exe}`),
);
copyFileSync(join(root, "LICENSE"), join(content, "LICENSE.txt"));
writeFileSync(join(content, "THIRD-PARTY-NOTICES.txt"), noticesOf(join(content, "daemon")));
// Publishing cuts out the code that is not used. What was cut by mistake shows here, and not at a user's.
process.env.SLIDEFILLER_DAEMON = join(content, "daemon", `SlideFiller.Daemon${exe}`);
await run("bun", "run", "test:e2e", "package.spec.ts");

const folder = resolve(output);
mkdirSync(folder, { recursive: true });
const notes = join(folder, "notes.md");
writeFileSync(notes, releaseNotes(readFileSync(join(root, "CHANGELOG.md"), "utf8"), version, date));

const plist = join(work, "Info.plist");
if (system === "osx") writeFileSync(plist, infoPlist(app, icon));

await run("dotnet", "tool", "restore");
await run(
  "dotnet",
  "vpk",
  "--yes",
  "pack",
  "--packId",
  "SlideFiller",
  "--packTitle",
  "SlideFiller",
  "--packVersion",
  version,
  "--packAuthors",
  app.bundle.publisher,
  "--packDir",
  content,
  "--mainExe",
  `SlideFiller${exe}`,
  "--channel",
  target,
  "--runtime",
  target,
  "--releaseNotes",
  notes,
  "--delta",
  "None",
  "--icon",
  join(desktop, "src-tauri/icons", icon),
  "--outputDir",
  folder,
  // The app is one portable package: there is no installer.
  ...(system === "linux" ? ["--categories", "Office;Presentation"] : ["--noInst"]),
  ...(system === "osx" ? ["--plist", plist] : []),
);
