/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: deck.js
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/* Real windows of the app in a deck on the download page, and the tilt of the deck and the certificate. */
import { $, $$, el, still, IMG } from "./dom.js";
import { en, onLanguage } from "./language.js";
import { dark, onTheme } from "./theme.js";

/* Tab, its names, the part that stands out [x,y,w,h] as fractions, and the alt text. */
const TABS = [
  [
    "texts",
    "Thay thế Văn bản",
    "Replace Text",
    [0.107, 0.292, 0.786, 0.492],
    "The Replace Text step: the whole app window, with columns assigned to text placeholders brought forward",
  ],
  [
    "pictures",
    "Thay thế Hình ảnh",
    "Replace Pictures",
    [0.136, 0.304, 0.488, 0.487],
    "The Replace Pictures step: the whole app window, with the template slide and its chosen picture shape brought forward",
  ],
  [
    "progress",
    "Tiến độ",
    "Progress",
    [0.094, 0.304, 0.812, 0.64],
    "The Progress tab: the whole app window, with the run and its progress bars brought forward",
  ],
];
const TILT = [12, -18, 4];
/* How hard the deck is pulled to where the clicks want it, its top speed in turns a second, and how many turns it may be behind. */
const PULL = 8,
  TOP = 6,
  BEHIND = 4;
const wrap = (n) => ((n % 3) + 3) % 3;

/* A picture at place p: 0 is the front, 2 the back. Between 2 and 3 it goes round from one end to the other, unseen while it changes sides. */
const pose = (p) => {
  if (p <= 2) return [p, 0, 1];
  const u = 3 - p;
  return u < 0.45 ? [0, (24 * u) / 0.45, Math.max(0, 1 - u / 0.4)] : [2, (-14 * (1 - u)) / 0.55, Math.max(0, u - 0.5) / 0.5];
};

/* Follows the mouse over `area`, around the resting angles `base`. */
const lean = (area, node, base, amount) => {
  const set = (x, y) =>
    (node.style.transform = `rotateX(${base[0] - y * amount}deg) rotateY(${base[1] + x * amount}deg) rotateZ(${base[2]}deg)`);
  set(0, 0);
  if (!still)
    area.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      const q = area.getBoundingClientRect();
      set((e.clientX - q.left) / q.width - 0.5, (e.clientY - q.top) / q.height - 0.5);
    });
  area.addEventListener("pointerleave", () => set(0, 0));
};

