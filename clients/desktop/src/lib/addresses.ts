/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: addresses.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

const SITE = "https://thnhmai06.github.io/SlideFiller/";

/** The page that tells about the project. It chooses its language itself. */
export const ABOUT_PAGE = `${SITE}about/`;

/** The documentation in a language of the app. */
export const guideOf = (language: "en" | "vi") => `${SITE}docs/${language}/`;
