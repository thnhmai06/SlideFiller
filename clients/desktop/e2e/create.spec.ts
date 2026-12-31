/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: create.spec.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { expect, test } from "./test";

const fixtures = resolve("../../daemon/tests/fixtures/data");

test("adds workbooks to a template slide, reads their worksheets and says what a path lacks", async ({
  app,
  files,
}) => {
  await expect(app.getByRole("heading", { name: "New" })).toBeVisible();
  files.next([`${fixtures}/Template.pptx`]);
  await app.getByRole("button", { name: "Add template file" }).click();
  await app.getByRole("button", { name: /^2\s*Data/ }).click();
  files.next([`${fixtures}/Data.xlsx`, `${fixtures}/formats/People-protected.xlsx`]);
  await app.getByRole("button", { name: "Add workbook" }).click();

  // The second one has a password.
  const locked = app.getByRole("region", { name: "People-protected.xlsx" });
  await locked.getByLabel("Workbook password").fill("secret");
  await locked.getByRole("button", { name: "Unlock" }).click();
  await expect(locked.getByRole("checkbox", { name: /^Use worksheet/ }).first()).toBeChecked();
  await locked.getByRole("button", { name: "Preview" }).first().click();
  await expect(
    locked
      .getByRole("region", { name: /^Preview of/ })
      .getByRole("row")
      .nth(1),
  ).toBeVisible();

  // One workbook is open at a time.
  const data = app.getByRole("region", { name: "Data.xlsx" });
  await data.getByRole("button", { name: /^Data\.xlsx/ }).click();
  const path = data.getByRole("textbox", { name: "Workbook file path" });
  await path.fill("People.xlsx");
  await path.press("Enter");
  await expect(app.getByText("Enter a full path")).toBeVisible();

  await path.fill(`${fixtures}/Nothing.xlsx`);
  await path.press("Enter");
  await expect(app.getByText("The file does not exist or cannot be reached.")).toBeVisible();
});

test("runs what was prepared, and the presentation is there", async ({ app, files }) => {
  files.next([`${fixtures}/Template.pptx`]);
  await app.getByRole("button", { name: "Add template file" }).click();
  await expect(app.getByRole("button", { name: /^Slide 2/ })).toBeVisible();
  await app.getByRole("button", { name: /^2\s*Data/ }).click();
  files.next([`${fixtures}/Data.xlsx`]);
  await app.getByRole("button", { name: "Add workbook" }).click();

  await app.getByRole("button", { name: /Replace Text/ }).click();
  const columns = app.getByRole("combobox", { name: "Columns filling Provider" });
  await columns.fill("Provider");
  await columns.press("Enter");

  const run = app.getByRole("button", { name: "Run", exact: true });
  await expect(run).toBeDisabled(); // there is no save folder yet
  await app.getByRole("textbox", { name: "Save folder" }).fill(files.documents);
  await expect(run).toBeEnabled();

  // The daemon takes its time with the run.
  await app.evaluate(() => {
    const page = window as unknown as { bridgeWrite: (message: string) => Promise<void>; answer: () => void };
    const write = page.bridgeWrite;
    page.bridgeWrite = (message) =>
      message.includes('"generation.run"')
        ? new Promise((done) => {
            page.answer = () => done(write(message));
          })
        : write(message);
  });
  await run.click();
  await app.waitForFunction(() => "answer" in window);
  await expect(app.getByRole("textbox", { name: "Save folder" })).toBeDisabled();
  await app.getByRole("button", { name: /^2\s*Data/ }).click(); // a step still opens
  await expect(app.getByRole("region", { name: "Data.xlsx" })).toBeVisible();
  await expect(app.getByRole("button", { name: "Add workbook" })).toBeDisabled();
  await app.evaluate(() => (window as unknown as { answer: () => void }).answer());
  await expect(app.getByRole("heading", { name: "Progress" })).toBeVisible();
  const made = join(files.documents, "Template/Data/Data.pptx");
  await expect.poll(() => existsSync(made), { timeout: 20_000 }).toBe(true);
});
