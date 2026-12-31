/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: slide-thumb.stories.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { SlideThumb } from "@/components/ui/slide-thumb";
import { dark, width } from "@/components/ui/story-setup";
import { shapes } from "@/components/ui/story-shapes";

const meta = {
  component: SlideThumb,
  args: { index: 1, label: "Slide 1", shapes, onSelect: fn() },
  decorators: [width(140)],
} satisfies Meta<typeof SlideThumb>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Idle: Story = {
  play: async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button"));
    await expect(args.onSelect).toHaveBeenCalledOnce();
  },
};
export const Selected: Story = { args: { selected: true, title: "Bấm để xem trước" } };
export const Taken: Story = {
  args: { note: "used in another box" },
  play: async ({ canvasElement }) => {
    const thumb = within(canvasElement).getByRole("button", { name: /used in another box/ });
    await expect(thumb).toHaveAttribute("aria-disabled", "true");
  },
};
export const Loading: Story = { args: { loading: true } };
export const Dark: Story = {
  args: { selected: true },
  globals: dark.globals,
  decorators: [width(140), ...dark.decorators],
};
