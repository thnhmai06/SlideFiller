/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: confirm-dialog.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

export type ConfirmDialogProps = {
  title: string;
  closeLabel: string;
  confirmLabel: string;
  cancelLabel: string;
  icon?: ReactNode;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children: ReactNode;
};

/** Asks before something that cannot be undone. */
export function ConfirmDialog({
  title,
  closeLabel,
  confirmLabel,
  cancelLabel,
  icon,
  danger = true,
  onConfirm,
  onCancel,
  children,
}: ConfirmDialogProps) {
  return (
    <Dialog
      title={title}
      closeLabel={closeLabel}
      icon={icon}
      onDismiss={onCancel}
      actions={
        <>
          <Button onClick={onCancel}>{cancelLabel}</Button>
          <Button variant={danger ? "danger" : "primary"} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="sg-confirm">{children}</div>
    </Dialog>
  );
}
