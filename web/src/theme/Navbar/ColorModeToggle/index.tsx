/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: index.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

// The theme button of the home page: two states. Docusaurus's own button also offers "system".
import { useColorMode } from "@docusaurus/theme-common";
import { translate } from "@docusaurus/Translate";
import { flushSync } from "react-dom";
import { reveal } from "../../../../home/src/reveal.js";
import { THEME_DARK, THEME_LIGHT } from "../../icons";

export default function ColorModeToggle({ className }: { className?: string }) {
  const { colorMode, setColorMode } = useColorMode();
  const dark = colorMode === "dark";
  const light = translate({ id: "header.theme.light", message: "Light" });
  const night = translate({ id: "header.theme.dark", message: "Dark" });
  const label = translate(
    { id: "header.theme.button", message: "Theme: {now}. Click to switch to {next}." },
    { now: dark ? night : light, next: dark ? light : night },
  );
  return (
    <button
      type="button"
      className={`header-theme ${className ?? ""}`}
      title={label}
      aria-label={label}
      onClick={(e) => reveal(e.currentTarget, e.nativeEvent, () => flushSync(() => setColorMode(dark ? "light" : "dark")))}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={dark ? THEME_DARK : THEME_LIGHT} />
      </svg>
    </button>
  );
}
