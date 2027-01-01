/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: lone-screen.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { ReactNode } from "react";
import type { Language, Theme } from "@/services/preferences";

/** A screen that takes the place of the whole app. It needs no service, as those may be what failed. */
export function LoneScreen({ language, theme, children }: { language: Language; theme: Theme; children: ReactNode }) {
  const dark = theme === "system" ? matchMedia("(prefers-color-scheme: dark)").matches : theme === "dark";
  return (
    <div className={dark ? "kit-root dark" : "kit-root"} lang={language}>
      <div className="kit">
        <main className="kit-main" style={{ justifyContent: "center" }}>
          {children}
        </main>
      </div>
    </div>
  );
}
