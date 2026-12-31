/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: avatar.stories.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor, within } from "storybook/test";
import appIcon from "@/assets/brand/app-icon.png";
import { Avatar } from "@/components/ui/avatar";
import { dark } from "@/components/ui/story-setup";

const meta = { component: Avatar, args: { initials: "MT", size: 36 } } satisfies Meta<typeof Avatar>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Initials: Story = {};
export const Picture: Story = { args: { src: appIcon } };

export const BrokenPicture: Story = {
  args: { src: "/missing.png" },

  play: async ({ canvasElement }) => {
    await waitFor(() => expect(within(canvasElement).getByText("MT")).toBeVisible());
  },
};

export const Dark: Story = { ...dark };
