/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: brand.js
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/* The logo of the app's top bar, with its travel, time and easing. On the home page a click folds and unfolds it; elsewhere it leads home. */
import { $, still } from "./dom.js";

let open = 1;

/** Moves the logo from `from` to `to`, where 0 is folded and 1 is unfolded. */
export const unfold = (from, to, delay = 0) => {
  const brand = $(".reveal"),
    unit = $("span", brand).offsetHeight / 848,
    /* Each layer and where it stands at t, in units of the artwork. */
    layers = [
      [$(".mark", brand), (t) => 407 * (1 - t)],
      [$("i", brand), (t) => 1142 * (1 - t)],
      [$("i img", brand), (t) => -1142 + 2120 * t],
    ];
  open = to;
  for (const [node, x] of layers) {
    node.getAnimations().forEach((a) => a.cancel());
    const animation = node.animate(
      [{ transform: `translateX(${x(from) * unit}px)` }, { transform: `translateX(${x(to) * unit}px)` }],
      {
        duration: still ? 0 : 500 * Math.abs(to - from),
        delay: still ? 0 : delay,
        easing: "cubic-bezier(.15,.7,.1,1)",
        fill: "both",
      },
    );
    if (to) animation.onfinish = () => animation.cancel();
  }
};

export const startBrand = () => {
  const brand = $(".reveal");
  brand.onclick = (e) => {
    if ($("#home").hidden) return;
    e.preventDefault();
    const unit = $("span", brand).offsetHeight / 848,
      now = 1 - new DOMMatrix(getComputedStyle($(".mark", brand)).transform).m41 / (407 * unit);
    unfold(now, open ? 0 : 1);
  };
};
