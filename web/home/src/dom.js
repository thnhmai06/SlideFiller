/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: dom.js
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

export const el = (tag, className, text) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text != null) element.textContent = text;
  return element;
};

/** One icon of the sprite in icons.svg. */
export const ico = (name) => {
  const holder = document.createElement("template");
  holder.innerHTML = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${name}"/></svg>`;
  return holder.content.firstChild;
};

export const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
export const IMG = "/SlideFiller/home/img/";
export const clamp = (value) => Math.max(0, Math.min(1, value));

/** localStorage can be forbidden; the page then works without remembering. */
export const recall = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {}
};
export const remember = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {}
};

/** One choice out of a few: buttons with aria-pressed. Returns the function that chooses. */
export const pick = (box, names, on) => {
  const choose = (i) => {
    buttons.forEach((button, j) => button.setAttribute("aria-pressed", i === j));
    on(i);
  };
  const buttons = names.map((name, i) => {
    const button = el("button", "", name);
    button.onclick = () => choose(i);
    box.append(button);
    return button;
  });
  choose(0);
  return choose;
};
