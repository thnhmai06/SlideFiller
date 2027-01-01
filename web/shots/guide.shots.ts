/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: guide.shots.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { copyFile, mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { startRenderer } from "../../clients/desktop/e2e/daemon";
import { expect, type Page, test } from "../../clients/desktop/e2e/test";
import { en } from "../../clients/desktop/src/i18n/en";
import { vi } from "../../clients/desktop/src/i18n/vi";
import { drawMarks, type Mark } from "./marks";
import { drawOverview, type Overview } from "./overview";

const SITE = resolve(import.meta.dirname, "../../docs/guide/static");
const README = resolve(import.meta.dirname, "../../assets/readme");
/** The files the guide offers. `GUIDE_SAMPLES` is a copy of them with other picture links, for when the site is not there. */
const SAMPLES = process.env.GUIDE_SAMPLES ?? join(SITE, "..", "samples");

type Part = ReturnType<Page["locator"]>;

const VIEWPORT = { width: 1200, height: 860 };

const GUIDES = [
  {
    language: "en",
    words: en,
    workbook: "Staff.xlsx",
    template: "TeamCard.pptx",
    another: "Certificate.pptx",
    texts: ["Name", "Role", "City", "Email"],
    picture: "Photo",
    sheet: "Design",
    overview: {
      labels: { workbook: "Workbook", template: "Template", slide: (n: number) => `Slide from row ${n}` },
      table: [
        ["Name", "Role", "City", "Photo"],
        ["Laura Bennett", "Product Designer", "Lisbon", "https://…"],
        ["Marcus Reed", "Illustrator", "Dublin", "https://…"],
      ],
      title: "MEET THE TEAM",
      emails: ["laura@example.com", "marcus@example.com"],
    },
  },
  {
    language: "vi",
    words: vi,
    workbook: "NhanSu.xlsx",
    template: "TheNhanSu.pptx",
    another: "GiayKhen.pptx",
    texts: ["Họ tên", "Chức vụ", "Thành phố", "Email"],
    picture: "Ảnh",
    sheet: "Thiết kế",
    overview: {
      labels: { workbook: "File dữ liệu", template: "Mẫu", slide: (n: number) => `Slide từ hàng ${n}` },
      table: [
        ["Họ tên", "Chức vụ", "Thành phố", "Ảnh"],
        ["Nguyễn Thu Hà", "Thiết kế sản phẩm", "Hà Nội", "https://…"],
        ["Trần Minh Đức", "Họa sĩ minh họa", "Huế", "https://…"],
      ],
      title: "ĐỘI NGŨ",
      emails: ["ha@example.com", "duc@example.com"],
    },
  },
];

/** The README shows people of a run whose workbook is not in the repository. */
const README_OVERVIEW: Overview = {
  labels: GUIDES[0].overview.labels,
  table: [
    ["Name", "Role", "City", "Photo"],
    ["Laura Bennett", "Product Designer", "Lisbon", "https://…"],
    ["Marcus Reed", "Software Engineer", "Toronto", "https://…"],
  ],
  title: GUIDES[0].overview.title,
  emails: GUIDES[0].overview.emails,
  template: join(README, "template-1.png"),
  slides: [join(README, "result-1.png"), join(README, "result-2.png")],
};

const shots = test.extend<{ language: string }>({
  language: ["en", { option: true }],
  page: async ({ page, language }, use) => {
    await page.addInitScript(
      (language) => localStorage.setItem("preferences", JSON.stringify({ language, theme: "light" })),
      language,
    );
    await use(page);
  },
});

for (const { language, words, workbook, template, another, texts, picture, sheet, overview } of GUIDES) {
  shots.describe(language, () => {
    shots.use({ language, viewport: VIEWPORT });

    shots("takes the pictures of the guide", async ({ app, daemon, files }) => {
      shots.setTimeout(120_000);
      const folder = join(SITE, "img", language);
      await mkdir(folder, { recursive: true });
      /** `marks` get the numbers of the table that stands below the picture. */
      const shot = async (name: string, what: Page | Part = app, marks: Mark[] = []) => {
        await app.mouse.move(0, 0);
        await app.waitForTimeout(700); // the folds and fades end
        // The folder of the test says nothing to a reader.
        await app.evaluate(
          ([from, to]) => {
            for (const input of document.querySelectorAll("input")) input.value = input.value.replace(from, to);
            const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
            for (let text = texts.nextNode(); text; text = texts.nextNode())
              if (text.nodeValue?.includes(from)) text.nodeValue = text.nodeValue.replace(from, to);
          },
          [files.documents, "/home/laura/Documents"],
        );
        const clear = marks.length ? await drawMarks(app, marks, what === app ? undefined : (what as Part)) : undefined;
        await what.screenshot({ path: name.endsWith(".png") ? name : join(folder, `${name}.png`) });
        await clear?.();
      };
      /** A picture of the whole window for the README, which is in English. */
      const readme = async (name: string, height: number) => {
        if (language !== "en") return;
        const before = app.viewportSize() ?? VIEWPORT;
        await app.setViewportSize({ width: 1200, height });
        await shot(join(README, `${name}.png`));
        await app.setViewportSize(before);
      };
      const button = (name: string | RegExp) => app.getByRole("button", { name }).first();
      const { create, rules, shell } = words;
      /** Opens a step, takes its picture and closes it. */
      const step = async (number: number, name: string, prepare: () => Promise<Mark[]>) => {
        const head = button(new RegExp(`^${number} ${name}`));
        if ((await head.getAttribute("aria-expanded")) !== "true") await head.click();
        const marks = await prepare();
        await shot(`step-${number}`, app.locator(".sg-disc").filter({ has: head }).last(), marks);
        await head.click();
      };

      await expect(app.getByRole("heading", { name: create.title })).toBeVisible();
      await expect(app.locator(".kit-splash")).toHaveCount(0);
      await shot("new-empty");
      const tab = (name: string) => app.getByRole("tab", { name: new RegExp(`^${name}`) });
      const top = (name: string) => button(new RegExp(`^${name}`));

      for (const name of [workbook, template]) await copyFile(join(SAMPLES, name), join(files.documents, name));
      const slides = join(files.documents, "Slides");
      files.next([join(files.documents, template)]);
      await button(create.addBox).click();
      await app.getByRole("textbox", { name: create.folder, exact: true }).fill(slides);
      await app.setViewportSize({ width: 1200, height: 2100 });
      const footer = app.locator(".sg-footbar");
      const totals = footer.locator(".sg-footbar__sum");
      const run = footer.getByRole("button", { name: create.footer.run, exact: true });
      await shot("run-problem", footer, [
        totals,
        footer.locator(".kit-jump--warn"),
        footer.locator(".kit-jump--block"),
        run,
      ]);

      const box = app.locator(".kit-box");
      const dialog = app.getByRole("dialog");
      await step(1, create.steps.template, async () => {
        await expect(app.locator(".sg-thumb img.sg-canvas__picture").first()).toBeVisible({ timeout: 20_000 });
        const preview = button(rules.template.preview);
        await preview.click();
        await expect(dialog.locator("img.sg-canvas__picture")).toBeVisible({ timeout: 20_000 });
        const lists = dialog.locator(".kit-peek__side .kit-sec");
        const tools = dialog.locator(".kit-peek__tools");
        await shot("preview", dialog, [
          dialog.locator(".kit-peek__frame"),
          lists.first(),
          lists.last(),
          dialog.getByRole("slider"),
          dialog.locator(".kit-peek__use"),
          dialog.locator(".kit-peek__save"),
          [tools, 0.6, 0],
        ]);
        await app.keyboard.press("Escape");
        await preview.blur();
        return [app.locator(".kit-pathrow"), app.locator(".kit-slidepick .kit-sec"), preview];
      });
      await step(2, create.steps.data, async () => {
        files.next([join(files.documents, workbook)]);
        await button(create.add).click();
        const preview = button(create.data.preview);
        await preview.click();
        return [
          button(create.add),
          app.locator(".kit-book .kit-pathrow"),
          app.locator(".kit-selectall"),
          app.locator(".kit-sheet__head [role=checkbox], .kit-sheet__head input[type=checkbox]"),
          app.locator(".kit-filter"),
          preview,
        ];
      });
      const fillTexts = async () => {
        for (const name of texts) {
          const columns = app.getByRole("combobox", { name: rules.text.columnsFor(name) });
          await columns.fill(name);
          await columns.press("Enter");
          await columns.blur();
        }
      };
      await step(3, create.steps.texts, async () => {
        await fillTexts();
        // A second column on the first placeholder, for the page about the box.
        const first = app.locator(".kit-rule").first();
        const columns = first.getByRole("combobox");
        await columns.fill(texts[3]);
        await columns.press("Enter");
        await columns.blur();
        await shot("column-box", first.locator(".sg-tags").first(), [
          [first.locator("[data-tag]").last(), 1.22, 0.5],
          [columns, 0.1, 0.1],
          [first.locator(".sg-tags__sugg button").last(), 1.22, 0.5],
        ]);
        await first.locator("[data-tag]").last().locator(".sg-tag__num").click();
        await columns.blur();
        return [
          first.locator(".kit-rule__ph"),
          first.locator(".sg-tags"),
          app.locator(".kit-rules .kit-find"),
          app.locator(".kit-tiplink"),
        ];
      });
      await step(4, create.steps.pictures, async () => {
        await button(rules.shapes.pick(picture)).click();
        const columns = app.getByRole("combobox", { name: rules.picture.columnsFor(picture) });
        await columns.fill(picture);
        await columns.press("Enter");
        await columns.blur();
        const crops = app.locator("[data-crop]");
        const crop = crops.first();
        const fold = (crop: Part) => crop.locator("[aria-expanded]").first().click();
        await fold(crop);
        const choice = (crop: Part, index: number) => crop.locator(".sg-dropdown").nth(index);
        const numbers = crop.locator(".kit-roi__nums");
        await shot("crop", crop, [
          choice(crop, 0),
          choice(crop, 1),
          choice(crop, 2),
          [numbers.getByRole("button", { name: rules.crop.resetAnchor }), 1.4, 0.5],
          [numbers.getByRole("button", { name: rules.crop.resetPivot }), 1.4, 0.5],
          crop.locator(".kit-face"),
          crop.locator(".kit-frame"),
        ]);
        await readme("new", 2245);
        await fold(crop);
        await fold(crops.last());
        const region = crops.last();
        await shot("region", region, [choice(region, 0), choice(region, 1), region.locator(".kit-region")]);
        await fold(region);
        return [
          app.locator(".kit-imgstep__canvas"),
          app.locator(".kit-imgstep__shapes"),
          app.locator(".kit-source"),
          crops.first(),
        ];
      });
      await step(5, create.steps.output, async () => {
        const file = app.locator(".sg-preflight").first();
        return [
          file.locator(".sg-preflight__icon"),
          file.locator(".sg-preflight__path"),
          [file.locator(".kit-sheetgo"), 1.35, 0.5],
          [file.locator(".sg-preflight__aside"), -0.27, 0.5],
        ];
      });
      const head = box.locator(".sg-disc__head").first();
      await shot("template-slide", box, [
        head.locator(".sg-disc__title"),
        head.locator(".sg-disc__sum"),
        button(create.box.copy),
        head.locator(".kit-destroy"),
        box.locator(".kit-steps"),
      ]);
      await app.setViewportSize(VIEWPORT);
      await shot("new-ready");
      const options = app.locator(".kit-inputs");
      await shot("interface", app, [
        tab(shell.create),
        tab(shell.progress),
        tab(shell.results),
        app.locator(".kit-themebtn"),
        top(shell.docs),
        top(shell.about),
        top(shell.settings),
      ]);
      await shot("new", app, [options, app.locator(".kit-bookshead"), box, footer, button(create.clearAll)]);
      await shot("run-info", options, [
        options.locator(".kit-inputs__name"),
        options.locator(".kit-inputs__folder"),
        options.getByRole("radiogroup"),
        options.locator(".kit-inputs__local"),
      ]);
      await shot("run-ready", footer);
      await app.setViewportSize({ width: 1200, height: 2100 });
      const other = join(files.documents, another);
      await copyFile(join(SAMPLES, template), other);
      files.next([other]);
      await button(create.addBox).click();
      const added = box.nth(1);
      await expect(added.locator(".sg-thumb img.sg-canvas__picture").first()).toBeVisible({ timeout: 20_000 });
      for (const one of await box.all()) {
        const fold = one.locator(".sg-disc__btn").first();
        if ((await fold.getAttribute("aria-expanded")) === "true") await fold.click();
      }
      const books = app.locator(".kit-books");
      await shot("template-slides", books, [
        books.locator(".kit-bookshead strong"),
        books.locator(".kit-bookshead .kit-find"),
        box,
        books.locator(".sg-drop"),
      ]);
      await added.locator(".kit-destroy").click();
      await expect(box).toHaveCount(1);
      await box.locator(".sg-disc__btn").first().click();
      await app.setViewportSize(VIEWPORT);

      // One worksheet after the other, and slow enough to be seen at work.
      await daemon.ask("settings.update", {
        network: { maxBytesPerSecond: 250_000 },
        performance: { maxConcurrentWorksheets: 1 },
      });
      await run.click();
      // The run, its template slide, its workbook and its worksheet, each inside the one before. A run is named after its template.
      const name = template.replace(".pptx", "");
      const book = workbook.replace(".xlsx", "");
      const row = (name: string) => app.getByRole("button", { name, exact: true });
      const open = async () => {
        for (const item of [row(name).first(), row(name).last(), row(book), row(sheet)])
          if ((await item.getAttribute("aria-expanded")) !== "true") await item.click();
      };
      await open();
      await expect(app.getByText("04/04")).toBeVisible({ timeout: 40_000 });
      // The second worksheet is nearly at a standstill, so it is still at work in the pictures.
      await daemon.ask("settings.update", { network: { maxBytesPerSecond: 100 } });
      await app.setViewportSize({ width: 1200, height: 1260 });
      const list = app.locator(".kit-page:visible");
      const log = list.locator(".kit-log");
      await shot("progress", app, [
        list.locator(".kit-finder"),
        list.locator(".kit-run__actions"),
        list.locator('[data-level="0"]'),
        list.locator(".kit-run__rows"),
        log,
      ]);
      const line = list.locator('[data-level="1"]').first();
      await shot("run-row", line, [
        line.locator(".kit-grip"),
        line.locator(".kit-run__title"),
        line.locator(".kit-run__files button"),
        line.locator(".sg-pill"),
        line.locator(".kit-run__slides"),
        line.locator(".kit-run__ctl button"),
      ]);
      const firstRow = row(words.log.rows.name("1"));
      await firstRow.click();
      await readme("progress", 1410);
      await firstRow.click();
      await app.setViewportSize(VIEWPORT);
      const { frame } = words.runs;
      await app.getByRole("button", { name: frame.choose, exact: true }).click();
      await app.getByRole("checkbox", { name: frame.chooseAll }).check();
      await shot("progress-choose", app.locator(".kit-run__pin"));
      await app.keyboard.press("Escape");
      await daemon.ask("settings.update", { network: { maxBytesPerSecond: 0 } });
      await expect(app.getByText("07/07").first()).toBeVisible({ timeout: 30_000 });
      await app.getByRole("tab", { name: new RegExp(shell.results) }).click();
      await open();
      await list.evaluate((page) => page.scrollTo(0, 0));
      await shot("results", app, [
        list.locator(".kit-finder"),
        button(frame.choose),
        list.locator(".kit-run__actions button").last(),
        list.locator(".kit-day__head"),
        list.locator('[data-level="0"]'),
      ]);
      await app.setViewportSize({ width: 1200, height: 1400 });
      await row(words.log.rows.name("1")).click();
      const rows = list.locator(".kit-run__rows").last();
      const second = rows.locator(".kit-run__row").nth(1);
      await shot("rows", rows, [
        second.locator(".kit-run__slide"),
        second.locator(".kit-run__title"),
        second.locator(".sg-pill"),
      ]);
      // The log of the worksheet, before that of the row.
      const whole = list.locator(".kit-log").nth(-2);
      await whole.locator(".kit-log__fold").click();
      await shot("log", whole, [
        whole.locator(".kit-log__head button").last(),
        whole.locator(".kit-log__fold"),
        whole.locator(".kit-log__lines"),
      ]);
      await app.setViewportSize(VIEWPORT);

      await button(new RegExp(`^${shell.settings}`)).click();
      await shot("settings", app, [
        dialog.locator(".kit-set__rail"),
        ...[words.settings.reset, words.settings.discard, words.settings.save].map((name) =>
          dialog.getByRole("button", { name, exact: true }),
        ),
      ]);
      await app.keyboard.press("Escape");
      await button(new RegExp(`^${shell.about}`)).click();
      await app.setViewportSize({ width: 1200, height: 1500 });
      await shot("about", dialog, [
        dialog.locator(".kit-links"),
        dialog.locator(".kit-verline"),
        dialog.locator(".kit-updwrap"),
        dialog.locator(".kit-sup"),
        dialog.locator(".kit-credit"),
      ]);

      if (language === "en") {
        await app.keyboard.press("Escape");
        for (const other of ["Office directory", "New hires"]) {
          await app.getByRole("tab", { name: new RegExp(`^${shell.create}`) }).click();
          await app.getByRole("textbox", { name: create.name, exact: true }).fill(other);
          await app.getByRole("textbox", { name: create.folder, exact: true }).fill(join(slides, other));
          files.next([join(files.documents, template)]);
          await button(create.addBox).click();
          files.next([join(files.documents, workbook)]);
          await button(new RegExp(`^2 ${create.steps.data}`)).click();
          await button(create.add).click();
          await button(new RegExp(`^3 ${create.steps.texts}`)).click();
          await fillTexts();
          await app.getByRole("button", { name: create.footer.run, exact: true }).click();
          await expect(app.getByRole("tab", { name: new RegExp(shell.progress), selected: true })).toBeVisible();
          await app.getByRole("tab", { name: new RegExp(shell.results) }).click();
          await expect(row(other)).toBeVisible({ timeout: 30_000 });
        }
        await row(name).first().click();
        await readme("results", 612);
      }

      /** The slides as the app shows them, as picture files. */
      const draw = (path: string, slides: number[]) =>
        new Promise<string[]>((done, fail) => {
          const made: string[] = [];
          const renderer = startRenderer(
            daemon.folder,
            path,
            (line) => {
              const message = JSON.parse(line) as { type: string; slide?: number; path?: string };
              if (message.type !== "drawn") return fail(new Error(line));
              made[slides.indexOf(message.slide as number)] = message.path as string;
              if (Object.keys(made).length < slides.length) return;
              renderer.end();
              done(made);
            },
            () => fail(new Error(`The renderer of ${path} ended early.`)),
          );
          renderer.write(JSON.stringify({ type: "need", slides, first: true }));
        });
      const [drawn] = await draw(join(files.documents, template), [1]);
      await copyFile(drawn, join(folder, "template.png"));
      const made = await draw(join(slides, name, book, `${sheet}.pptx`), [1, 2]);
      await app.keyboard.press("Escape");
      await drawOverview(app, { ...overview, template: drawn, slides: made }, join(folder, "overview.png"));
      if (language === "en") await drawOverview(app, README_OVERVIEW, join(README, "overview.png"));
    });
  });
}
