/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: releases.js
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/** The newest release of a list from GitHub that has its packages already, a finished version or a pre-release. */
export const newest = (releases) =>
  releases
    .filter((release) => !release.draft && release.assets.some((asset) => asset.name.endsWith("-Portable.zip")))
    .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))[0];
