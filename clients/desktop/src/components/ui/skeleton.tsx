/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: skeleton.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { ComponentProps, CSSProperties } from "react";
import { classNames } from "@/components/ui/class-names";

export type SkeletonProps = ComponentProps<"div"> & {
  width?: CSSProperties["width"];
  height?: CSSProperties["height"];
  radius?: CSSProperties["borderRadius"];
};

/** The shimmering place of content that is still loading. */
export function Skeleton({ width = "100%", height = 12, radius, className, style, ...rest }: SkeletonProps) {
  return (
    <div
      className={classNames("sg-skeleton", "sg-skeleton--shimmer", className)}
      style={{ width, height, borderRadius: radius, ...style }}
      {...rest}
    />
  );
}
