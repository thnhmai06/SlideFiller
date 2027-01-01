/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: router.js
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/* One document gives all pages; moving between them uses the History API, with real links. */
import { $, $$ } from "./dom.js";
import { en, onLanguage } from "./language.js";
import { PAGES, localize, viewAt } from "./pages.js";
import { unfold } from "./brand.js";
import { ask } from "./scenes.js";
import { askRelease } from "./download.js";
import { drop } from "./titles.js";

const current = () => viewAt(location.pathname) ?? "home";

/* The address is the one of the language on the screen, in an older entry of the history too. */
const head = () => {
  const path = localize(location.pathname, en);
  if (viewAt(path) && path !== location.pathname)
    history.replaceState(history.state, "", path + location.search + location.hash);
  const [title, description] = PAGES[current()][en ? "en" : "vi"];
  document.title = title;
  $('meta[name="description"]').content = description;
};
const show = () => {
  const view = current();
  for (const id in PAGES) $("#" + id).hidden = id !== view;
  /* The page that is open is underlined in the header. */
  for (const a of $$(".top > a:not(.logo)")) a.ariaCurrent = viewAt(a.pathname) === view ? "page" : null;
  $("#last .btn").hidden = view === "download";
  $(".reveal").style.cursor = view === "home" ? "default" : "";
  head();
  ask();
  if (view === "download") askRelease();
  const h = $(`#${view} h1`);
  if (h) drop(h);
  unfold(0, 1, 500);
};
const jump = (top) => scrollTo({ top, behavior: "instant" });

export const startRouter = () => {
  /* The scroll position of each entry of the history, by the key in its state. */
  const positions = {},
    newKey = () => performance.timeOrigin + performance.now();
  let key = history.state?.key ?? newKey(),
    view = current();
  history.replaceState({ ...history.state, key }, "");
  addEventListener("scroll", () => (positions[key] = scrollY), { passive: true });
  /* By hand while the page is open, by the browser again for a reload. */
  history.scrollRestoration = "manual";
  addEventListener("pagehide", () => (history.scrollRestoration = "auto"));
  addEventListener("pageshow", () => (history.scrollRestoration = "manual"));

  addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target || a.origin !== location.origin || !viewAt(a.pathname)) return;
    /* An anchor inside the page is left to the browser. */
    if (a.pathname === location.pathname && a.hash) return;
    e.preventDefault();
    if (a.pathname === location.pathname) return;
    positions[key] = scrollY;
    key = newKey();
    view = viewAt(a.pathname);
    history.pushState({ key }, "", a.href);
    jump(0);
    show();
    if (a.hash) document.getElementById(a.hash.slice(1))?.scrollIntoView();
  });
  addEventListener("popstate", (e) => {
    const moved = current() !== view;
    view = current();
    /* An entry without a key is a new anchor of this page. */
    if (!e.state?.key) {
      key = newKey();
      history.replaceState({ key }, "");
      return;
    }
    key = e.state.key;
    const top = positions[key];
    if (moved) show();
    else head();
    if (moved || top !== undefined) jump(top ?? 0);
  });
  onLanguage(head);
  show();
};
