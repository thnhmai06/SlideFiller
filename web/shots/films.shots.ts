/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: films.shots.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { copyFile, readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { expect, type Page } from "../../clients/desktop/e2e/test";
import { en } from "../../clients/desktop/src/i18n/en";
import { vi } from "../../clients/desktop/src/i18n/vi";
import { filmed, startCamera } from "./home/camera";
import { Hand } from "./home/hand";

const SITE = resolve(import.meta.dirname, "../../docs/guide/static");
const HEIGHT = 720;
/** Where the part that is shown stands below the header and the title of its template slide. */
const TOP = 142;

const LANGUAGES = [
  {
    language: "en",
    words: en,
    workbook: "Staff.xlsx",
    template: "TeamCard.pptx",
    text: "Name",
    spare: "Email",
    picture: "Photo",
  },
  {
    language: "vi",
    words: vi,
    workbook: "NhanSu.xlsx",
    template: "TheNhanSu.pptx",
    text: "Họ tên",
    spare: "Email",
    picture: "Ảnh",
  },
];

const films = filmed.extend<{ language: string }>({
  language: ["en", { option: true }],
  page: async ({ page, language }, use) => {
    await page.addInitScript(
      (language) => localStorage.setItem("preferences", JSON.stringify({ language, theme: "light" })),
      language,
    );
    await use(page);
  },
});

/** Shows the file that the pointer carries, or nothing. The desktop draws it, and there is none here. */
const carry = (app: Page, name: string | null) =>
  app.evaluate((name) => {
    document.getElementById("carried")?.remove();
    if (!name) return;
    const file = document.createElement("div");
    file.id = "carried";
    file.textContent = name;
    file.style.cssText =
      "position:fixed;left:18px;top:22px;z-index:9999;pointer-events:none;padding:8px 14px;border-radius:8px;background:#fff;color:#111;font:600 14px system-ui,sans-serif;white-space:nowrap;box-shadow:0 4px 16px rgb(0 0 0/.3)";
    file.hidden = true;
    document.body.append(file);
    addEventListener("mousemove", ({ clientX, clientY }) => {
      file.hidden = false;
      file.style.transform = `translate(${clientX}px,${clientY}px)`;
    });
  }, name);

for (const { language, words, workbook, template, text, spare, picture } of LANGUAGES)
  films.describe(language, () => {
    films.use({ language });

    films("films the parts of the documentation", async ({ app, files }) => {
      films.setTimeout(300_000);
      const { create, rules } = words;
      for (const name of await readdir(join(SITE, "../samples")))
        if (name === workbook || name === template)
          await copyFile(join(SITE, "../samples", name), join(files.documents, name));
      const button = (name: string | RegExp) => app.getByRole("button", { name }).first();
      const step = (number: number, name: string) => button(new RegExp(`^${number} ${name}`));
      const hand = new Hand(app);
      const film = async (name: string, act: () => Promise<void>) => {
        const camera = await startCamera();
        await hand.rest(600);
        await act();
        await hand.rest(1_200);
        await camera.stop(join(SITE, "img", language, name), { height: HEIGHT, poster: false });
      };

      await expect(app.locator(".kit-splash")).toHaveCount(0);
      await app.addStyleTag({ content: ".kit { min-height: 0 }" });
      // The folder of the test says nothing to a reader.
      await app.evaluate(
        ([from, to]) => {
          const hide = () => {
            for (const input of document.querySelectorAll("input"))
              if (input.value.includes(from)) input.value = input.value.replace(from, to);
            const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
            for (let text = texts.nextNode(); text; text = texts.nextNode())
              if (text.nodeValue?.includes(from)) text.nodeValue = text.nodeValue.replace(from, to);
            requestAnimationFrame(hide);
          };
          hide();
        },
        [files.documents, "/home/laura/Documents"],
      );
      await hand.show();

      await film("drop-files", async () => {
        const zone = app.locator(".sg-drop");
        for (const [name, target, shown] of [
          [template, zone, step(1, create.steps.template)],
          [workbook, step(1, create.steps.template), app.locator(".kit-book")],
        ] as const) {
          // It comes from beside the app, where the window of the files would be.
          await hand.point(app.locator("body"), [0.97, 0.5]);
          await carry(app, name);
          await files.over();
          await hand.point(target, [0.5, 0.4]);
          await hand.rest(500);
          await files.drop([join(files.documents, name)]);
          await carry(app, null);
          await expect(shown).toBeVisible({ timeout: 20_000 });
          await hand.rest(1_600);
        }
      });

      await hand.click(step(3, create.steps.texts));
      await hand.bring(step(3, create.steps.texts), TOP);
      const box = app.getByRole("combobox", { name: rules.text.columnsFor(text), exact: true });
      const tags = app.locator(".sg-tags", { has: box });
      await hand.bring(box, 250);
      await film("columns", async () => {
        await hand.click(tags.getByRole("button", { name: spare, exact: true }));
        await hand.rest(500);
        await hand.click(tags.getByRole("button", { name: text, exact: true }));
        await hand.rest(700);
        await hand.drag(tags.locator(`[data-tag="${text}"]`), tags.locator(`[data-tag="${spare}"]`), [0.15, 0.5]);
        await hand.rest(900);
        await hand.click(tags.locator(`[data-tag="${spare}"] .sg-tag__rank`));
      });

      await hand.click(step(4, create.steps.pictures));
      await hand.bring(step(4, create.steps.pictures), TOP);
      const shape = button(rules.shapes.pick(picture));
      await hand.bring(shape, 300);
      await hand.click(shape);
      const columns = app.locator(".sg-tags", {
        has: app.getByRole("combobox", { name: rules.picture.columnsFor(picture), exact: true }),
      });
      await hand.bring(columns, 400);
      await hand.click(columns.getByRole("button", { name: picture, exact: true }));
      const crops = app.locator("[data-crop]");
      const first = crops.first();
      await hand.bring(first, 230);
      await film("crop", async () => {
        const unfold = first.locator("[aria-expanded]").first();
        await hand.click(unfold);
        await hand.bring(first, 230);
        const dot = first.locator(".kit-frame__dot");
        const frame = first.locator(".kit-frame__box");
        await hand.drag(dot, frame, [0.5, 0.75]);
        await hand.rest(500);
        await hand.drag(dot, frame, [0.5, 0.34]);
        await hand.rest(700);
        await hand.click(unfold);
        await hand.rest(400);
        await hand.drag(crops.nth(1).locator(".kit-grip"), first, [0.02, 0.2]);
      });
    });
  });
