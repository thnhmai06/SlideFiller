/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: share.js
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/* On a phone or tablet there is nothing to install: the page is sent to a computer instead. */
import { $ } from "./dom.js";
import { L, en } from "./language.js";
import { ORIGIN, PAGES, localize } from "./pages.js";

export const startShare = () => {
  const agent = navigator.userAgent;
  /* An iPad says that it is a Mac, but no Mac has a touch screen. */
  if (!/Android|iPhone|iPad/.test(agent) && !(/Mac/.test(agent) && navigator.maxTouchPoints > 1)) return;
  $("#send").hidden = false;
  $("#download").classList.add("handheld");
  $("#sendGo").onclick = async () => {
    const url = ORIGIN + localize(PAGES.download.path, en);
    if (navigator.share)
      try {
        return await navigator.share({ title: L("Download SlideFiller"), url });
      } catch (e) {
        if (e.name === "AbortError") return;
      }
    try {
      await navigator.clipboard.writeText(url);
      $("#sent").textContent = L("Link copied.");
    } catch {
      $("#sent").textContent = L("Could not copy the link. Copy it from the address bar.");
    }
  };
};
