/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: pictures.js
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/* Pictures: a frame of the shape's ratio, placed where the app would put it. */
import { $, $$, pick, IMG } from "./dom.js";

/* Name, file, size and the middle of the eyes. The app cuts so that it lands at a half and a third of the frame. */
const PHOTOS = [
  ["Picture 1", "office", 684, 1024, 299, 271],
  ["Picture 2", "server", 684, 1024, 336, 251],
  ["Picture 3", "music", 684, 1024, 396, 308],
];
/* Name, ratio, corners, and the share of the biggest frame. The app always takes the biggest one, but an upright or
   round frame would then cover so much of these upright photos that the three ways would look alike. */
const SHAPES = [
  ["Wide", 16 / 9, "8px", 1],
  ["Round", 1, "50%", 0.6],
  ["Tall", 3 / 4, "8px", 0.6],
];

export const startPictures = () => {
  let photo = PHOTOS[0],
    shape = SHAPES[0];
  for (const [, file] of PHOTOS) {
    const image = new Image();
    image.src = `${IMG}${file}.jpg`;
    image.decode().catch(() => {});
  }

  const crop = () => {
    const [, file, W, H, ex, ey] = photo,
      [, ratio, radius, part] = shape,
      w = Math.min(W, H * ratio) * part,
      h = w / ratio,
      within = (v, max) => Math.max(0, Math.min(v, max));
    const middle = [(W - w) / 2, (H - h) / 2],
      face = [within(ex - w / 2, W - w), within(ey - h * 0.33, H - h)];
    const source = $("#src");
    $("img", source).src = `${IMG}${file}.jpg`;
    Object.assign($(".frame", source).style, {
      left: (face[0] / W) * 100 + "%",
      top: (face[1] / H) * 100 + "%",
      width: (w / W) * 100 + "%",
      height: (h / H) * 100 + "%",
      borderRadius: radius,
    });
    Object.assign($(".eye", source).style, { left: (ex / W) * 100 + "%", top: (ey / H) * 100 + "%" });
    /* Three results: stretched by hand, the middle cut by hand, and SlideFiller. */
    $$(".res .box").forEach((box, i) => {
      box.style.aspectRatio = ratio;
      box.style.borderRadius = radius;
      box.style.width = ratio < 1 ? "72%" : ratio === 1 ? "88%" : "100%";
      const image = $("img", box);
      image.src = `${IMG}${file}.jpg`;
      image.alt = [
        "By hand: the picture is stretched",
        "By hand: the picture is cut to its middle",
        "SlideFiller: the picture is aligned to the face",
      ][i];
      const [x, y] = i === 1 ? middle : face;
      Object.assign(
        image.style,
        i
          ? {
              width: (W / w) * 100 + "%",
              height: (H / h) * 100 + "%",
              left: (-x / w) * 100 + "%",
              top: (-y / h) * 100 + "%",
            }
          : { width: "100%", height: "100%", left: 0, top: 0 },
      );
    });
    $("#mid").textContent =
      ey - middle[1] < h * 0.19
        ? "Right proportions, but the head is gone"
        : "Right proportions, but it ignores where the face is";
  };

  pick(
    $("#photos"),
    PHOTOS.map((p) => p[0]),
    (i) => {
      photo = PHOTOS[i];
      crop();
    },
  );
  pick(
    $("#shapes"),
    SHAPES.map((s) => s[0]),
    (i) => {
      shape = SHAPES[i];
      crop();
    },
  );
};
