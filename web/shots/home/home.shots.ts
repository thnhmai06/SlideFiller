/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: home.shots.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import type { TestFiles } from "../../../clients/desktop/e2e/files";
import { expect, type Page } from "../../../clients/desktop/e2e/test";
import { filmed, snap, startCamera } from "./camera";
import { Hand } from "./hand";
import { type Language, STORIES, writeStory } from "./people";

const IMAGES = resolve(import.meta.dirname, "../../home/img");
/** Its path is on the film, so it has a name that says something. */
const FOLDER = join(tmpdir(), "SlideFiller");
/** Where a step stands below the header and the title of its template. */
const TOP = 142;

const shots = filmed.extend<{ language: Language; theme: "light" | "dark" }>({
  language: ["en", { option: true }],
  theme: ["light", { option: true }],
  page: async ({ page, language, theme }, use) => {
    await page.addInitScript((preferences) => localStorage.setItem("preferences", JSON.stringify(preferences)), {
      language,
      theme,
    });
    // Fails when the folder is there, because it is deleted afterwards and may be somebody's.
    mkdirSync(FOLDER);
    mkdirSync(join(FOLDER, "Data"));
    await use(page);
    rmSync(FOLDER, { recursive: true, force: true });
  },
});

/** The parts of the app that the story touches. */
function screen(app: Page, files: TestFiles, language: Language) {
  const story = STORIES[language];
  const { create, rules, shell, log } = story.words;
  const paths = writeStory(story, join(FOLDER, "Data"));
  const button = (name: string | RegExp, exact = false) => app.getByRole("button", { name, exact }).first();
  const step = (number: number, name: string) => button(new RegExp(`^${number} ${name}`));
  const columns = (label: string) => {
    const box = app.getByRole("combobox", { name: label, exact: true });
    const tags = app.locator(".sg-tags", { has: box });
    return {
      box,
      column: (name: string) => tags.getByRole("button", { name, exact: true }),
      chosen: (name: string) => tags.locator(`[data-tag="${name}"]`),
    };
  };
  return {
    app,
    story,
    paths,
    addTemplate: button(create.addBox),
    template: step(1, create.steps.template),
    data: step(2, create.steps.data),
    texts: step(3, create.steps.texts),
    pictures: step(4, create.steps.pictures),
    output: step(5, create.steps.output),
    preview: button(rules.template.preview),
    addBook: button(create.add),
    book(name: string) {
      const card = app.locator(".kit-book").filter({ has: app.getByText(`${name}.xlsx`, { exact: true }) });
      return {
        head: card.locator(".sg-disc__btn").first(),
        preview: card.getByRole("button", { name: create.data.preview, exact: true }).first(),
        table: card.locator(".kit-table").first(),
        use: (sheet: string) => app.getByRole("checkbox", { name: create.data.include(sheet) }),
      };
    },
    run: button(create.footer.run, true),
    text: (name: string) => columns(rules.text.columnsFor(name)),
    picture: columns(rules.picture.columnsFor(story.shape)),
    shape: button(rules.shapes.pick(story.shape)),
    crop: app.locator("[data-crop]").first(),
    files: app.getByRole("group", { name: create.output.list }),
    progress: app.getByRole("tab", { name: new RegExp(shell.progress), selected: true }),
    /** The name of a line of the Progress tab, which unfolds it. */
    line: (name: string) => app.getByRole("button", { name, exact: true }),
    // It follows the row that is being made, so no single row is sure to be on it.
    rows: (sheet: string) => app.getByRole("list", { name: log.rows.of(sheet) }),
    log: (name: string) => app.getByRole("button", { name: log.box.expandOf(name), exact: true }),
    async open() {
      await expect(app.locator(".kit-splash")).toHaveCount(0);
      // The app asks for a window 760 high; the film is 16 : 9.
      await app.addStyleTag({ content: ".kit { min-height: 0 }" });
      await app.getByRole("textbox", { name: create.name, exact: true }).fill(story.run);
      const folder = app.getByRole("textbox", { name: create.folder, exact: true });
      await folder.fill(join(FOLDER, "Slides"));
      await folder.blur();
      await app.waitForTimeout(900);
    },
    pick: (...picked: string[]) => files.next(picked),
  };
}

