/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: icon.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { ComponentProps } from "react";
import { type IconName, icons } from "@/components/ui/icon-data";

export type IconProps = Omit<ComponentProps<"svg">, "name"> & {
  name: IconName;
  size?: number;
  filled?: boolean;
  title?: string;
};

const glyphs: Record<string, string> = icons;

/** A Fluent UI glyph that takes the colour of its text. */
export function Icon({ name, size = 20, filled = false, title, style, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      role={title ? "img" : "presentation"}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      style={{ display: "block", flex: "0 0 auto", ...style }}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: the markup is the bundled icon set, never input.
      dangerouslySetInnerHTML={{ __html: (filled && glyphs[`${name}-filled`]) || icons[name] }}
      {...rest}
    />
  );
}
