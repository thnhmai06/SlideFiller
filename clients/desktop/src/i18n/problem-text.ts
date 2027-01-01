/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: problem-text.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Problem } from "@/daemon/contract";
import type { Words } from "./en";

/** What a problem is, in one short sentence. A type of a newer daemon has only its English message. */
export function problemText(words: Words, problem: Problem): string {
  const text = words.problems.short[problem.type] as ((problem: Problem) => string) | undefined;
  return text ? text(problem) : problem.message;
}

/** What to do about the problem that stopped a worksheet, or `null`. */
export function problemHelp(words: Words, problem: Problem, now: { kept: boolean; inApp: boolean }): string | null {
  const text = words.problems.help[problem.type] as ((problem: Problem, at: typeof now) => string) | undefined;
  return text ? text(problem, now) : null;
}