type Screen = ReturnType<typeof screen>;

/**
 * Steps 1 to 5 of a new run, as a person does them. `shot` is called where the home page takes a picture, and `skip` waits
 * for the app.
 */
async function prepare(
  on: Screen,
  hand: Hand,
  {
    shot = async () => {},
    skip = async (until) => void (await until),
  }: {
    shot?: (name: "texts" | "pictures") => Promise<void>;
    skip?: (until: Promise<unknown>) => Promise<void>;
  },
) {
  const { app, story, paths } = on;
  const { texts, columns } = story;
  const [first] = Object.keys(story.books);

  on.pick(paths.template);
  await hand.click(on.addTemplate);
  await skip(expect(on.preview).toBeVisible({ timeout: 20_000 }));
  await hand.bring(on.template, TOP);
  await skip(expect(app.locator(".sg-thumb img.sg-canvas__picture").first()).toBeVisible({ timeout: 20_000 }));

  await hand.click(on.preview);
  const dialog = app.getByRole("dialog");
  await skip(expect(dialog.locator("img.sg-canvas__picture")).toBeVisible({ timeout: 20_000 }));
  await hand.rest(80);
  await hand.point(dialog.locator(".kit-slide__frame").first());
  await hand.rest(450);
  await hand.click(dialog.locator(".sg-dialog__head button"));
  await expect(dialog).toHaveCount(0);

  await hand.click(on.data);
  await hand.bring(on.data, TOP);
  // The newest workbook stands on top, and the first one of the story is the one that is opened.
  on.pick(...paths.books.toReversed());
  await hand.click(on.addBook);
  const book = on.book(first);
  await skip(expect(book.head).toBeVisible({ timeout: 20_000 }));
  await hand.rest(200);
  if ((await book.head.getAttribute("aria-expanded")) !== "true") await hand.click(book.head);
  await hand.rest(80);
  // The workbooks scroll in a list of their own, so the list comes into place first and then its content.
  const list = app.locator(".kit-books.kit-many");
  await hand.bring(list, 250);
  await hand.scroll(list, book.head, 262);
  await hand.click(book.preview);
  await expect(book.table).toBeVisible();
  await hand.scroll(list, book.table, 330);
  await hand.point(book.table, [0.5, 0.6]);
  await hand.roll(book.table, 260);
  await hand.rest(200);
  const skipped = book.use(story.skipped);
  await hand.scroll(list, skipped, 450);
  await hand.click(skipped);
  await expect(skipped).not.toBeChecked();
  await hand.rest(100);

  await hand.click(on.texts);
  await hand.rest(80);
  await hand.bring(on.texts, TOP);
  const name = on.text(texts.name);
  await hand.bring(name.box, 250);
  await hand.click(name.column(texts.name));
  await hand.click(on.text(texts.role).column(texts.role));
  await hand.click(on.text(texts.city).column(texts.city));
  const email = on.text(texts.email);
  await hand.click(email.column(columns.personal));
  await hand.click(email.column(columns.work));
  await hand.rest(80);
  await hand.drag(email.chosen(columns.work), email.chosen(columns.personal), [0.15, 0.5]);
  await hand.rest(200);
  await shot("texts");

  await hand.click(on.pictures);
  await hand.rest(80);
  await hand.bring(on.pictures, TOP);
  await hand.click(on.shape);
  await hand.rest(200);
  await hand.bring(on.picture.box, 520);
  await hand.click(on.picture.column(columns.photo));
  await hand.rest(80);
  await shot("pictures");
  const unfold = on.crop.locator("[aria-expanded]").first();
  await hand.bring(on.crop, 500);
  await hand.click(unfold);
  await hand.rest(80);
  await hand.bring(on.crop, 250);
  await hand.rest(450);

  await hand.click(on.output);
  await hand.rest(80);
  await hand.bring(on.output, TOP);
  await hand.rest(200);
  await hand.point(on.files, [0.5, 0.4]);
  await hand.roll(on.files, 400);
  await hand.rest(200);
}

