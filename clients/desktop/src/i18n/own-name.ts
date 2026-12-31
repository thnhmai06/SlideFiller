/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: own-name.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/* Characters of the private use area: nobody types them, so a file name in the same sentence is never taken for a mark. */
const START = "\uE000";
const END = "\uE001";

/** Marks a name of the app itself in a sentence, such as a tab or a button. `Sentence` draws it in italics. */
export const own = (name: string) => START + name + END;

/** The parts of a sentence. Every second one is a name of the app. */
export const partsOf = (text: string) => text.split(new RegExp(`${START}(.*?)${END}`));
