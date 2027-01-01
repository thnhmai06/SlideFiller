/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: notice.stories.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { Notice } from "@/components/ui/notice";
import { dark, width } from "@/components/ui/story-setup";

const meta = {
  component: Notice,
  args: { children: "Không thấy file dữ liệu." },
  decorators: [width(420)],
} satisfies Meta<typeof Notice>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Danger: Story = {
  args: { tone: "danger" },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("alert")).toHaveTextContent("Không thấy file dữ liệu.");
  },
};

export const Tones: Story = {
  render: () => (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <Notice tone="info">Đã thêm 2 file dữ liệu.</Notice>
      <Notice tone="ok">Lượt chạy đã xong.</Notice>
      <Notice tone="warn">Đã có file này trong thư mục.</Notice>
      <Notice tone="danger">Không thấy file dữ liệu.</Notice>
    </div>
  ),
};
export const Dark: Story = { render: Tones.render, globals: dark.globals, decorators: [...dark.decorators] };