/** Unfolds the run, its template slide, the first workbook and its first worksheet, as far as `levels`. */
async function unfold(on: Screen, hand: Hand, levels: number) {
  const [[book, sheets]] = Object.entries(on.story.books);
  const names = [on.story.run, on.story.template.replace(".pptx", ""), book, Object.keys(sheets)[0]];
  for (const name of names.slice(0, levels)) {
    const line = on.line(name).first();
    await expect(line).toBeVisible();
    await hand.click(line);
    // The app itself brings what was opened to the top.
    await hand.rest(300);
    // The line can move away under the pointer when the run ends at that moment.
    if ((await line.getAttribute("aria-expanded")) !== "true") await hand.click(line);
  }
}

for (const language of ["en", "vi"] as const)
  for (const theme of ["light", "dark"] as const) {
    const suffix = `${language}${theme === "dark" ? "-dark" : ""}`;
    shots.describe(suffix, () => {
      shots.use({ language, theme });

      shots("film", async ({ app, daemon, files }) => {
        shots.setTimeout(180_000);
        const on = screen(app, files, language);
        const hand = new Hand(app);
        await on.open();
        await hand.show();
        const camera = await startCamera();
        await hand.rest(300);
        await prepare(on, hand, { skip: camera.skip });

        await hand.click(on.run);
        await camera.skip(expect(on.progress).toBeVisible({ timeout: 20_000 }));
        // Slow enough for the run to be seen at work.
        await daemon.ask("settings.update", { network: { maxBytesPerSecond: 2_300_000 } });
        await hand.rest(300);
        await unfold(on, hand, 4);
        const [sheet] = Object.keys(Object.values(on.story.books)[0]);
        // Early, before the list is long enough to follow the rows that are being made.
        const row = on.rows(sheet).locator('[data-logrow="2"]').getByRole("button").first();
        await hand.click(row);
        await expect(row).toHaveAttribute("aria-expanded", "true");
        // The rest is quick, so nobody waits for the end.
        await daemon.ask("settings.update", { network: { maxBytesPerSecond: 0 } });
        await hand.rest(700);
        const total = app.getByText("44/44").first();
        await expect(total).toBeAttached({ timeout: 60_000 });
        await hand.rest(500);
        await hand.roll(app.locator(".kit-page:visible").first(), -10_000);
        await hand.click(on.log(on.story.run));
        await hand.rest(1_500);
        await camera.stop(join(IMAGES, `demo-${suffix}`));
      });

      shots("pictures", async ({ app, daemon, files }) => {
        shots.setTimeout(240_000);
        const on = screen(app, files, language);
        const hand = new Hand(app);
        const picture = async (name: string) => {
          await hand.hide();
          await app.waitForTimeout(900); // the folds and fades end
          await snap(app, join(IMAGES, `tab-${name}-${suffix}.webp`));
        };
        await on.open();
        await daemon.ask("settings.update", { network: { maxBytesPerSecond: 900_000 } });
        await prepare(on, hand, {
          shot: async (name) => {
            // The whole slide with its chosen shape; the rule below it does not fit beside it.
            if (name === "pictures") await hand.bring(on.app.locator(".kit-slide").filter({ has: on.shape }), 218);
            else await hand.bring(on.text(on.story.texts.name).box, 226);
            await picture(name);
          },
        });

        await hand.click(on.run);
        await expect(on.progress).toBeVisible();
        await unfold(on, hand, 2);
        await expect(app.getByText(/^(2[2-9]|3[0-2])\/44$/).first()).toBeVisible({ timeout: 60_000 });
        // Nearly at a standstill, so the run is still at work in the picture.
        await daemon.ask("settings.update", { network: { maxBytesPerSecond: 100 } });
        await app
          .locator(".kit-page:visible")
          .first()
          .evaluate((page) => page.scrollTo(0, 110));
        await picture("progress");
      });
    });
  }
