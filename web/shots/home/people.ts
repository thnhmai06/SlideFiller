/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: people.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { copyFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { en } from "../../../clients/desktop/src/i18n/en";
import { vi } from "../../../clients/desktop/src/i18n/vi";
import { type Sheet, writeWorkbook } from "./workbook";

const SAMPLES = resolve(import.meta.dirname, "../../../docs/guide/samples");
const PHOTOS = "https://thnhmai06.github.io/SlideFiller/samples/photos";

type Team = {
  first: string[];
  last: string[];
  roles: string[];
  /** Vietnamese names begin with the family name. */
  full: (first: string, last: string) => string;
};

/** What the pictures and the film of the home page show, in each language. */
export const STORIES = {
  en: {
    words: en,
    run: "Team cards 2026",
    template: "TeamCard.pptx",
    texts: { name: "Name", role: "Role", city: "City", email: "Email" },
    columns: { work: "Work email", personal: "Personal email", photo: "Photo" },
    shape: "Photo",
    books: { Staff: { Hanoi: 20, "Da Nang": 8, "Can Tho": 10 }, Contractors: { North: 8, South: 8 } },
    /** The worksheet that is left out. */
    skipped: "Can Tho",
    team: {
      first: ["Laura", "Marcus", "Sofia", "Daniel", "Emma", "Lucas", "Nora"],
      last: ["Bennett", "Reed", "Costa", "Hughes", "Walsh", "Meyer"],
      roles: ["Product Designer", "Illustrator", "Support Engineer", "Accountant", "Software Engineer"],
      full: (first, last) => `${first} ${last}`,
    } satisfies Team as Team,
  },
  vi: {
    words: vi,
    run: "Thẻ nhân sự 2026",
    template: "TheNhanSu.pptx",
    texts: { name: "Họ tên", role: "Chức vụ", city: "Thành phố", email: "Email" },
    columns: { work: "Email công việc", personal: "Email cá nhân", photo: "Ảnh" },
    shape: "Ảnh",
    books: {
      "Nhân viên": { "Hà Nội": 20, "Đà Nẵng": 8, "Cần Thơ": 10 },
      "Cộng tác viên": { "Miền Bắc": 8, "Miền Nam": 8 },
    },
    skipped: "Cần Thơ",
    team: {
      first: ["Thu Hà", "Minh Đức", "Ngọc Anh", "Quang Huy", "Mai Linh", "Hải Nam", "Bảo Trâm"],
      last: ["Nguyễn", "Trần", "Lê", "Phạm", "Vũ", "Đỗ"],
      roles: ["Thiết kế sản phẩm", "Họa sĩ minh họa", "Kỹ sư hỗ trợ", "Kế toán", "Kỹ sư phần mềm"],
      full: (first, last) => `${last} ${first}`,
    } satisfies Team as Team,
  },
};
export type Language = keyof typeof STORIES;
export type Story = (typeof STORIES)[Language];

/** Puts the template and the workbooks into `folder` and answers their paths. */
export function writeStory({ template, texts, columns, books, team }: Story, folder: string) {
  const head = [texts.name, texts.role, texts.city, columns.work, columns.personal, columns.photo];
  const address = (name: string) =>
    name.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replaceAll(" ", ".");
  let person = 0;
  const row = (city: string) => {
    const at = person++;
    const name = team.full(team.first[at % team.first.length], team.last[at % team.last.length]);
    // A link of its own for each row, so each row is downloaded and the progress of a run moves at an even pace.
    const photo = `${PHOTOS}/${(at % 7) + 1}.png?row=${at}`;
    return [
      name,
      team.roles[at % team.roles.length],
      city,
      `${address(name)}@example.com`,
      `${address(name)}@example.net`,
      photo,
    ];
  };
  const paths = Object.entries(books).map(([book, sheets]) => {
    const path = join(folder, `${book}.xlsx`);
    const written: Sheet[] = Object.entries(sheets as Record<string, number>).map(([name, count]) => ({
      name,
      rows: [head, ...Array.from({ length: count }, () => row(name))],
    }));
    writeWorkbook(path, written);
    return path;
  });
  copyFileSync(join(SAMPLES, template), join(folder, template));
  return { template: join(folder, template), books: paths };
}
