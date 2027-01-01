/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: language.js
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/* The page is written in English. Vietnamese is swapped in place, and back, without a reload. */
import { $, $$, el, remember } from "./dom.js";
import { localize, viewAt } from "./pages.js";
import { ATTRS, OWN, english, vietnamese } from "./words.js";

export let en = true;
export const L = (s) => (en ? s : vietnamese(s) || s);
const listeners = [];
/** What is drawn or simulated is made again in the new language. */
export const onLanguage = (listener) => listeners.push(listener);

/* Words that are set apart in running text: placeholders, names and terms. */
const KEY =
  /\{\{\{[^}]+\}\}\}|(?<![\p{L}\d])(?:Mustache|[Pp]laceholder|worksheet|GitHub|Apache 2\.0|Windows|macOS|Linux|JSON|Unsplash|SlideFiller|log)(?![\p{L}\d])/gu;

const texts = new Map(),
  attributes = new Map();
let framed = [];

const textsOf = (root) => {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT),
    nodes = root.nodeType === Node.TEXT_NODE ? [root] : [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  return nodes.filter((node) => node.parentElement && !node.parentElement.closest(OWN));
};
const labelled = () => $$(ATTRS.map((name) => `[${name}]`).join());

const swap = (root) => {
  for (const node of textsOf(root)) {
    const vi = vietnamese(node.data);
    if (vi && vi !== node.data) {
      texts.set(node, [node.data, vi]);
      node.data = vi;
    }
  }
};
const tell = (element, name) => {
  const value = element.getAttribute(name);
  if (!value || element.closest("[data-keep]")) return;
  const vi = vietnamese(value);
  if (vi && vi !== value) {
    attributes.set(element, { ...attributes.get(element), [name]: [value, vi] });
    element.setAttribute(name, vi);
  }
};

/* What the scripts add later is translated as it arrives. */
const watch = new MutationObserver((list) => {
  for (const m of list)
    if (m.type === "characterData") swap(m.target);
    else m.addedNodes.forEach(swap);
});
const labels = new MutationObserver((list) => {
  for (const m of list)
    if (m.type === "attributes") tell(m.target, m.attributeName);
    else
      for (const node of m.addedNodes)
        if (node.nodeType === Node.ELEMENT_NODE)
          for (const element of [node, ...node.querySelectorAll("*")]) ATTRS.forEach((name) => tell(element, name));
});

/* Undone before the words change, so each text is whole again when it is looked up. */
const plain = () => {
  for (const [node, full, added] of framed) {
    added.forEach((x) => x.remove());
    node.data = full;
  }
  framed = [];
};
const frame = () => {
  for (const element of $$("#home p,#home li,#download p,#about p,#last p")) {
    if (element.closest(".slide,.page,.award,.npo") || element.id) continue;
    for (const node of [...element.childNodes].filter((child) => child.nodeType === Node.TEXT_NODE)) {
      const full = node.data,
        found = [...full.matchAll(KEY)];
      if (!found.length) continue;
      const added = [];
      found.forEach((m, i) => {
        const hole = m[0][0] === "{";
        added.push(
          el(hole ? "code" : "em", hole ? "hole" : "", m[0]),
          new Text(full.slice(m.index + m[0].length, found[i + 1]?.index)),
        );
      });
      node.data = full.slice(0, found[0].index);
      node.after(...added);
      framed.push([node, full, added]);
    }
  }
};

export const speak = (toEnglish) => {
  en = toEnglish;
  plain();
  document.documentElement.lang = en ? "en" : "vi";
  $("#lang").value = en ? "en" : "vi";
  watch.disconnect();
  labels.disconnect();
  if (!en) {
    swap(document.body);
    watch.observe(document.body, { childList: true, subtree: true, characterData: true });
    labelled().forEach((element) => ATTRS.forEach((name) => tell(element, name)));
    labels.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ATTRS });
  } else {
    for (const [node, [written, vi]] of texts) if (node.data === vi) node.data = written;
    texts.clear();
    for (const [element, list] of attributes)
      for (const name in list)
        if (element.getAttribute(name) === list[name][1]) element.setAttribute(name, list[name][0]);
    attributes.clear();
  }
  frame();
  $$('a[href^="/SlideFiller/"]').forEach((a) => {
    const to = a.getAttribute("href");
    a.setAttribute(
      "href",
      viewAt(a.pathname) ? localize(to, en) : to.replace(/docs\/(en|vi)\//, `docs/${en ? "en" : "vi"}/`),
    );
  });
  listeners.forEach((listener) => listener());
};

/**
 * A Vietnamese address arrives in Vietnamese. Every part of the page reads English, so the texts go back to it before
 * the first part starts, and startLanguage() words them again before anything is painted.
 */
export const startEnglish = () => {
  if (location.pathname !== localize(location.pathname, false)) return;
  for (const node of textsOf(document.body)) node.data = english(node.data) ?? node.data;
  for (const element of labelled())
    if (!element.closest("[data-keep]"))
      for (const name of ATTRS) {
        const written = english(element.getAttribute(name) ?? "");
        if (written) element.setAttribute(name, written);
      }
};

/** The head of the page has already decided the language; this words the page and follows the picker. */
export const startLanguage = () => {
  if (document.documentElement.lang === "vi") speak(false);
  else frame();
  $("#lang").onchange = (e) => {
    remember("language", e.target.value);
    speak(e.target.value === "en");
  };
};
