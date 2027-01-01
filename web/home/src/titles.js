/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: titles.js
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/* The titles come once, when they are reached. */
import { $, $$, el, still } from "./dom.js";
import { L, onLanguage } from "./language.js";
import { giveFirst } from "./award.js";

const nap = (ms) => new Promise((done) => setTimeout(done, ms));

/** A title comes down line by line. */
export const drop = async (h) => {
  if (still || h.dataset.busy) return;
  h.dataset.busy = 1;
  h.style.opacity = 0;
  await Promise.race([document.fonts.ready, nap(1200)]);
  /* The written nodes go back at the end: the language switch knows their English by node. */
  const written = [...h.childNodes],
    text = h.textContent,
    words = text.split(" ").map((w) => el("span", "", w));
  h.replaceChildren(...words.flatMap((w) => [w, " "]));
  const lines = [];
  for (const w of words) {
    const y = w.offsetTop;
    if (lines.at(-1)?.y !== y) lines.push({ y, words: [] });
    lines.at(-1).words.push(w.textContent);
  }
  h.setAttribute("aria-label", text);
  h.replaceChildren(
    ...lines.map((line) => {
      const box = el("span", "line");
      box.append(el("span", "", line.words.join(" ")));
      return box;
    }),
  );
  h.style.opacity = "";
  await Promise.all(
    [...h.children].map((box, i) =>
      box.firstChild
        .animate([{ transform: "translateY(-115%)" }, { transform: "none" }], {
          duration: 850,
          delay: 120 + i * 170,
          easing: "cubic-bezier(.16,.84,.44,1)",
          fill: "backwards",
        })
        .finished.catch(() => {}),
    ),
  );
  h.replaceChildren(...written);
  h.removeAttribute("aria-label");
  delete h.dataset.busy;
};

/* A title is typed, letter by letter. What is not typed yet keeps its place, so nothing moves. */
const type = async (h, stall = -1) => {
  if (still || h.dataset.busy) return;
  h.dataset.busy = 1;
  const written = [...h.childNodes],
    text = h.textContent,
    typed = el("span", "typed"),
    rest = el("span", "rest", text);
  h.setAttribute("aria-label", text);
  h.replaceChildren(typed, rest);
  h.style.opacity = "";
  for (let i = 1; i <= text.length; i++) {
    await nap(text[i - 1] === " " ? 70 : 42);
    typed.textContent = text.slice(0, i);
    rest.textContent = text.slice(i);
    if (i === stall) {
      h.classList.add("stuck");
      await nap(450);
      h.classList.remove("stuck");
    }
  }
  h.classList.add("caret");
  h.replaceChildren(...written);
  h.removeAttribute("aria-label");
  delete h.dataset.busy;
};

const WORDS = ["changes", "stays"];

/* The words of the title about formats fly in and take the format of their place. */
const fillIn = async (h) => {
  if (still || h.dataset.busy) return;
  h.dataset.busy = 1;
  const spots = $$("[data-hole]", h),
    words = spots.map((s) => s.textContent);
  h.style.minHeight = "";
  spots.forEach((s) => (s.textContent = L(s.dataset.hole)));
  h.style.opacity = "";
  h.style.minHeight = h.offsetHeight + "px";
  /* Where each word lands is measured with both in place: the first one moves the second. */
  const holes = spots.map((s) => [s.textContent, s.getBoundingClientRect().width]);
  spots.forEach((s, i) => (s.textContent = words[i]));
  const ends = spots.map((s) => [s.getBoundingClientRect().width, s.getClientRects()[0]]);
  spots.forEach((s, i) => (s.textContent = holes[i][0]));
  await Promise.all(
    spots.map(async (s, i) => {
      const w0 = holes[i][1],
        [w1, to] = ends[i],
        { color, backgroundColor } = getComputedStyle(s);
      const ghost = el("span", "ghost"),
        word = el("span", s.className, words[i]);
      ghost.append(word);
      ghost.style.left = ghost.style.top = 0;
      h.append(ghost);
      const at = word.getBoundingClientRect(),
        x = to.left - at.left,
        y = to.top - at.top,
        time = { duration: 1000, easing: "cubic-bezier(.45,0,.25,1)", fill: "forwards" },
        from = `translate(${x + w0 * 0.4}px,${y + at.height * 2.6}px) scale(.34)`,
        chip = { backgroundColor: i ? "#ffc34d" : "#0b63e5", color: i ? "#0b1247" : "#fff" };
      word.animate(
        [chip, { ...chip, offset: 0.8 }, { backgroundColor, color, offset: 0.8 }, { backgroundColor, color }],
        time,
      );
      const gap = s.animate(
        [
          { marginRight: 0, opacity: 1 },
          { marginRight: 0, opacity: 1, offset: 0.35 },
          { opacity: 0, offset: 0.75 },
          { marginRight: w1 - w0 + "px", opacity: 0 },
        ],
        time,
      );
      await ghost
        .animate(
          [
            { transform: from, opacity: 0 },
            { transform: from, opacity: 1, offset: 0.18 },
            { transform: `translate(${x}px,${y}px)`, opacity: 1 },
          ],
          time,
        )
        .finished.catch(() => {});
      s.textContent = L(WORDS[i]);
      gap.cancel();
      ghost.remove();
    }),
  );
  delete h.dataset.busy;
};

/* The title about formats: a template first, then its words fly in when it is well into view. */
const fillLater = (h) => {
  const spots = $$("[data-hole]", h);
  let done = false;
  const word = () => spots.forEach((s, i) => (s.textContent = L(done ? WORDS[i] : s.dataset.hole)));
  word();
  onLanguage(word);
  const go = () => {
    const r = h.getBoundingClientRect();
    if (done || $("#home").hidden || r.top + r.height / 2 > innerHeight * 0.65) return;
    done = true;
    moved.disconnect();
    removeEventListener("scroll", go);
    removeEventListener("resize", go);
    h.style.minHeight = h.offsetHeight + "px";
    word();
    fillIn(h);
    giveFirst();
  };
  /* The body's size changes when the home view appears or what is above moves the title: no scroll tells of that. */
  const moved = new ResizeObserver(go);
  moved.observe(document.body);
  addEventListener("scroll", go, { passive: true });
  addEventListener("resize", go);
};

export const startTitles = () => {
  if (still) return;
  const titles = $$("main h2,#last h2,#zero").filter((h) => h.id !== "same" && h.id !== "how" && !h.closest(".zoom"));
  /* Typed where the part is about text or about going on, else line by line. */
  const show = (h) =>
    h.id === "libre"
      ? type(h)
      : "typed" in h.dataset
        ? type(h, /^(Crash|Sập)/.test(h.textContent) ? h.textContent.indexOf(",") + 1 : -1)
        : drop(h);
  const come = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting || e.boundingClientRect.top < 0) {
          come.unobserve(e.target);
          show(e.target);
        }
      }),
    { rootMargin: "0px 0px -12% 0px" },
  );
  /* A title is hidden only once it is about to be seen. */
  const hide = new IntersectionObserver((entries) =>
    entries.forEach((e) => {
      if (e.isIntersecting) {
        hide.unobserve(e.target);
        e.target.style.opacity = 0;
        come.observe(e.target);
      }
    }),
  );
  titles.forEach((h) => hide.observe(h));
  queueMicrotask(() => fillLater($("#same")));
};
