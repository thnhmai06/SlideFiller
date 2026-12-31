/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: empty-state.stories.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { dark, keptColors } from "@/components/ui/story-setup";

const meta = {
  component: EmptyState,
  args: {
    icon: "running",
    title: "Không có lượt chạy nào đang chạy",
    action: <Button variant="primary">Tạo mới</Button>,
  },
  parameters: keptColors,
} satisfies Meta<typeof EmptyState>;
export default meta;
type Story = StoryObj<typeof meta>;

export const WithAction: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("heading")).toHaveTextContent("Không có lượt chạy nào đang chạy");
  },
};
export const Dark: Story = { ...dark };
