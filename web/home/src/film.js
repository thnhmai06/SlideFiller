/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: film.js
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/* The app on film: it plays while it is seen, until the visitor stops it. */
import { $, ico, still, IMG } from "./dom.js";
import { L, en, onLanguage } from "./language.js";
import { dark, onTheme } from "./theme.js";

export const startFilm = () => {
  const film = $("#film"),
    playButton = $("#filmGo"),
    sizeButton = $("#filmBig"),
    shot = $("#shot");
  let stopped = still,
    seen = false;

  /* One film for each language and theme. */
  const reel = () => {
    const file = `${IMG}demo-${en ? "en" : "vi"}${dark() ? "-dark" : ""}`;
    film.poster = file + ".webp";
    film.src = file + ".mp4";
    film.load();
  };
  const wide = () => document.fullscreenElement === shot || shot.classList.contains("full");
  const label = () => {
    for (const [button, text, icon] of [
      [playButton, film.paused ? "Play the film" : "Pause the film", film.paused ? "go" : "hold"],
      [sizeButton, wide() ? "Make it small again" : "Full screen", wide() ? "small" : "full"],
    ]) {
      button.setAttribute("aria-label", L(text));
      button.title = L(text);
      button.replaceChildren(ico(icon));
    }
    film.setAttribute("aria-label", L("Using SlideFiller, from a new run until it is complete"));
  };
  const roll = () => {
    if (seen && !stopped) film.play().catch(() => {});
    else film.pause();
  };
  film.onplay = film.onpause = label;
  playButton.onclick = () => {
    stopped = !film.paused;
    seen = true;
    roll();
  };
  /* Where the page may not go full screen (a frame, an iPhone), the film fills the window instead. */
  const fillWindow = (on) => {
    shot.classList.toggle("full", on);
    document.documentElement.style.overflow = on ? "hidden" : "";
    label();
  };
  sizeButton.onclick = async () => {
    if (document.fullscreenElement) return document.exitFullscreen();
    if (shot.classList.contains("full")) return fillWindow(false);
    try {
      await shot.requestFullscreen();
    } catch {
      fillWindow(true);
    }
  };
  document.addEventListener("fullscreenchange", label);
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && shot.classList.contains("full")) fillWindow(false);
  });
  new IntersectionObserver(
    ([e]) => {
      seen = e.isIntersecting;
      roll();
    },
    { threshold: 0.3 },
  ).observe(film);
  reel();
  label();

  const reload = () => {
    reel();
    roll();
  };
  onTheme(reload);
  onLanguage(() => {
    reload();
    label();
  });
};
