/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: slide-canvas.stories.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { SlideCanvas } from "@/components/ui/slide-canvas";
import { dark, width } from "@/components/ui/story-setup";
import { shapes } from "@/components/ui/story-shapes";

const meta = {
  component: SlideCanvas,
  args: { shapes, label: "Slide mẫu" },
  decorators: [width(420)],
} satisfies Meta<typeof SlideCanvas>;
export default meta;
type Story = StoryObj<typeof meta>;

/** Without a picture only the frames are there. */
export const Blank: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("img", { name: "Slide mẫu" })).toBeVisible();
  },
};

export const Picking: Story = {
  args: { pick: { selected: "photo", label: (name) => `Chọn khung ảnh ${name}`, onPick: fn() } },
  play: async ({ args, canvasElement }) => {
    const shape = within(canvasElement).getByRole("button", { name: "Chọn khung ảnh Ảnh học sinh" });
    await expect(shape).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(shape);
    await expect(args.pick?.onPick).toHaveBeenCalledWith("photo");
  },
};

export const Loading: Story = {
  args: { loading: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("img", { name: "Slide mẫu" })).toHaveAttribute("aria-busy", "true");
  },
};

/** A picture that cannot be read leaves the slide blank, not a skeleton for ever. */
export const Broken: Story = {
  args: { picture: "data:image/png;base64,AAAA" },
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(within(canvasElement).getByRole("img", { name: "Slide mẫu" })).not.toHaveAttribute("aria-busy"),
    );
  },
};

export const Dark: Story = { args: Picking.args, globals: dark.globals, decorators: [width(420), ...dark.decorators] };
