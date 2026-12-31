/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: slide.js
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/* The example people and the slide drawn from one of them. */
import { el, IMG } from "./dom.js";
import { L } from "./language.js";

export const HOLES = { name: "{{{Full name}}}", role: "{{{Job title}}}", city: "{{{City}}}" };

export const people = [
  {
    name: "Laura Bennett",
    role: "Designer",
    city: "Da Nang",
    img: "laura",
    src: "drive.google.com/file/d/…",
    color: "#bcdcff",
  },
  {
    name: "Marcus Reed",
    role: "Developer",
    city: "Hanoi",
    img: "marcus",
    src: "https://…/marcus.jpg",
    color: "#dcedff",
  },
  {
    name: "Sofia Martins",
    role: "Helpdesk",
    city: "Hue",
    img: "sofia",
    src: "D:\\Photos\\sofia.jpg",
    color: "#bcdcff",
  },
  { name: "Mai Trần", role: "Illustrator", city: "Can Tho", img: "mai", src: "/home/an/mai.png", color: "#dcedff" },
  /* No picture source in the cell: the app then leaves the shape as the template has it. */
  { name: "Linh Phạm", role: "", city: "Vinh", src: "photo to follow", color: "#bcdcff" },
];

/** What the visitor typed is shown as it is; the words of the example follow the language. */
export const said = (person, field) => (person.own?.[field] ? person[field] : L(person[field]));

/** The slide of a person, or the template slide without one. */
export const slide = (person) => {
  const box = el("div", "slide"),
    side = el("div", "side"),
    picture = el("div", "ph"),
    text = el("div", "tx");
  if (person?.img) {
    const image = el("img");
    image.src = `${IMG}${person.img}.jpg`;
    image.alt = "";
    image.decoding = "sync";
    picture.append(image);
  }
  text.append(el("b", "", L("OUR TEAM")), el("i"));
  for (const field in HOLES) {
    const line = el("span", "", person ? said(person, field) : L(HOLES[field]));
    line.dataset.f = field;
    text.append(line);
  }
  box.append(side, picture, text);
  return box;
};
