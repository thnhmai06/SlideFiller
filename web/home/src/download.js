/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: download.js
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/* The download page: the package for the visitor's computer and how to install it. */
import { $, $$, el, ico, IMG } from "./dom.js";
import { en, onLanguage } from "./language.js";
import { newest } from "./releases.js";

const PAGE = "https://github.com/thnhmai06/SlideFiller/releases";
const API = "https://api.github.com/repos/thnhmai06/SlideFiller/releases";
/* What a visitor gets from each channel. The stable one is GitHub's latest release. */
const CHANNELS = [
  ["Stable", "Finished versions, for everyday work."],
  ["Pre-release", "New features first. These versions are less tested."],
];
/* Name, x64 package, ARM package, and the install steps: a drawing and a sentence each. */
const SYSTEMS = [
  [
    "Windows",
    "win-x64-Portable.zip",
    "win-arm64-Portable.zip",
    [
      ["zip", "Unzip the file into a folder of its own."],
      ["app", "Open SlideFiller."],
      ["guard", 'If "Windows protected your PC" appears, choose More info, then Run anyway.'],
    ],
  ],
  [
    "macOS",
    "osx-x64-Portable.zip",
    "osx-arm64-Portable.zip",
    [
      ["drag", "Unzip it, then use Finder to move SlideFiller to Applications."],
      [
        "term",
        "If macOS says that the app is damaged, run this command once in Terminal: `xattr -dr com.apple.quarantine /Applications/SlideFiller.app`",
      ],
      ["app", "Open SlideFiller."],
    ],
  ],
  [
    "Linux",
    "linux-x64.AppImage",
    "linux-arm64.AppImage",
    [
      ["file", "Move the file to the folder where you want to keep the app."],
      ["term", "Allow it to run: `chmod +x SlideFiller-*.AppImage`"],
      ["app", "Open the file."],
    ],
  ],
];
const ARCH = [
  ["x64 (Intel, AMD)", "ARM64"],
  ["x64 (Intel)", "ARM64 (Apple silicon)"],
  ["x64 (Intel, AMD)", "ARM64"],
];
/* The oldest system each package runs on, in the order of SYSTEMS. */
const NEEDS = [
  "Windows 10 1903 and later",
  "macOS 14 and later",
  "glibc 2.35 and later, WebKitGTK 4.1",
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
  /* The release of the pre-release channel: undefined until GitHub was asked, null without an answer. */
  early,
  offer = () => {};
/** Asks GitHub for the version and the sizes of the latest release. Without an answer the page goes on without them. */
export const askRelease = async () => {
  if (release) return;
  try {
    const response = await fetch(`${API}/latest`);
    if (!response.ok) return;
    release = await response.json();
    offer();
  } catch {
    /* The links always lead to the latest release, so the download still works. */
  }
};

const askEarly = async () => {
  if (early) return;
  try {
    const response = await fetch(`${API}?per_page=20`);
    early = (response.ok && newest(await response.json())) || null;
  } catch {
    early = null;
  }
  offer();
};

export const startDownload = () => {
  const osBox = $("#os"),
    archBox = $("#arch"),
    channelBox = $("#channel");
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
      file = `SlideFiller-${system[+archBox.value + 1]}`,
      ahead = channelBox.value === "1",
      offered = ahead ? early : release;
    /* The link of the stable channel needs no answer from GitHub. */
    $("#best").href = !ahead
      ? `${PAGE}/latest/download/${file}`
      : early
        ? `${PAGE}/download/${encodeURIComponent(early.tag_name)}/${file}`
        : PAGE;
    $("#best").replaceChildren(
      ...(ahead && early === null ? ["See all versions on GitHub"] : [ico("download"), `Download for ${system[0]}`]),
    );
    $("#need").textContent = NEEDS[osBox.value];
    $("#what").textContent = !ahead
      ? CHANNELS[0][1]
      : early === null
        ? "GitHub did not answer. Choose a version there."
        : early && !early.prerelease
          ? "No pre-release is newer now, so this is the stable version."
          : CHANNELS[1][1];
    const size = offered?.assets.find((a) => a.name === file)?.size;
    $("#size").textContent = [
      "Portable",
      offered?.name || offered?.tag_name,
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
  options(
    channelBox,
    CHANNELS.map((channel) => channel[0]),
  );
  channelBox.onchange = () => {
    if (channelBox.value === "1") askEarly();
    offer();
  };
  const agent = navigator.userAgent,
    mine = /Mac/.test(agent) ? 1 : /Linux|X11/.test(agent) && !/Android/.test(agent) ? 2 : 0;
  choose(mine, mine === 1);

  onLanguage(() => guide(shown));
};
