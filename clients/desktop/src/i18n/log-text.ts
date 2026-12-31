/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: log-text.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Content, Problem } from "@/daemon/contract";
import type { Words } from "./en";
import { problemText } from "./problem-text";

type Line = { level: string; content: Content | Problem | null; message?: string };
/** Where the line belongs: the file name of the workbook, and the number of the row. */
export type LinePlace = { workbook?: string; row?: number };
/** What a sentence needs beside its own content. */
export type LineContext = Required<LinePlace> & { reason: (problem: Problem) => string };

/**
 * What a line of the log of a run says: `[Text|Image "name": ]what happened[ (details)]`.
 */
export function logText(words: Words, line: Line, { workbook = "", row = 0 }: LinePlace = {}): string {
  const { content } = line;
  if (!content) return line.message ?? "";
  const reason = (problem: Problem) => plainQuotes(problemText(words, problem));
  const text = (words.log.lines as Record<string, unknown>)[content.type] as
    | ((content: Content, context: LineContext) => string)
    | undefined;
  if (text) {
    try {
      const what = text(content as Content, { workbook, row, reason });
      return "item" in content ? `${content.item.kind} "${content.item.name}": ${what}` : what;
    } catch {
      // The log of an older version holds other data under the same type.
      return line.message ?? content.type;
    }
  }
  // A type of a newer daemon has only its English sentence: a problem carries it, any other content leaves it on the line.
  if (!(content as Problem).message && !(content.type in words.problems.short)) return line.message ?? content.type;
  const problem = reason(content as Problem);
  return line.level === "Error" || line.level === "Critical" ? words.log.error(problem) : problem;
}

const plainQuotes = (text: string) => text.replace(/[“”]/g, '"');
