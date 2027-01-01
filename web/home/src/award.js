/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: award.js
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/* The format example: a certificate that follows the row the visitor points at. */
import { $, $$, el } from "./dom.js";
import { L, onLanguage } from "./language.js";

const ROWS = [
  ["{{{Full name}}}", "{{{Prize}}}", "{{{Contest}}}"],
  ["Laura Bennett", "First Prize", "Young Design 2026"],
  ["Marcus Reed", "Second Prize", "Summer of Code Camp"],
  ["Nguyễn Hoàng Bảo Ngọc", "Honourable Mention", "Pictures of Home"],
];
let shown = -1,
  chosen = 0,
  trs;

const give = (i) => {
  if (i === shown) return;
  shown = i;
  const [name, prize, contest] = ROWS[i].map(L);
  const won = el("p", "", L("won") + " "),
    at = el("p", "", L("in the contest") + " ");
  won.append(el("span", "g", prize));
  at.append(el("span", "d", contest));
  $("#award").replaceChildren(el("p", "", L("Congratulations")), el("p", "n hit", name), won, at);
  trs.forEach((row, j) => {
    row.classList.toggle("on", i === j);
    $("button", row).setAttribute("aria-pressed", i === j);
  });
};

/** Moves on from the template row to the first person, unless the visitor has already chosen. */
export const giveFirst = () => {
  if (chosen) return;
  chosen = 1;
  if (!$("#who").matches(":hover")) give(1);
};

export const startAward = () => {
  let paintTemplate;
  trs = ROWS.map((cells, i) => {
    const row = el("tr"),
      first = el("td"),
      button = el("button", "", cells[0]);
    first.append(button);
    row.append(first, el("td", "", cells[1]), el("td", "", cells[2]));
    if (!i) {
      row.dataset.keep = "";
      row.classList.add("model");
      [button, ...row.querySelectorAll("td:not(:first-child)")].forEach((x) =>
        x.replaceChildren(el("code", "hole", x.textContent)),
      );
      paintTemplate = () => {
        const holes = $$("code", row);
        holes[0].replaceChildren(el("i", "", L(ROWS[0][0])));
        holes[1].textContent = L(ROWS[0][1]);
        holes[2].textContent = L(ROWS[0][2]);
      };
      paintTemplate();
    }
    row.onpointerenter = (e) => {
      if (e.pointerType === "mouse") give(i);
    };
    row.onclick = () => {
      chosen = i;
      give(i);
    };
    button.onfocus = () => {
      if (button.matches(":focus-visible")) give(i);
    };
    $("#who tbody").append(row);
    return row;
  });
  $("#who").onpointerleave = () => give(chosen);
  give(0);

  onLanguage(() => {
    const current = shown;
    shown = -1;
    give(current);
    paintTemplate();
  });
};
