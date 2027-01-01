/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: about.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { formatNumber } from "@/lib/format";

export const about = {
  tagline: "A tool to automatically create presentations in bulk from templates.",
  creator: "Author",
  source: "Source code",
  about: "About",
  bug: "Report an issue",
  documentation: "Documentation",
  version: "Version",
  current: "Current version",
  notes: "What's new",
  recheck: "Check again",
  retry: "Try again",
  upToDate: "You're on the latest version",
  unchecked: "Updates not checked",
  never: "Never checked.",
  check: "Check",
  lastCheck: (at: string) => `Last checked: ${at}`,
  autoUpdate: "Update automatically",
  autoNote: "Download and update automatically when a new version is available.",
  channel: "Update channel",
  channels: { Stable: "Stable", Prerelease: "Pre-release" },
  checking: "Checking for updates…",
  checkingNote: "Connecting to GitHub Releases.",
  checkFailed: "Couldn't check for updates",
  checkFailedNote: "Couldn't reach GitHub Releases. Check your connection and try again.",
  downloadFailed: "Couldn't download the update",
  downloadFailedNote: "Check your connection and try again.",
  available: (version: string) => `New version: ${version}`,
  size: (megabytes: number) => `${formatNumber(megabytes)} MB`,
  update: "Update",
  downloading: "Downloading the update…",
  downloaded: (done: number, total: number) => `${formatNumber(done)} MB / ${formatNumber(total)} MB`,
  restart: "Restart to apply",
  restartNote: "Restart the app to apply the new version.",
  restartButton: "Restart",
  groups: {
    added: "Added",
    changed: "Changed",
    deprecated: "Deprecated",
    removed: "Removed",
    fixed: "Fixed",
    security: "Security",
  },
  supportTitle: "Support",
  supportText: [
    "SlideFiller is free and open-source software, built to make creating and filling presentations in bulk simple, convenient and fast.",
    "If SlideFiller helps you, your support keeps the project going: development, bug fixes and new features.",
    "Every contribution, big or small, is appreciated. Thank you for supporting SlideFiller! 💙",
  ],
  signature: "Mai Thành, author of SlideFiller",
  heart: "Support SlideFiller",
  credits: "Credits",
  roles: { creator: "Author, developer, UI/UX", logo: "Logo" },
};
