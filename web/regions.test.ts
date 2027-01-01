/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: regions.test.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (path: string) => readFileSync(join(import.meta.dirname, path), "utf8");
const GUIDES = { English: "../docs/guide/en", Vietnamese: "../docs/guide/vi" };

const app = read("../clients/desktop/src/features/create/crop-editor.tsx");
const smartcrop = app.match(/SMARTCROP = "(.+)"/)?.[1];
const links = [...app.matchAll(/^ {2}(\w+): "(L\d+-L\d+)",/gm)].map(([, type, lines]) => [type, smartcrop + lines]);

for (const [language, folder] of Object.entries(GUIDES))
  test(`${language}: the region types have the descriptions and links of the app`, () => {
    const words = read(`../clients/desktop/src/i18n/${language === "English" ? "en" : "vi"}/rules.ts`);
    const expected = links.map(([type, link]) => [type, words.match(`\\n {6}${type}: "(.+)",`)?.[1] ?? "", link]);
    const rows = read(`${folder}/features/new/template-slide/pictures/crops/region.md`).matchAll(/^\| \*\*(\w+)\*\* \| (.+) \| \[.+\]\((https:.+smartcrop.+)\) \|$/gm);
    expect(links).toHaveLength(5);
    expect([...rows].map(([, ...cells]) => cells)).toEqual(expected);
  });
