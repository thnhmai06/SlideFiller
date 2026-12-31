/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: refused-screen.stories.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, spyOn, userEvent, within } from "storybook/test";
import { keptColors } from "@/components/ui/story-setup";
import { RefusedScreen } from "./refused-screen";

const meta = {
  component: RefusedScreen,
  parameters: { ...keptColors, layout: "fullscreen" },
  args: { folder: "/opt/SlideFiller-Data", language: "en", theme: "light", onQuit: fn() },
} satisfies Meta<typeof RefusedScreen>;
export default meta;
type Story = StoryObj<typeof meta>;

export const English: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const copy = spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    await userEvent.click(canvas.getByRole("button", { name: "/opt/SlideFiller-Data" }));
    await expect(copy).toHaveBeenCalledWith("/opt/SlideFiller-Data");
    await expect(await canvas.findByText("Copied")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Quit" }));
    await expect(args.onQuit).toHaveBeenCalled();
  },
};

export const Vietnamese: Story = { args: { language: "vi" } };

export const VietnameseDark: Story = { args: { language: "vi", theme: "dark" } };

export const LongPath: Story = {
  args: { language: "vi", folder: "C:\\Program Files\\Phần mềm của trường\\SlideFiller\\SlideFiller-Data" },
};
