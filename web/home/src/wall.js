/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: wall.js
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/* Crash and resume: a wall of slides being made, and three ways to interrupt it. */
import { $, $$, el, ico, still, IMG } from "./dom.js";
import { L, en, onLanguage } from "./language.js";

const BLUE = "#1e90ff",
  AMBER = "#ffc34d",
  DARK = "#33363c",
  FULL = 60000,
  FASTER = 3876 / 60 / 5,
  MAKE = 30000 / FASTER,
  SAVING = MAKE / 20,
  SWEEP = 200,
  /* After a crash the pictures of the slides already made are downloaded, so making them again is this much faster. */
  AGAIN = 4;

const BOLT =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v8M6.3 6.8a8 8 0 1 0 11.4 0"/></svg>',
  NONET =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 9a14 14 0 0 1 5-3M12 5c3.7 0 7 1.500 9.500 4M5.500 12.500a9.500 9.500 0 0 1 4-2.300M15 10.500a9.500 9.500 0 0 1 3.500 2M8.700 16a5 5 0 0 1 6.600 0M12 19.500h.01M4 3l16 18"/></svg>';
/* Look of the wall, title, button that puts it right, and sign. */
const FALL = {
  app: ["closed", "The app closed", "Open the app again", `<img src="${IMG}mark.webp" alt="">`],
  power: ["off", "Power went out", "Turn the computer on", BOLT],
  net: ["wait", "No network", "Connect again", NONET],
};

