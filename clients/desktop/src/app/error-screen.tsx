/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: error-screen.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { Component, type ErrorInfo, type ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icon";
import { Notice } from "@/components/ui/notice";
import type { Files } from "@/platform/platform";
import { exportLogs } from "@/services/export-logs";
import type { Language, Theme } from "@/services/preferences";
import { wordsOf } from "@/services/services";
import { LoneScreen } from "./lone-screen";

type BoundaryProps = { files: Pick<Files, "writeFailure">; fallback: () => ReactNode; children: ReactNode };

/** Shows `fallback` once a part of the page cannot be drawn, instead of an empty window, and keeps the error. */
export class ErrorBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown, { componentStack }: ErrorInfo) {
    // Only what names the fault: no props and no state, which hold what the user's files say.
    const { name, message, stack } = error instanceof Error ? error : new Error(String(error));
    const text = [new Date().toISOString(), `${name}: ${message}`, stack, componentStack].join("\n");
    // The screen stands on its own, also when nothing can be written.
    void this.props.files.writeFailure(text).catch(() => {});
  }

  render() {
    return this.state.failed ? this.props.fallback() : this.props.children;
  }
}

type ErrorScreenProps = {
  language: Language;
  theme: Theme;
  files: Files;
  onReload: () => void;
};

export function ErrorScreen({ language, theme, files, onReload }: ErrorScreenProps) {
  const { desktop, settings } = wordsOf(language);
  const text = desktop.crashed;
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const save = async () => {
    setFailed(false);
    setBusy(true);
    await exportLogs(files).catch(() => setFailed(true));
    setBusy(false);
  };
  return (
    <LoneScreen language={language} theme={theme}>
      <EmptyState
        role="alert"
        icon="error-circle"
        title={text.title}
        action={
          <div style={{ display: "flex", gap: "var(--space-3)" }}>
            <Button variant="primary" onClick={onReload}>
              <Icon name="arrow-reset" size={14} /> <span>{text.reload}</span>
            </Button>
            <Button disabled={busy} onClick={() => void save()}>
              <Icon name="download" size={14} /> <span>{settings.exportLogs}</span>
            </Button>
          </div>
        }
      >
        {text.body}
      </EmptyState>
      {failed ? <Notice tone="danger">{settings.exportFailed}</Notice> : null}
    </LoneScreen>
  );
}
