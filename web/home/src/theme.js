/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: theme.js
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/* Light and dark: one button and the drop of the app. Until it is pressed the page follows the system. */
import { $, ico, still, recall, remember } from "./dom.js";
import { L, onLanguage } from "./language.js";

/* Whole sentences, so that each one can be translated. */
const SAYS = {
  light: "Theme: Light. Click to switch to Dark.",
  dark: "Theme: Dark. Click to switch to Light.",
};
const night = matchMedia("(prefers-color-scheme:dark)"),
  page = document.documentElement,
  listeners = [];
/* The key is Docusaurus's own, so the guide and this page agree. */
let chosen = ["light", "dark"].includes(recall("theme")) ? recall("theme") : null;

export const dark = () => (chosen ? chosen === "dark" : night.matches);
export const onTheme = (listener) => listeners.push(listener);

const wear = () => {
  if (chosen) page.dataset.theme = chosen;
  else delete page.dataset.theme;
};
const label = () => {
  const button = $("#theme"),
    text = L(SAYS[dark() ? "dark" : "light"]);
  button.title = text;
  button.setAttribute("aria-label", text);
  button.replaceChildren(ico("theme-" + (dark() ? "dark" : "light")));
};
const repaint = () => {
  wear();
  label();
  listeners.forEach((listener) => listener());
};
/* The new theme grows as a circle from where the button was pressed. */
const reveal = (e, apply) => {
  if (still || !document.startViewTransition) return apply();
  const b = $("#theme").getBoundingClientRect(),
    hit = e && (e.clientX || e.clientY),
    x = hit ? e.clientX : b.left + b.width / 2,
    y = hit ? e.clientY : b.top + b.height / 2,
    r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)),
    clip = (size) => `circle(${size}px at ${x}px ${y}px)`;
  document.startViewTransition(apply).ready.then(
    () =>
      page.animate(
        { clipPath: [clip(0), clip(r)] },
        { duration: 650, easing: "cubic-bezier(.4,0,.2,1)", pseudoElement: "::view-transition-new(root)" },
      ),
    () => {},
  );
};

export const startTheme = () => {
  wear();
  label();
  $("#theme").onclick = (e) => {
    chosen = dark() ? "light" : "dark";
    remember("theme", chosen);
    reveal(e, repaint);
  };
  night.addEventListener("change", () => {
    if (!chosen) reveal(null, repaint);
  });
  onLanguage(label);
};