export const startDeck = () => {
  const shots = $("#shots"),
    deck = $("#shots>.deck3"),
    ghosts = $$("#shots>.ghost3>i");
  /* The cards take no pointer: three still buttons, one per slot, do. */
  const cards = TABS.map(([name, , , [x, y, w, h]]) => {
    const card = el("span", "tabcard"),
      image = el("img"),
      part = el("i");
    /* Painted in the same frame as the card, also when the browser has dropped the decoded picture. */
    image.decoding = "sync";
    card.dataset.tab = name;
    part.setAttribute("aria-hidden", "true");
    part.style.cssText = `left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${h * 100}%;background-size:${100 / w}% ${100 / h}%;background-position:${(x / (1 - w)) * 100}% ${(y / (1 - h)) * 100}%`;
    card.append(image, part);
    deck.append(card);
    return card;
  });
  /* Both count turns: where the clicks want the deck and where it is. A card is placed by `turned` alone, so a click moves only `asked` and no picture can jump. */
  let asked = 0,
    turned = 0,
    speed = 0,
    frame = 0,
    before,
    hot = -1,
    ringed = -1,
    narrow = false,
    rest = performance.now(),
    seen = false;

  const slotAt = (d) => `translate3d(${d * 11}%,${d * (narrow ? -31 : -19) + 8}%,${-d * 110}px)`;
  const stack = () =>
    cards.forEach((card, c) => {
      const slot = wrap(c - asked),
        p = wrap(c - turned),
        [d, dy, opacity] = pose(p);
      card.style.transform = `${slotAt(d)} translateY(${dy}%)`;
      card.style.opacity = opacity;
      /* Its own property, so that its CSS transition never meets the turning. */
      card.style.translate = hot === slot ? "0 -7px" : "";
      card.classList.toggle("focused", ringed === slot);
      card.classList.toggle("top", p < 0.5);
    });
  const names = () =>
    hits.forEach((button, d) =>
      button.setAttribute("aria-label", `${en ? "Show" : "Xem"} ${TABS[wrap((d || 1) + asked)][en ? 2 : 1]}`),
    );
  const hits = [0, 1, 2].map((d) => {
    const button = el("button");
    button.setAttribute("data-keep", "");
    button.style.zIndex = 3 - d;
    button.onclick = () => {
      rest = performance.now() + 4000;
      /* The front picture steps back for the one behind it. */
      turn(d || 1);
    };
    button.onpointerenter = (e) => {
      if (e.pointerType === "mouse") {
        hot = d;
        stack();
      }
    };
    button.onpointerleave = () => {
      if (hot === d) {
        hot = -1;
        stack();
      }
    };
    button.onfocus = () => {
      ringed = button.matches(":focus-visible") ? d : -1;
      stack();
    };
    button.onblur = () => {
      ringed = -1;
      stack();
    };
    $("#shots>.hits").append(button);
    return button;
  });
  /* A critically damped spring: smooth from any speed, and faster the further behind. */
  const step = (now) => {
    const dt = Math.min(Math.max(now - before, 0) / 1000, 1 / 30),
      x = turned - asked,
      a = speed + PULL * x,
      fade = Math.exp(-PULL * dt),
      move = (x + a * dt) * fade - x;
    before = now;
    turned += Math.max(-TOP * dt, Math.min(TOP * dt, move));
    speed = Math.max(-TOP, Math.min(TOP, (speed - PULL * a * dt) * fade));
    const there = Math.abs(turned - asked) < 0.002 && Math.abs(speed) < 0.05;
    if (there) [turned, speed] = [asked, 0];
    frame = there ? 0 : requestAnimationFrame(step);
    stack();
  };
  /* by 1: the front picture leaves to the back. by 2: the back one comes to the front. */
  const turn = (by) => {
    asked += by === 1 ? 1 : -1;
    /* Three turns show the same deck, so a fast clicker loses whole rounds and not the order. */
    if (Math.abs(asked - turned) > BEHIND) asked -= 3 * Math.sign(asked - turned);
    if (still) turned = asked;
    else if (!frame) {
      before = performance.now();
      frame = requestAnimationFrame(step);
    }
    stack();
    names();
  };
  /* A turn every 4 s while the deck is in view and nobody points at it or has the focus in it. */
  new IntersectionObserver(
    ([e]) => {
      seen = e.isIntersecting;
      rest = performance.now();
    },
    { threshold: 0.4 },
  ).observe(shots);
  if (!still)
    setInterval(() => {
      const now = performance.now();
      if (
        !seen ||
        document.hidden ||
        hot >= 0 ||
        (shots.contains(document.activeElement) && document.activeElement.matches(":focus-visible"))
      )
        rest = Math.max(rest, now - 2000);
      else if (now - rest >= 4000) {
        rest = now;
        turn(1);
      }
    }, 200);
  /* The boxes of the buttons are read off a hidden copy of the deck at rest, so no animation can reach them. */
  const fit = () => {
    const o = shots.getBoundingClientRect();
    if (!o.width) return;
    narrow = o.width < 500;
    shots.classList.toggle("narrow", narrow);
    ghosts.forEach((ghost, d) => {
      ghost.style.transform = slotAt(d);
      const r = ghost.getBoundingClientRect();
      hits[d].style.cssText =
        `z-index:${3 - d};left:${r.left - o.left}px;top:${r.top - o.top}px;width:${r.width}px;height:${r.height}px`;
    });
    stack();
  };
  $("#shots>.ghost3").style.transform = `rotateX(${TILT[0]}deg) rotateY(${TILT[1]}deg) rotateZ(${TILT[2]}deg)`;
  new ResizeObserver(fit).observe(shots);
  lean($(".get"), deck, TILT, 4);

  /* One picture of each tab for each language and theme. The deck changes only when all three are decoded, so none is ever blank. */
  const address = (card) => `${IMG}tab-${card.dataset.tab}-${en ? "en" : "vi"}${dark() ? "-dark" : ""}.webp`;
  const screens = async () => {
    names();
    const urls = cards.map(address);
    await Promise.allSettled(urls.map((url) => Object.assign(new Image(), { src: url }).decode()));
    /* The language or the theme changed again meanwhile. */
    if (urls[0] !== address(cards[0])) return;
    cards.forEach((card, c) => {
      Object.assign($("img", card), { src: urls[c], alt: TABS[c][4] });
      $("i", card).style.backgroundImage = `url(${urls[c]})`;
    });
  };
  screens();
  const award = $(".award");
  award.parentElement.style.perspective = "1200px";
  lean(award, award, [0, 0, 0], 14);

  onTheme(screens);
  onLanguage(screens);
};
