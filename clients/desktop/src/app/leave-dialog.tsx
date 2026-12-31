/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: leave-dialog.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { useStore } from "zustand";
import { Dialog } from "@/components/ui/dialog";
import { useServices, useWords } from "@/services/services";

/** Stays while a restart waits for the daemon. */
export function LeaveDialog() {
  const { leaving } = useServices();
  const words = useWords();
  const text = words.desktop.leave;
  const leave = useStore(leaving.store);
  if (!leave?.restart) return null;
  return (
    <Dialog title={text.stopping} closeLabel={words.common.close} onDismiss={() => {}}>
      <div className="sg-confirm" role="status">
        <p>{text.restarting}</p>
      </div>
    </Dialog>
  );
}
