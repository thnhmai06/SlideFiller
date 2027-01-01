/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: scenes.js
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/* Scenes driven by the scroll: the hand that moves a picture into place, and "Free" growing. */
import { $, still, clamp } from "./dom.js";
import { L, onLanguage } from "./language.js";
import { slide } from "./slide.js";

let queued = false,
  clock = 0,
  clockAt = 0,
  frame = 0,
  playing = false,
  scene = () => {};

/** Looks at the scroll position again on the next frame. */
export const ask = () => {
  if (!queued) {
    queued = true;
    requestAnimationFrame(scene);
  }
};

/* An open hand and a closed one, drawn from the heights of the fingers. */
const hand = (tops, thumb) => {
  const shape =
    tops.map((y, i) => `<rect x="${6.4 + i * 3.3}" y="${y}" width="3.3" height="${15 - y}" rx="1.65"/>`).join("") +
    `<rect x="6.4" y="11" width="13.2" height="11" rx="5"/>${thumb}`;
  return `<svg viewBox="0 0 24 24"><g fill="#111" stroke="#111" stroke-width="2.4" stroke-linejoin="round">${shape}</g><g fill="#fff">${shape}</g><path d="M9.7 ${tops[0] + 3}V13M13 ${tops[1] + 3}V13M16.3 ${tops[2] + 3}V13" stroke="#111" stroke-width=".8" stroke-linecap="round"/></svg>`;
};

export const startScenes = () => {
  const emma = () => {
    const box = slide({ name: "Emma Clarke", role: "HR", city: "Ho Chi Minh City", img: "office" });
    box.setAttribute("role", "img");
    box.setAttribute("aria-label", L("The slide of Emma Clarke"));
    $("#zslide").replaceChildren(box);
  };
  emma();

  const zoom = $("#zoom"),
    photo = $(".photo", zoom),
    ghost = $(".ghost2", zoom),
    ring = $(".ring", zoom),
    grab = $(".grab", zoom),
    zslide = $("#zslide");
  grab.innerHTML =
    hand(
      [4.4, 2.4, 2.8, 5],
      '<rect x="2.6" y="10.4" width="3.4" height="8.5" rx="1.7" transform="rotate(-32 4.300 14.600)"/>',
    ) + hand([8.6, 7.8, 8, 9], '<rect x="4" y="11.5" width="4" height="6.500" rx="2"/>');

  /* p from 0 to 1: come closer, the hand comes, takes the picture, moves it, lets go, and the slide is whole again. */
  const ease = (p, a, b) => {
    const v = clamp((p - a) / (b - a));
    return v * v * (3 - 2 * v);
  };
  const draw = (p) => {
    const W = zoom.clientWidth,
      H = innerHeight,
      near = ease(p, 0.04, 0.2) - ease(p, 0.72, 0.88),
      box = $(".hold", zoom).getBoundingClientRect();
    zslide.style.transform = "";
    const o = $("#zslide .ph").getBoundingClientRect(),
      ox = o.left - box.left + o.width / 2,
      oy = o.top - box.top + o.height / 2;
    /* As wide as there is room for around that centre, 16px off the edges of the stage. */
    const z =
      1 +
      (Math.max(1, Math.min(W * 0.42, H * 0.5, 2 * (ox - 16), 2 * (Math.min(oy, box.height - oy) - 16)) / o.width) -
        1) *
        near;
    const s0 = zslide.getBoundingClientRect();
    zslide.style.transform = `scale(${z})`;
    zslide.style.transformOrigin = `${ox - (s0.left - box.left)}px ${oy - (s0.top - box.top)}px`;
    /* X, Y: the point of the picture in the middle of the frame. The picture is as wide as the frame, so it moves up and down only. */
    const r = (o.width * z) / 2,
      s = r / 900,
      moved = ease(p, 0.38, 0.64),
      from = 1560,
      to = 2696 * 0.0443 + 900,
      X = 900,
      Y = from + (to - from) * moved,
      put = `translate(${ox - X * s}px,${oy - Y * s}px) scale(${s})`,
      held = ease(p, 0.33, 0.38) - ease(p, 0.66, 0.71);
    photo.style.transform = ghost.style.transform = put;
    photo.style.clipPath = `circle(900px at ${X}px ${Y}px)`;
    ghost.style.opacity = held * 0.38;
    ring.style.cssText = `left:${ox - r}px;top:${oy - r}px;width:${2 * r}px;height:${2 * r}px;opacity:${held}`;
    const come = ease(p, 0.18, 0.33),
      go = ease(p, 0.7, 0.82),
      size = clamp(W / 1100) * 24 + 56,
      hx = ox + r * 0.12 + W * 0.42 * (1 - come) + W * 0.3 * go,
      hy = oy - r * 0.3 + (from - to) * s * moved + H * 0.3 * (1 - come) + H * 0.12 * go;
    grab.style.cssText = `width:${size}px;height:${size}px;transform:translate(${hx - size / 2}px,${hy - size / 2}px) scale(${1 - 0.1 * held});opacity:${still ? 0 : clamp(come * 3) * (1 - go)}`;
    grab.classList.toggle("shut", p > 0.35 && p < 0.685);
  };
  /* 4.5 s: half a second to see the bad crop, then p at an even pace up to .88, where all is at rest again. */
  const moment = () => (still || clock >= 4.5 ? 1 : clock < 0.5 ? 0 : 0.04 + (clock - 0.5) * 0.21);
  /* The step is capped, so the time a hidden tab stood still does not count. */
  const tick = (now) => {
    clock += clamp((now - clockAt) / 100) / 10;
    clockAt = now;
    draw(moment());
    frame = clock < 4.5 ? requestAnimationFrame(tick) : 0;
  };
  const rewind = () => {
    cancelAnimationFrame(frame);
    frame = clock = 0;
    playing = false;
  };
  const play = () => {
    const all = zoom.getBoundingClientRect(),
      stage = $(".hold", zoom).getBoundingClientRect();
    if (all.bottom <= Math.max(0, $(".nav").getBoundingClientRect().bottom) || all.top >= innerHeight) rewind();
    else if (!playing && !still && stage.top + stage.height / 2 <= innerHeight * 0.75) {
      playing = true;
      clockAt = performance.now();
      frame = requestAnimationFrame(tick);
    }
    if (!frame) draw(moment());
  };
  /* The film frame comes near while its middle is in the middle part of the window. */
  const drift = () => {
    const shot = $("#shot"),
      zero = $("#zero"),
      r = shot.parentElement.getBoundingClientRect(),
      middle = (r.top + r.height / 2) / innerHeight;
    shot.classList.toggle("near", still || (middle < 0.78 && middle > 0.05));
    const top = zero.parentElement.getBoundingClientRect().top;
    const entered = still ? 1 : clamp((innerHeight - top) / (innerHeight * 0.75));
    zero.style.transform = `scale(${0.35 + 0.65 * entered})`;
  };
  scene = () => {
    queued = false;
    if ($("#home").hidden) return rewind();
    drift();
    play();
  };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask);
  /* The home view appearing, or what is above moving the scene, comes without a scroll. */
  new ResizeObserver(ask).observe(document.body);

  onLanguage(() => {
    emma();
    ask();
  });
};
