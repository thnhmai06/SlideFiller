/* The download page: the package for the visitor's computer and how to install it. */
import { $, $$, el, ico, IMG } from "./dom.js";
import { en, onLanguage } from "./language.js";

const BASE = "https://github.com/thnhmai06/SlideFiller/releases/latest/download/SlideFiller-";
const LATEST = "https://api.github.com/repos/thnhmai06/SlideFiller/releases/latest";
/* Name, x64 package, ARM package, and the install steps: a drawing and a sentence each. */
const SYSTEMS = [
  [
    "Windows",
    "win-x64-Portable.zip",
    "win-arm64-Portable.zip",
    [
      ["zip", "Giải nén file .zip vào một thư mục riêng của bạn."],
      ["app", "Mở SlideFiller."],
      ["guard", 'Nếu hiện "Windows protected your PC", chọn More info rồi Run anyway.'],
    ],
  ],
  [
    "macOS",
    "osx-x64-Portable.zip",
    "osx-arm64-Portable.zip",
    [
      ["drag", "Giải nén, rồi dùng Finder chuyển SlideFiller vào Applications."],
      [
        "term",
        "Nếu macOS báo ứng dụng bị hỏng, chạy lệnh này một lần trong Terminal: `xattr -dr com.apple.quarantine /Applications/SlideFiller.app`",
      ],
      ["app", "Mở SlideFiller."],
    ],
  ],
  [
    "Linux",
    "linux-x64.AppImage",
    "linux-arm64.AppImage",
    [
      ["file", "Chuyển file vào thư mục bạn muốn để ứng dụng."],
      ["term", "Cho phép chạy: `chmod +x SlideFiller-*.AppImage`"],
      ["app", "Mở file."],
    ],
  ],
];
const ARCH = [
  ["x64 (Intel, AMD)", "ARM64"],
  ["x64 (Intel)", "ARM64 (Apple silicon)"],
  ["x64 (Intel, AMD)", "ARM64"],
];

/* Drawings of what the person sees at each step, not screenshots of the systems. */
const FOLDER =
  '<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M3 8a4 4 0 0 1 4-4h11l5 5h18a4 4 0 0 1 4 4v19a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z" fill="#ffc34d"/><path d="M3 16h42v16a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z" fill="#ffd57f"/></svg>';
const MARK = `<img src="${IMG}mark.webp" alt="">`,
  ARROW = '<svg class="ic go" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-go"/></svg>',
  thing = (picture, name) => `<span class="thing">${picture}<b>${name}</b></span>`,
  paper = (name) => `<span class="paper">${name}</span>`,
  escape = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
const DRAW = {
  zip: () => thing(paper(".zip"), "SlideFiller.zip") + ARROW + thing(FOLDER, "SlideFiller"),
  drag: () => thing(MARK, "SlideFiller") + ARROW + thing(FOLDER, "Applications"),
  file: () => thing(paper(".AppImage"), "SlideFiller") + ARROW + thing(FOLDER, "Apps"),
  app: () =>
    `<span class="win"><i><s></s><s></s><s></s></i><img src="${IMG}app-new-ready${en ? "-en" : ""}.webp" alt=""></span>`,
  guard: () => `<span class="ask2"><b>Windows protected your PC</b><u>More info</u><em>Run anyway</em></span>`,
  term: (code) => `<span class="term"><i><s></s><s></s><s></s></i><code>$ ${escape(code)}<q></q></code></span>`,
};

let release,
  offer = () => {};
/** Asks GitHub for the version and the sizes of the latest release. Without an answer the page goes on without them. */
export const askRelease = async () => {
  if (release) return;
  try {
    const response = await fetch(LATEST);
    if (!response.ok) return;
    release = await response.json();
    offer();
  } catch {
    /* The links always lead to the latest release, so the download still works. */
  }
};

export const startDownload = () => {
  const osBox = $("#os"),
    archBox = $("#arch");
  let shown = 0;

  const guide = (os) => {
    shown = os;
    $$("#sys button").forEach((button, i) => button.setAttribute("aria-pressed", i === os));
    $("#open").replaceChildren(
      ...SYSTEMS[os][3].map(([drawing, text]) => {
        const item = el("li"),
          picture = el("div", "draw"),
          sentence = el("p"),
          parts = text.split("`");
        picture.setAttribute("aria-hidden", "true");
        picture.innerHTML = DRAW[drawing](parts[1]);
        parts.forEach((x, n) => x && sentence.append(n % 2 ? el("code", "", x) : x));
        item.append(picture, sentence);
        return item;
      }),
    );
  };
  const options = (box, names) =>
    box.replaceChildren(
      ...names.map((name, i) => {
        const option = el("option", "", name);
        option.value = i;
        return option;
      }),
    );
  offer = () => {
    const system = SYSTEMS[osBox.value],
      asset = system[+archBox.value + 1];
    $("#best").href = BASE + asset;
    $("#best").replaceChildren(ico("download"), `Tải cho ${system[0]}`);
    const size = release?.assets.find((a) => a.name === "SlideFiller-" + asset)?.size;
    $("#size").textContent = [
      "Portable",
      release?.tag_name.replace(/^v/, ""),
      /* Decimal megabytes, as the file managers of macOS and Linux count them. */
      size && `${Math.round(size / 1e6)} MB`,
    ]
      .filter(Boolean)
      .join(" · ");
  };
  const choose = (os, arm) => {
    osBox.value = os;
    options(archBox, ARCH[os]);
    archBox.value = arm ? 1 : 0;
    offer();
    guide(os);
  };

  $("#sys").append(
    ...SYSTEMS.map((system, i) => {
      const button = el("button", "", system[0]);
      button.onclick = () => guide(i);
      return button;
    }),
  );
  options(
    osBox,
    SYSTEMS.map((system) => system[0]),
  );
  /* Every Mac sold now has Apple silicon. */
  osBox.onchange = () => choose(+osBox.value, osBox.value === "1");
  archBox.onchange = offer;
  const agent = navigator.userAgent,
    mine = /Mac/.test(agent) ? 1 : /Linux|X11/.test(agent) && !/Android/.test(agent) ? 2 : 0;
  choose(mine, mine === 1);

  onLanguage(() => guide(shown));
};
