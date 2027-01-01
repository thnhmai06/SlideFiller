/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: reveal.js
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/* The drop of a theme switch, on the home page and in the documentation. */

/** The new theme grows as a circle from where the button was pressed. `apply` must change the page before it returns. */
export const reveal = (button, e, apply) => {
  if (matchMedia("(prefers-reduced-motion:reduce)").matches || !document.startViewTransition) return apply();
  const b = button.getBoundingClientRect(),
    hit = e && (e.clientX || e.clientY),
    x = hit ? e.clientX : b.left + b.width / 2,
    y = hit ? e.clientY : b.top + b.height / 2,
    r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)),
    clip = (size) => `circle(${size}px at ${x}px ${y}px)`;
  document.startViewTransition(apply).ready.then(
    () =>
      document.documentElement.animate(
        { clipPath: [clip(0), clip(r)] },
        { duration: 650, easing: "cubic-bezier(.4,0,.2,1)", pseudoElement: "::view-transition-new(root)" },
      ),
    () => {},
  );
};
