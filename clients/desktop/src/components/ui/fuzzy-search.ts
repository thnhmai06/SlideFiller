/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: fuzzy-search.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { Fzf } from "fzf";

/** Drops accents only; the case stays because fzf scores camelCase. */
export const stripAccents = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").replace(/Đ/g, "D");

const itself = (item: unknown) => String(item);

/**
 * The items whose name fits what is typed, best first. Letters may be skipped, and case, accents and spaces do not
 * count. An exact name leads; equal scores keep their order, and nothing typed keeps every item.
 */
export function fuzzySearch<T>(items: T[], typed: string, nameOf: (item: T) => string = itself): T[] {
  const needle = stripAccents(typed).replace(/\s/g, "");
  if (!needle) return items;
  const low = (text: string) => text.trim().toLowerCase();
  const exact = items.filter((item) => low(nameOf(item)) === low(typed));
  // The options are wrapped because fzf's types ask for a selector only for non-string items.
  const finder = new Fzf(
    items.map((item) => ({ item, name: stripAccents(nameOf(item)) })),
    { selector: (entry) => entry.name, casing: "case-insensitive" },
  );
  const found = finder.find(needle).map((result) => result.item.item);
  return exact.length ? [...exact, ...found.filter((item) => !exact.includes(item))] : found;
}
