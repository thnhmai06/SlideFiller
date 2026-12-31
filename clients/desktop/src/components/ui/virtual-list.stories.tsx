/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: virtual-list.stories.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fireEvent, waitFor, within } from "storybook/test";
import { dark, width } from "@/components/ui/story-setup";
import { VirtualList } from "@/components/ui/virtual-list";

const meta = {
  component: VirtualList,
  args: {
    count: 10_000,
    "aria-label": "Các hàng của Lop10A",
    itemHeight: () => 28,
    renderItem: (index: number) => <div style={{ padding: "2px 12px" }}>Hàng {index + 1}</div>,
  },
  decorators: [width(320)],
} satisfies Meta<typeof VirtualList>;
export default meta;
type Story = StoryObj<typeof meta>;

export const TenThousand: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole("listitem").length).toBeLessThan(30);
    const list = canvas.getByRole("list");
    list.scrollTop = 28 * 5000;
    await fireEvent.scroll(list);
    await waitFor(() => expect(canvas.getByText("Hàng 5001")).toBeVisible());
    await expect(canvas.getAllByRole("listitem").length).toBeLessThan(30);
  },
};
export const Dark: Story = { globals: dark.globals, decorators: [width(320), ...dark.decorators] };
