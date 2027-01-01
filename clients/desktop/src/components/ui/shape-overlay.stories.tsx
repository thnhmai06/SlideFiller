/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: shape-overlay.stories.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
import { ShapeOverlay } from "@/components/ui/shape-overlay";
import { dark } from "@/components/ui/story-setup";

const meta = {
  component: ShapeOverlay,
  args: { state: "unassigned", style: { width: 160, height: 100 } },
} satisfies Meta<typeof ShapeOverlay>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Unassigned: Story = {};
export const Assigned: Story = { args: { state: "assigned" } };
export const Dark: Story = { ...dark, args: { state: "assigned" } };
