/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: overview.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { Page } from "../../clients/desktop/e2e/test";

const LOGO = resolve(import.meta.dirname, "../../assets/logo/app-icon.png");

export interface Overview {
  /** The labels above the workbook, the template and each slide. */
  labels: { workbook: string; template: string; slide: (n: number) => string };
  /** The names of the columns, then the first two rows. */
  table: string[][];
  /** The line above the name on every slide, and the last line of the slides of the first two rows. */
  title: string;
  emails: string[];
  /** Pictures of the template and of the slides of the first two rows. */
  template: string;
  slides: string[];
}

const COLORS = ["#1e90ff", "#e0761a"];
const picture = async (path: string) => `data:image/png;base64,${(await readFile(path)).toString("base64")}`;
const line = (d: string, color: string, mark: string) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="3" marker-end="url(#${mark})"/>`;
const head = (id: string, color: string) =>
  `<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 10 5 0 10z" fill="${color}"/></marker>`;

/** The text lines of the sample template: top, size and colour in its 1280 x 720 pixels. */
const LINES = [
  [104, 27, "#1e90ff;font-weight:700"],
  [205, 72, "#111b61;font-weight:700"],
  [330, 40, "#5b6270"],
  [468, 29, "#5b6270"],
  [531, 29, "#5b6270"],
] as const;

/**
 * A slide with its texts written by the browser over those of the preview, which puts some Vietnamese letters above the line.
 */
const card = (image: string, texts: string[], left: number, top: number, width: number) => `
  <div class="slide" style="left:${left}px;top:${top}px;width:${width}px;height:${(width * 9) / 16}px">
    <img src="${image}">
    <div style="transform:scale(${width / 1280})">
      <i></i>${LINES.map(([y, size, look], i) => `<span style="top:${y + 5}px;font-size:${size}px;color:${look}">${texts[i]}</span>`).join("")}
    </div>
  </div>`;

/** Draws how a workbook and a template become slides, over the page, whose fonts it uses. */
export async function drawOverview(
  page: Page,
  { labels, table, title, emails, template, slides }: Overview,
  path: string,
) {
  const [names, ...rows] = table;
  const badge = (n: number) => `<b class="badge" style="background:${COLORS[n]}">${n + 1}</b>`;
  const cells = (row: string[]) => row.map((cell) => `<td>${cell}</td>`).join("");
  const html = `
    <style>
      #overview { position: fixed; inset: 0 auto auto 0; z-index: 9999; width: 1200px; height: 590px; background: #f4f6f9; color: #111b5e; font-size: 16px; }
      #overview > * { position: absolute; }
      #overview p { margin: 0; font-weight: 600; display: flex; gap: 8px; align-items: center; height: 24px; }
      #overview .slide { overflow: hidden; border-radius: 8px; box-shadow: 0 0 0 1px #cfd6e0, 0 4px 14px #111b5e1f; }
      #overview .slide > * { position: absolute; top: 0; left: 0; width: 100%; height: 100%; }
      #overview .slide > div { left: 37.6%; width: 799px; height: 720px; background: #fff; transform-origin: 0 0; }
      #overview .slide span { position: absolute; left: 85px; font-family: Arial, "Liberation Sans"; line-height: 1.15; white-space: nowrap; }
      #overview .slide i { position: absolute; left: 85px; top: 432px; width: 154px; height: 7px; background: #1e90ff; }
      #overview table { width: 490px; border-collapse: collapse; background: #fff; font-size: 15px; white-space: nowrap; }
      #overview td { border: 1px solid #cfd6e0; padding: 9px 7px; }
      #overview .names { background: #e6eaf0; font-weight: 600; }
      #overview .badge { display: inline-grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; color: #fff; font-size: 14px; }
    </style>
    <p style="left:32px;top:32px">${labels.workbook}</p>
    <table style="left:32px;top:62px">
      <tr class="names"><td></td>${cells(names)}</tr>
      ${rows.map((row, n) => `<tr style="background:${COLORS[n]}1f"><td>${badge(n)}</td>${cells(row)}</tr>`).join("")}
    </table>
    <p style="left:32px;top:277px">${labels.template}</p>
    ${card(await picture(template), [title, ...[...names.slice(0, 3), "Email"].map((name) => `{{{${name}}}}`)], 32, 307, 444)}
    <svg style="inset:0" width="1200" height="590">
      ${head("in", "#111b5e")}${COLORS.map((color, n) => head(`out${n}`, color)).join("")}
      ${line("M532 124 C595 124 635 160 635 240", "#111b5e", "in")}
      ${line("M486 432 C580 432 635 420 635 350", "#111b5e", "in")}
      ${line("M688 282 C734 282 704 174 758 174", COLORS[0], "out0")}
      ${line("M688 308 C734 308 704 444 758 444", COLORS[1], "out1")}
    </svg>
    <img style="left:588px;top:248px;width:94px" src="${await picture(LOGO)}">
    ${(await Promise.all(slides.map(picture)))
      .map(
        (slide, n) => `<p style="left:768px;top:${32 + n * 270}px">${badge(n)}${labels.slide(n + 1)}</p>
          ${card(slide, [title, ...rows[n].slice(0, 3), emails[n]], 768, 62 + n * 270, 400)}`,
      )
      .join("")}`;
  await page.setViewportSize({ width: 1200, height: 590 });
  await page.evaluate(async (html) => {
    document.getElementById("overview")?.remove();
    const root = document.createElement("div");
    root.id = "overview";
    root.innerHTML = html;
    document.body.append(root);
    await Promise.all([...root.querySelectorAll("img")].map((img) => img.decode()));
  }, html);
  await page.locator("#overview").screenshot({ path });
}
