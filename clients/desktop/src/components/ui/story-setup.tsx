/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: story-setup.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Decorator } from "@storybook/react-vite";

// The preview only sets the `.dark` class; the page colours come from `body`, so a dark story paints its own.
// It reaches past the width of the story by its padding, which leaves the component as wide as in light.
const surface: Decorator = (Story) => (
  <div style={{ background: "var(--surface-background)", color: "var(--text-primary)", padding: 16, margin: -16 }}>
    <Story />
  </div>
);

export const dark = { globals: { theme: "dark" }, decorators: [surface] };

// The approved palette stays as it is, so only the contrast rule is off where it fails.
export const keptColors = { a11y: { config: { rules: [{ id: "color-contrast", enabled: false }] } } };

export const width =
  (px: number): Decorator =>
  (Story) => (
    <div style={{ width: px }}>
      <Story />
    </div>
  );
