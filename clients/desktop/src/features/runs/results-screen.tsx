/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: results-screen.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { EmptyState } from "@/components/ui/empty-state";
import { useWords } from "@/services/services";
import { RunFrame } from "./run-frame";

/** A record of what was done, by how long ago. Deleting here never touches the presentations. */
export function ResultsScreen() {
  const words = useWords().runs.results;
  return (
    <RunFrame
      tab="results"
      empty={
        <EmptyState icon="result" title={words.empty}>
          {words.emptyText}
        </EmptyState>
      }
    />
  );
}
