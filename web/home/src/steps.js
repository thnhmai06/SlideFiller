/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: steps.js
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/* The three steps: the template slide, the spreadsheet, and the run. */
import { $, $$, el, still, IMG } from "./dom.js";
import { L, onLanguage } from "./language.js";
import { HOLES, people, slide } from "./slide.js";

export const startSteps = () => {
  const template = () => $("[data-mini=tpl]").replaceChildren(slide());
  template();

  const table = el("table"),
    head = el("tr");
  head.append(...["Full name", "Job title", "City", "Photo"].map((name) => el("th", "", name)));
  table.append(el("caption", "", "Staff.xlsx"), head);
  for (const person of people.filter((p) => p.img)) {
    const row = el("tr"),
      image = el("img"),
      cell = el("td");
    image.src = `${IMG}${person.img}.jpg`;
    image.alt = "";
    cell.append(image);
    row.append(el("td", "", person.name), el("td", "", person.role), el("td", "", person.city), cell);
    table.append(row);
  }
  $("#mini").append(table);
  $$("#fan .slide").forEach((s, i) => s.style.setProperty("--i", i));

  /* Each time the steps come into view, the holes of the template are typed again. */
  const list = $(".steps"),
    replay = () => {
      list.classList.remove("live-step");
      void list.offsetWidth;
      list.classList.add("live-step");
      if (still) return;
      const holes = Object.values(HOLES).map(L);
      $$("[data-mini=tpl] [data-f]").forEach((line, i) => {
        const word = holes[i];
        clearInterval(line.typing);
        let k = 0;
        line.textContent = "\u00a0";
        line.typing = setInterval(() => {
          if (++k > word.length + i * 9) clearInterval(line.typing);
          line.textContent = word.slice(0, Math.max(0, k - i * 9)) || "\u00a0";
        }, 55);
      });
    };
  new IntersectionObserver(([e]) => e.isIntersecting && replay(), { threshold: 0.45 }).observe(list);

  onLanguage(() => {
    template();
    replay();
  });
};