export const startWall = () => {
  const wall = $("#wall"),
    canvas = $("#cv"),
    g = canvas.getContext("2d"),
    hold = $("#hold"),
    mend = $("#again");
  let cols = 0,
    total = 0,
    done = 0,
    saved = 0,
    state = "run",
    seen = false,
    previous = 0,
    timer,
    made = 0 /* ms of making since the last save */,
    saving = 0 /* ms left of the save under way */,
    fraction = 0,
    blue = 0 /* cells already drawn as saved */,
    sweep = 0,
    armed = null /* a case waiting for enough to lose */,
    had = 0 /* slides made before a crash */,
    opened = "app",
    phase = 0 /* 1: it happened and waits for the visitor, 2: it is being put right */,
    over = false,
    cellWidth = 11,
    cellHeight = 7,
    none = "";

  const boundsOf = (i) => {
    const x = Math.round((i % cols) * cellWidth),
      y = Math.round(Math.floor(i / cols) * cellHeight);
    return [
      x,
      y,
      Math.round(((i % cols) + 1) * cellWidth) - x,
      Math.round((Math.floor(i / cols) + 1) * cellHeight) - y,
    ];
  };
  const cellAt = (i, color) => {
    const [x, y, w, h] = boundsOf(i);
    g.fillStyle = color;
    g.fillRect(x + 1, y + 1, w - 2, h - 2);
    if (color !== none) {
      g.fillStyle = "#fff";
      g.fillRect(x + 5, y + 1, w - 6, h - 2);
    }
  };

  const number = (n) => n.toLocaleString(en ? "en-US" : "vi-VN"),
    two = (n) => (n < 10 ? "0" + n : number(n));
  const line = new Text(),
    small = el("small");
  small.append(new Text());
  const count = () => {
    /* What is not saved yet goes on its own line under the count; the line stays, so nothing jumps. */
    let text = `Done, ${number(total)} slides`,
      sub = "\u00a0";
    if (saved < total) {
      text = `${two(saved)} / ${two(total)} slides`;
      sub = saving ? `Saving: ${two(done - saved)}` : `Unsaved: ${two(done - saved)}`;
    }
    /* The same two nodes are written again: language.js remembers every node it has translated. */
    if (!line.isConnected) $("#count").replaceChildren(line, small);
    if (line.data !== text) line.data = text;
    if (small.firstChild.data !== sub) small.firstChild.data = sub;
  };

  const paint = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      ratio = devicePixelRatio || 1;
    if (!w) return;
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    cols = Math.floor(w / 11);
    const rows = Math.floor(h / 7);
    cellWidth = w / cols;
    cellHeight = h / rows;
    const cells = cols * rows;
    if (cells !== total) {
      if (total) {
        done = Math.floor((done / total) * cells);
        saved = Math.floor((saved / total) * cells);
      } else {
        made = (MAKE * 2) / 3;
        saved = Math.round(cells * 0.3);
        done = saved + Math.floor((cells * made) / FULL);
      }
      had = 0;
      total = cells;
    }
    none = DARK;
    blue = saved;
    for (let i = 0; i < total; i++) cellAt(i, i < saved ? BLUE : i < done ? AMBER : none);
    count();
  };
  /* The slides being saved breathe. */
  const pulse = () => {
    const alpha = 0.65 + 0.35 * Math.cos((2 * Math.PI * saving) / SAVING);
    for (let i = saved; i < done; i++) {
      const [x, y, w, h] = boundsOf(i);
      g.clearRect(x + 1, y + 1, w - 2, h - 2);
      g.globalAlpha = alpha;
      cellAt(i, AMBER);
    }
    g.globalAlpha = 1;
  };

  /* Each tile shows all states of its case; the present one is lit. `null`: nothing has happened yet, so all are running. */
  const light = (kind, n) =>
    $$("[data-fall]").forEach((tile) => {
      opened = kind || opened;
      tile.classList.toggle("unrolled", tile.dataset.fall === opened);
      $("button", tile).setAttribute("aria-expanded", tile.dataset.fall === opened);
      const at = tile.dataset.fall === kind ? n : kind ? -1 : 0;
      tile.classList.toggle("on", at >= 0 && !!kind);
      $$("ol li", tile).forEach((step, i) => {
        step.classList.toggle("past", i < at);
        step.classList.toggle("now", i === at);
        step.classList.toggle("bad", at === 1 && i === 1);
        step.classList.toggle("next", at === 1 && i === 2);
      });
      const locked = ((phase > 0 || armed) && tile.dataset.fall !== opened) || over;
      tile.classList.toggle("locked", locked);
      $("button", tile).disabled = locked;
      tile.classList.toggle("busy", phase === 2);
    });
  const blocked = () => !!(armed || state === "stop" || (state === "pause" && saving));
  /* The one button under the wall: pause, continue or run again. */
  const drawHold = () => {
    const end = saved >= total && total > 0,
      paused = state === "pause" && !saving,
      waits = paused || (!!phase && opened !== "net"),
      [word, icon] = end ? ["Run again", "refresh"] : waits ? ["Continue", "go"] : ["Pause", "hold"],
      say = L(word);
    hold.setAttribute("aria-disabled", !end && blocked());
    hold.classList.toggle("due", phase === 2 && paused);
    wall.classList.toggle("paused", paused && !end && phase !== 1);
    if (hold.dataset.say === say) return;
    hold.dataset.say = say;
    hold.classList.toggle("quiet", icon === "hold");
    hold.replaceChildren(ico(icon), el("span", "", say));
  };

  const clear = () => {
    wall.classList.remove("off", "wait", "closed");
    $("#msg").textContent = "";
    $("#sign").textContent = "";
    mend.hidden = true;
  };
  const resume = () => {
    clearTimeout(timer);
    phase = 0;
    armed = null;
    state = "run";
    wall.classList.remove("boot");
    clear();
  };
  const fall = (kind) => {
    const [look, title, fix, sign] = FALL[kind];
    saving = made = 0;
    if (kind === "net") saved = done;
    else {
      had = Math.max(had, done);
      done = saved;
    }
    paint();
    state = "stop";
    phase = 1;
    wall.classList.remove("boot");
    void wall.offsetWidth;
    wall.classList.add(look);
    $("#sign").innerHTML = sign;
    $("#msg").replaceChildren(el("b", "", title), el("small", "", `${number(saved)} slides saved`));
    mend.textContent = fix;
    mend.hidden = false;
    light(kind, 1);
  };
  /* Only a save under way can be lost or waited for; else there must be something to lose, or all that is left. */
  const enough = () => saving || armed === "net" || done - saved >= Math.min((total * MAKE) / FULL / 4, total - saved);
  const press = (kind) => {
    if (armed || phase === 2 || (phase === 1 && kind !== opened)) return;
    const net = kind === "net";
    if (!phase) {
      if (saved >= total) return;
      state = "run";
      armed = kind;
      if (enough()) {
        armed = null;
        fall(kind);
      } else light(kind, 0);
      return;
    }
    phase = 2;
    paint();
    clear();
    if (kind === "power") wall.classList.add("boot");
    light(kind, 2);
    timer = setTimeout(
      () => {
        if (net) {
          resume();
          light(kind, 3);
        } else {
          wall.classList.remove("boot");
          state = "pause";
        }
      },
      net ? 900 : kind === "power" ? 1300 : 300,
    );
  };

  /* A case that waited happens as soon as there is enough to lose. */
  const strike = () => {
    if (saved >= total) {
      armed = null;
      light(null);
    } else if (enough()) {
      const kind = armed;
      armed = null;
      fall(kind);
    }
  };
  const cycle = (dt) => {
    if (armed) strike();
    if (state === "stop") return;
    if (saving) {
      saving = Math.max(0, saving - dt);
      if (!still) pulse();
      if (!saving) {
        sweep = done - saved;
        saved = done;
        made = 0;
        count();
      }
    } else if (blue < saved) {
      const to = still ? saved : Math.min(saved, blue + Math.ceil((sweep * dt) / SWEEP));
      for (; blue < to; blue++) cellAt(blue, BLUE);
    } else if (done > saved && (state === "pause" || done === total || made >= MAKE)) {
      saving = SAVING;
      count();
    } else if (state === "run" && done < total) {
      fraction += ((total * dt) / FULL) * (done < had ? AGAIN : 1);
      const to = Math.min(total, done + (fraction | 0));
      fraction %= 1;
      for (; done < to; done++) cellAt(done, AMBER);
      made += dt;
      count();
    }
  };
  const tick = (now) => {
    const dt = Math.min(now - previous, 60);
    previous = now;
    if (seen && total) cycle(dt);
    hold.disabled = state === "stop" && phase !== 2;
    if (over !== (total > 0 && saved >= total)) {
      over = !over;
      light(null);
    }
    drawHold();
    requestAnimationFrame(tick);
  };

  $$("[data-hit]").forEach((button) => (button.onclick = () => press(button.dataset.hit)));
  mend.onclick = () => {
    const kind = opened;
    press(kind);
    if (kind === "net") {
      $('[data-hit="net"]').focus({ preventScroll: true });
      return;
    }
    hold.disabled = false;
    hold.focus({ preventScroll: true });
    hold.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
  };
  hold.onclick = () => {
    if (saved >= total) $("#anew").click();
    else if (blocked()) return;
    else if (state === "pause") {
      state = "run";
      if (phase === 2) {
        phase = 0;
        light(opened, 3);
      }
    } else state = "pause";
  };
  wall.onclick = () => {
    if (wall.classList.contains("paused")) hold.click();
  };
  $("#anew").onclick = () => {
    resume();
    done = saved = made = saving = had = 0;
    paint();
    light(null);
  };
  /* The wall holds the message and the button of a case: bring it back when a case is touched below it. */
  $$("[data-hit]").forEach((button) =>
    button.addEventListener(
      "click",
      () => innerWidth <= 860 && wall.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" }),
    ),
  );
  light(null);
  new ResizeObserver(paint).observe(canvas);
  new IntersectionObserver(([e]) => (seen = e.isIntersecting)).observe($(".crash"));
  requestAnimationFrame(tick);

  onLanguage(count);
};
