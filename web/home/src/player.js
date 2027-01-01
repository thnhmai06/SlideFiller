/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: player.js
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/* Hero: a row of the table flies into the slide. */
import { $, $$, el, ico, still, IMG } from "./dom.js";
import { L, en, onLanguage } from "./language.js";
import { HOLES, people, said, slide } from "./slide.js";

/* The example is a function of its time, so it can be played, dragged and stepped. Times are of one row. */
const ROW = 4000,
  END = ROW * people.length,
  FLY = { name: [450, 760], role: [710, 760], city: [970, 760] },
  PHOTO = [1230, 900],
  DONE = 2200,
  TO = [2900, 620],
  STOPS = [0, 1210, 1470, 1730, DONE, 3560],
  /* After the last row it rests, then begins again, until the visitor takes over. */
  REST = 5000;
/* Whole sentences, so that each one can be translated. */
const FILLING = {
  name: (row) => `Row ${row}: filling in the name`,
  role: (row) => `Row ${row}: filling in the job`,
  city: (row) => `Row ${row}: filling in the city`,
};
const COLUMNS = {
  name: (row) => `Full name, row ${row}`,
  role: (row) => `Job title, row ${row}`,
  city: (row) => `City, row ${row}`,
};

export const startPlayer = () => {
  const stage = $("#stage"),
    live = $("#live"),
    caption = $("#cap"),
    playButton = $("#go"),
    time = $("#time");
  let now = 0,
    until = END,
    playing = false,
    last = 0,
    idle;

  const rows = people.map((person, i) => {
    const row = el("tr");
    row.style.setProperty("--c", person.color);
    const number = el("td"),
      button = el("button", "", i + 1);
    button.setAttribute("aria-label", `Play row ${i + 1}`);
    button.onclick = () => run(i * ROW, (i + 1) * ROW);
    number.append(button);
    row.append(number);
    for (const field in HOLES) {
      const cell = el("td", field === "city" ? "cty" : ""),
        input = el("input");
      input.id = `c-${field}-${i}`;
      input.value = person[field];
      input.dataset.f = field;
      input.setAttribute("aria-label", COLUMNS[field](i + 1));
      input.oninput = () => {
        person[field] = input.value;
        (person.own ??= {})[field] = true;
        halt();
        seek(i * ROW + DONE);
      };
      cell.append(input);
      row.append(cell);
    }
    const source = el("td", "pic", person.src);
    source.title = person.src;
    row.append(source);
    $("#rows").append(row);
    return row;
  });

  const segments = [],
    slots = people.map((person, i) => {
      const segment = el("div", "seg"),
        slot = el("div", "slot"),
        who = el("div", "who1");
      segment.style.setProperty("--c", person.color);
      who.append(el("b", "", person.name), el("span", "", `Row ${i + 1}`));
      segment.append(slot, who);
      $("#slots").append(segment);
      segments.push(segment);
      return slot;
    });
  segments.forEach((segment) =>
    STOPS.slice(1).forEach((stop) => {
      const tick = el("i", "tick");
      tick.style.left = (stop / ROW) * 100 + "%";
      segment.append(tick);
    }),
  );

  /* Where an element is, measured from the stage. */
  const boxOf = (element) => {
    const a = element.getBoundingClientRect(),
      b = stage.getBoundingClientRect();
    return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
  };
  const ghost = (tag, className = "") => {
    const g = el(tag, "ghost " + className);
    g.style.left = g.style.top = 0;
    g.hidden = true;
    stage.append(g);
    return g;
  };
  const chips = Object.fromEntries(Object.keys(HOLES).map((field) => [field, ghost("span", "chip")])),
    face = ghost("img"),
    card = ghost("div");
  face.alt = "";

  const share = (u, [from, ms]) => (u - from) / ms;
  /* Puts a ghost on its way from `a` to `b` at the share x. */
  const place = (g, x, a, b) => {
    g.hidden = false;
    const e = x * x * (3 - 2 * x),
      k = a.k + (1 - a.k) * e;
    g.style.opacity = Math.min(1, x / 0.12);
    g.style.transform = `translate(${a.x + (b.x - a.x) * e}px,${a.y + (b.y - a.y) * e - 34 * Math.sin(Math.PI * x)}px) scale(${k})`;
  };
  /* Redraws a box only when what it shows changes. */
  const put = (box, key, make) => {
    if (box.dataset.key !== key) {
      box.dataset.key = key;
      box.replaceChildren(...make());
    }
  };
  const keyOf = (person) => en + person.name + "|" + person.role + "|" + person.city;

  /* The table, the timeline and the slides already made. */
  const drawRows = (i, u) => {
    rows.forEach((row, j) => row.classList.toggle("on", i === j));
    segments.forEach((segment, j) => {
      const x = Math.max(0, Math.min(1, (now - j * ROW) / ROW));
      segment.style.setProperty("--p", x);
      $(".who1 b", segment).textContent = people[j].name;
      $$(".tick", segment).forEach((tick, n) => tick.classList.toggle("on", x * ROW >= STOPS[n + 1]));
    });
    $("#head").style.left = (now / END) * 100 + "%";
    slots.forEach((slot, j) => {
      const full = j < i || (j === i && share(u, TO) >= 1);
      put(slot, full ? keyOf(people[j]) : "", () => (full ? [slide(people[j])] : []));
    });
  };
  const drawField = (field, i, x) => {
    const person = people[i],
      chip = chips[field],
      target = $(`[data-f=${field}]`, live),
      source = $(`[data-f=${field}]`, rows[i]),
      text = x >= 1 ? said(person, field) : L(HOLES[field]);
    chip.hidden = true;
    if (target.textContent !== text) target.textContent = text;
    if (x <= 0 || x >= 1 || !source.offsetParent) return;
    const style = getComputedStyle(target),
      a = boxOf(source);
    if (chip.textContent !== said(person, field)) chip.textContent = said(person, field);
    chip.style.setProperty("--c", person.color);
    chip.style.font = style.font;
    place(chip, x, { x: a.x + 10, y: a.y + 15, k: 15 / parseFloat(style.fontSize) }, boxOf(target));
  };
  const drawPhoto = (i, x) => {
    const { img } = people[i];
    face.hidden = true;
    if (!img) return;
    const frame = $(".ph", live),
      url = `${IMG}${img}.jpg`;
    frame.firstChild.style.visibility = x >= 1 ? "" : "hidden";
    if (x <= 0 || x >= 1) return;
    const b = boxOf(frame),
      a = boxOf($(".pic", rows[i]));
    if (face.dataset.u !== url) face.src = face.dataset.u = url;
    face.style.cssText += `;width:${b.w}px;height:${b.h}px;border-radius:50%;max-width:none`;
    place(face, x, { x: a.x + 10, y: a.y + 6, k: 38 / b.w }, b);
  };
  /* The finished slide on its way to the timeline. */
  const drawCard = (i, x) => {
    card.hidden = true;
    if (x <= 0 || x >= 1) return;
    const b = boxOf(slots[i]),
      a = boxOf(live);
    put(card, keyOf(people[i]), () => [slide(people[i])]);
    card.style.width = b.w + "px";
    place(card, x, { x: a.x, y: a.y, k: a.w / b.w }, b);
    card.style.opacity = 1;
  };
  const drawButton = () => {
    const [label, icon] = playing ? ["Pause", "hold"] : now >= END ? ["Run again", "refresh"] : ["Continue", "go"];
    if (playButton.dataset.say === label) return;
    playButton.dataset.say = label;
    playButton.title = label;
    playButton.setAttribute("aria-label", label);
    playButton.replaceChildren(ico(icon));
  };
  /* What happens at the time u of row i, in words. */
  const tell = (i, u) => {
    const person = people[i],
      row = i + 1;
    if (u >= DONE) return `Slide from row ${row}`;
    if (share(u, PHOTO) > 0)
      return person.img
        ? `Row ${row}: placing the photo, aligned to the face`
        : `Row ${row}: no picture, the shape of the template stays`;
    const field = Object.keys(HOLES).findLast((name) => share(u, FLY[name]) > 0);
    if (!field) return `Reading row ${row}`;
    return person[field] ? FILLING[field](row) : `Row ${row}: an empty cell leaves its place empty`;
  };

  const seek = (at) => {
    now = Math.max(0, Math.min(END, at));
    const i = Math.min(people.length - 1, Math.floor(now / ROW)),
      u = now - i * ROW,
      what = tell(i, u);
    put(live, en + "row" + i, () => {
      const box = slide(people[i]);
      for (const field in HOLES) $(`[data-f=${field}]`, box).textContent = L(HOLES[field]);
      return [box];
    });
    drawRows(i, u);
    /* Once the slide leaves for the timeline, the template is back in its place. */
    const left = share(u, TO) > 0;
    for (const field in HOLES) drawField(field, i, left ? 0 : share(u, FLY[field]));
    drawPhoto(i, left ? 0 : share(u, PHOTO));
    drawCard(i, share(u, TO));
    caption.textContent = what;
    time.value = now;
    time.setAttribute("aria-valuetext", what);
    drawButton();
  };

  const advance = (stamp) => {
    if (!playing) return;
    const dt = Math.min(60, stamp - last);
    last = stamp;
    const seen = !$("#home").hidden && stage.getBoundingClientRect().bottom > 0;
    if (seen) {
      if (now < until) seek(now + Math.min(dt, until - now));
      else {
        playing = false;
        seek(now);
        if (now >= END)
          idle = setTimeout(() => {
            until = END;
            seek(0);
            start();
          }, REST);
      }
    }
    requestAnimationFrame(advance);
  };
  const start = () => {
    clearTimeout(idle);
    if (playing) return;
    playing = true;
    last = performance.now();
    seek(now);
    requestAnimationFrame(advance);
  };
  const halt = () => {
    playing = false;
    clearTimeout(idle);
  };
  const run = (from, to) => {
    halt();
    until = to;
    seek(from);
    requestAnimationFrame(start);
  };
  const step = (way) => {
    halt();
    const all = people.flatMap((_, i) => STOPS.map((stop) => i * ROW + stop)).concat(END);
    seek(way > 0 ? (all.find((s) => s > now + 5) ?? END) : (all.findLast((s) => s < now - 5) ?? 0));
  };

  time.max = END;
  playButton.onclick = () => {
    if (playing) {
      halt();
      seek(now);
    } else {
      until = END;
      if (now >= END) seek(0);
      start();
    }
  };
  time.oninput = () => {
    const value = +time.value;
    halt();
    seek(value);
  };
  time.onkeydown = (e) => {
    const way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (way) {
      e.preventDefault();
      step(way);
    }
  };
  $("#prev").append(ico("prev"));
  $("#next").append(ico("next"));
  $("#prev").onclick = () => step(-1);
  $("#next").onclick = () => step(1);
  seek(still ? END : 0);
  Promise.all([
    document.fonts.ready,
    ...people
      .filter((person) => person.img)
      .map((person) => {
        const image = new Image();
        image.src = `${IMG}${person.img}.jpg`;
        return image.decode().catch(() => {});
      }),
  ]).then(() => (still ? seek(END) : start()));

  onLanguage(() => {
    people.forEach((person, i) => {
      for (const field in HOLES) $(`#c-${field}-${i}`).value = said(person, field);
    });
    seek(now);
  });
};
