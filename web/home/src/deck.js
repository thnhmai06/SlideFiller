/* Real windows of the app in a deck on the download page, and the tilt of the deck and the certificate. */
import { $, $$, el, still, IMG } from "./dom.js";
import { en, onLanguage } from "./language.js";
import { dark, onTheme } from "./theme.js";

/* Tab, its names, the part that stands out [x,y,w,h] as fractions, and the alt text. */
const TABS = [
  [
    "new",
    "Tạo mới",
    "New",
    [0.075, 0.25, 0.845, 0.36],
    "The New tab: the whole app window, with columns assigned to placeholders under Replace Text brought forward",
  ],
  [
    "progress",
    "Tiến độ",
    "Progress",
    [0.083, 0.493, 0.849, 0.334],
    "The Progress tab: the whole app window, with the run and its progress bars brought forward",
  ],
  [
    "results",
    "Kết quả",
    "Results",
    [0.11, 0.535, 0.82, 0.445],
    "The Results tab: the whole app window, with the finished run's worksheets brought forward",
  ],
];
const TILT = [12, -18, 4];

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
  const cards = TABS.map(([name, , , [x, y, w, h], alt]) => {
    const card = el("span", "tabcard"),
      image = el("img"),
      part = el("i");
    image.alt = alt;
    card.dataset.tab = name;
    part.setAttribute("aria-hidden", "true");
    part.style.cssText = `left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${h * 100}%;background-size:${100 / w}% ${100 / h}%;background-position:${(x / (1 - w)) * 100}% ${(y / (1 - h)) * 100}%`;
    card.append(image, part);
    deck.append(card);
    return card;
  });
  /* order[d] is the card in slot d, 0 being the front. */
  let order = [0, 1, 2],
    hot = -1,
    ringed = -1,
    narrow = false,
    rest = performance.now(),
    seen = false;

  const slotAt = (d) => `translate3d(${d * 11}%,${d * (narrow ? -31 : -19) + 8}%,${-d * 110}px)`;
  const stack = () =>
    order.forEach((c, d) => {
      cards[c].style.transform = slotAt(d) + (hot === d ? " translateY(-7px)" : "");
      cards[c].classList.toggle("focused", ringed === d);
      cards[c].classList.toggle("top", !d);
    });
  const names = () =>
    hits.forEach((button, d) =>
      button.setAttribute("aria-label", `${en ? "Show" : "Xem"} ${TABS[order[d || 1]][en ? 2 : 1]}`),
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
  /* One picture goes round the end of the deck: the front one leaves to the back, or the back one comes to the front. It is unseen while it changes sides. */
  const turn = (by) => {
    const round = cards[order[by === 1 ? 0 : 2]];
    order = [...order.slice(by), ...order.slice(0, by)];
    stack();
    names();
    if (!still)
      round.animate(
        [
          { transform: slotAt(0), opacity: 1 },
          { transform: slotAt(0) + " translateY(24%)", opacity: 0, offset: 0.45 },
          { transform: slotAt(2) + " translateY(-14%)", opacity: 0, offset: 0.46 },
          { transform: slotAt(2), opacity: 1 },
        ],
        { duration: 900, easing: "ease-in-out", direction: by === 1 ? "normal" : "reverse" },
      );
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

  /* One picture of each tab for each language and theme. */
  const screens = () => {
    cards.forEach((card) => {
      const url = `${IMG}tab-${card.dataset.tab}-${en ? "en" : "vi"}${dark() ? "-dark" : ""}.webp`;
      $("img", card).src = url;
      $("i", card).style.backgroundImage = `url(${url})`;
    });
    names();
  };
  screens();
  const award = $(".award");
  award.parentElement.style.perspective = "1200px";
  lean(award, award, [0, 0, 0], 14);

  onTheme(screens);
  onLanguage(screens);
};
