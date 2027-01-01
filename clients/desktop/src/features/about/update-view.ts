/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: update-view.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { UpdateState } from "@/daemon/contract";

/** An "up to date" answer older than this says nothing any more. */
const STALE = 7 * 24 * 60 * 60 * 1000;

export type UpdateView =
  "upToDate" | "unchecked" | "checking" | "checkFailed" | "downloadFailed" | "available" | "downloading" | "restart";

/** What the update card shows. A copy that was not packaged stays `Idle`, which claims nothing. */
export function updateView({ status, lastChecked, release, error }: UpdateState, now: number): UpdateView {
  switch (status) {
    case "Idle":
      return "unchecked";
    case "UpToDate":
      return lastChecked && now - Date.parse(lastChecked) <= STALE ? "upToDate" : "unchecked";
    case "Checking":
      return "checking";
    case "Available":
      return "available";
    case "Downloading":
      return "downloading";
    case "RestartRequired":
      return "restart";
    case "Failed":
      // A download can be tried again only while the release is still known.
      return release && error?.type === "Update.DownloadFailed" ? "downloadFailed" : "checkFailed";
  }
}
