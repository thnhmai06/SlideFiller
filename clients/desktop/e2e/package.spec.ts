/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: package.spec.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { once } from "node:events";
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { join, resolve } from "node:path";
import { startRenderer } from "./daemon";
import { expect, test } from "./test";

const DATA = resolve(import.meta.dirname, "../../../daemon/tests/fixtures/data");
const PHOTO = resolve(import.meta.dirname, "../../../assets/logo/app-icon.png");
// The pictures libvips does not read, each with a library of its own.
const PICTURES = resolve(import.meta.dirname, "../../../daemon/tests/fixtures/pictures");

/**
 * `scripts/pack.ts` runs this against the daemon it is about to pack. Code that is not used is cut out of that one, and
 * what was cut by mistake shows only when it is called: so this calls what the daemon does with every library it has.
 */
test("the daemon does all of its work", async ({ daemon }) => {
  test.setTimeout(120_000);
  const ask = async <T>(message: string, body: unknown = {}) => {
    const answer = await daemon.ask(message, body);
    expect(answer, message).toHaveProperty("result");
    return answer.result as T;
  };
  await expect(async () => void (await ask("daemon.getInfo"))).toPass({ timeout: 60_000 });

  await test.step("reads every kind of workbook", async () => {
    const people = { sheets: [{ name: "People", rows: 2, headers: ["Name", "Age"] }] };
    for (const name of ["People.xls", "People.xlsx", "People.xltx"]) {
      expect(await ask("document.workbook.summarize", { path: join(DATA, "formats", name) }), name).toEqual(people);
    }
    const locked = { path: join(DATA, "formats/People-protected.xlsx"), password: "secret" };
    expect(await ask("document.workbook.summarize", locked)).toEqual(people);
    await ask("document.workbook.summarize", { path: join(DATA, "formats/10x10.xlsb") });
    const encrypted = await daemon.ask("document.workbook.summarize", { path: join(DATA, "formats/Encrypted.xls") });
    expect(encrypted.error).toMatchObject({ data: { type: "Workbook.PasswordRequired" } });
  });

  await test.step("draws a slide of a template", async () => {
    const drawn = await new Promise<string>((done) => {
      const renderer = startRenderer(
        daemon.folder,
        join(DATA, "Layouts.pptx"),
        (line) => {
          done(line);
          renderer.end();
        },
        () => done("the renderer ended early"),
      );
      renderer.write(JSON.stringify({ type: "need", slides: [1], first: true }));
    });
    expect(JSON.parse(drawn)).toMatchObject({ type: "drawn", slide: 1 });
    expect(statSync(JSON.parse(drawn).path).size).toBeGreaterThan(1000);
  });

  await test.step("keeps a setting", async () => {
    await ask("settings.update", { performance: { maxConcurrentWorksheets: 3 } });
    expect(await ask("settings.get")).toMatchObject({ settings: { performance: { maxConcurrentWorksheets: 3 } } });
  });

  await test.step("fills charts and notes, and crops pictures from the network", async () => {
    const served: Record<string, string> = {
      "/photo.png": PHOTO,
      "/photo.heic": join(PICTURES, "rotated.heic"),
      "/photo.bmp": join(PICTURES, "drawing.bmp"),
    };
    const server = createServer((request, response) =>
      response.end(readFileSync(served[new URL(request.url ?? "", "http://127.0.0.1").pathname])),
    );
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const photo = `http://127.0.0.1:${(server.address() as AddressInfo).port}/photo`;
    const workbook = join(daemon.folder, "People.csv");
    writeFileSync(
      workbook,
      `Name,Photo\nAn,${photo}.png?1\nBình,${photo}.png?2\nChi,${photo}.heic\nDũng,${photo}.bmp\n`,
    );
    const middle = { x: 0.5, y: 0.5 };
    const anchor = (anchorType: string) => ({ type: "Anchor", anchorRatio: middle, pivot: middle, anchorType });
    const mapping = (template: string, slide: number, shape: string, placeholder: string, crops: unknown[]) => ({
      sources: [{ workbook: { path: workbook }, worksheet: "People" }],
      template: { path: join(DATA, template), slide },
      texts: [{ placeholders: [placeholder], columns: ["Name"] }],
      images: [{ shapes: [shape], columns: ["Photo"], crops }],
      fillNotes: true,
    });
    await ask("generation.run", {
      name: "Package",
      saveFolder: join(daemon.folder, "out"),
      presentationType: "Pptx",
      allowLocalPaths: false,
      recipe: {
        mappings: [
          mapping("Layouts.pptx", 1, "InnerPicture", "name", [anchor("Face"), anchor("Image")]),
          mapping("Template.pptx", 1, "Picture 7", "Provider", [{ type: "Interest", interestType: "All" }]),
        ],
      },
    });
    const run = async () => (await ask<{ runs: { status: string; logPath: string }[] }>("run.list")).runs[0];
    await expect.poll(async () => (await run())?.status, { timeout: 60_000 }).toMatch(/Complete|Failed/);
    const { status, logPath } = await run();
    expect(status).toBe("Complete");
    const lines = readFileSync(logPath, "utf8").trim().split("\n");
    const warnings = lines.map((line) => JSON.parse(line)).filter(({ level }) => level === "Warning");
    // The templates have placeholders that get no column here. Every other text and picture is in its place.
    expect(new Set(warnings.map(({ content }) => content.type))).toEqual(new Set(["Item.Unbound"]));
    server.close();
  });

  await daemon.ask("daemon.shutdown", {}).catch(() => {});
  expect(await daemon.exited()).toBe(0);
});
