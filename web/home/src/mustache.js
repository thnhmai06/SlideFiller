/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: mustache.js
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/* The Mustache example: type in the cell or the template and read the slide. */
import { $, el, pick, still } from "./dom.js";
import { L, onLanguage } from "./language.js";
import { parse, render } from "./template.js";

/* Name, column, template, and the values the cell is shown with. */
const CASES = [
  [
    "List",
    "Skills",
    "{{#Skills}}• {{{.}}} {{/Skills}}",
    ["Drawing", "Drawing, Photography", "Drawing, Photography, Film editing"],
  ],
  [
    "Boolean",
    "Graduated",
    "{{#Graduated}}Has graduated{{/Graduated}}{{^Graduated}}Still studying{{/Graduated}}",
    ["FALSE", "TRUE", ""],
  ],
  [
    "Object",
    "Address",
    "Lives in {{{Address.City}}} - {{{Address.Country}}}",
    ["Hanoi", "Hue"].map((city) => `{\n  "City": "${city}",\n  "Country": "Vietnam"\n}`),
  ],
];
const valuesOf = (i) =>
  CASES[i][3].map((v) => (v[0] === "{" ? v.replace(/: "([^"]+)"/g, (_, word) => `: "${L(word)}"`) : L(v)));
const escape = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
const nap = (ms) => new Promise((done) => setTimeout(done, ms));

export const startMustache = () => {
  const template = $("#tpl"),
    cell = $("#cell"),
    out = $("#out");
  let current = 0,
    touched = false,
    round = 0;

  /* The coloured copy under the textarea; the pair of tags at the caret is marked. */
  const paint = () => {
    const text = template.value,
      { parts, wrong } = parse(text),
      caret = document.activeElement === template ? template.selectionStart : -1,
      at = parts.find((p) => p.mate && caret >= p.from && caret <= p.to);
    let i = 0,
      html = "";
    for (const p of parts) {
      html +=
        escape(text.slice(i, p.from)) +
        `<mark class="${p.cls}${at && (p === at || p === at.mate) ? " pair" : ""}">${escape(p.all)}</mark>`;
      i = p.to;
    }
    $("#hl").innerHTML = html + escape(text.slice(i)) + "\n";
    if ($("#lint").dataset.say !== wrong) $("#lint").textContent = $("#lint").dataset.say = wrong;
  };
  const fill = () => {
    const x = render(template.value, cell.value, L(CASES[current][1]), L("Full name"));
    if (x === out.textContent) return;
    out.textContent = x;
    out.classList.remove("new");
    void out.offsetWidth;
    out.classList.add("new");
  };
  const set = (value) => {
    cell.value = value;
    fill();
  };
  /* The cell is typed in by itself, to show that it can be, until the visitor takes over. */
  const demo = async () => {
    const id = ++round,
      off = () => touched || still || id !== round;
    for (let n = 0; ; n++) {
      const values = valuesOf(current),
        v = values[n % values.length];
      for (let k = v[0] === "{" || current === 1 ? v.length : 0; k <= v.length; k++) {
        if (off()) return;
        set(v.slice(0, k));
        await nap(75);
      }
      await nap(2200);
      if (off()) return;
    }
  };

  template.onscroll = () => {
    $("#hl").scrollTop = template.scrollTop;
  };
  document.addEventListener("selectionchange", () => {
    if (document.activeElement === template) paint();
  });
  template.addEventListener("blur", paint);
  cell.oninput = () => {
    touched = true;
    fill();
  };
  template.oninput = () => {
    touched = true;
    paint();
    fill();
  };
  template.onpointerdown =
    template.onfocus =
    cell.onpointerdown =
    cell.onfocus =
      () => {
        touched = true;
      };

  const choose = pick(
    $("#cases"),
    CASES.map((c) => c[0]),
    (i) => {
      current = i;
      template.value = L(CASES[i][2]);
      paint();
      $("#col").textContent = CASES[i][1];
      cell.classList.toggle("json", i === 2);
      cell.rows = i === 2 ? 4 : 1;
      cell.placeholder = i === 1 ? L("Leave empty") : "";
      set(valuesOf(i).at(i === 1 ? 0 : -1));
      $("#tries").replaceChildren(
        ...valuesOf(i).map((v) => {
          const button = el("button", v ? "" : "none", v[0] === "{" ? JSON.parse(v).City : v || "Leave empty");
          button.onclick = () => {
            touched = true;
            set(v);
          };
          return button;
        }),
      );
      if (round && !touched) demo();
    },
  );
  const eye = new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting) {
        eye.disconnect();
        demo();
      }
    },
    { threshold: 0.6 },
  );
  eye.observe($(".flow .sheet"));

  onLanguage(() => choose(current));
};
