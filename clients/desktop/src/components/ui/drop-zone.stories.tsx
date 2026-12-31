/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: drop-zone.stories.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { DropZone } from "@/components/ui/drop-zone";
import { Icon } from "@/components/ui/icon";
import { dark, keptColors, width } from "@/components/ui/story-setup";

const meta = {
  component: DropZone,
  args: {
    label: "Kéo file dữ liệu vào đây",
    hint: "Cho phép thả nhiều file. Hỗ trợ: .xls, .xlsx, .xltx, .xlsb, .csv, .tsv",
    action: (
      <>
        <Icon name="add" size={16} />
        <span>Thêm file dữ liệu</span>
      </>
    ),
    onPick: fn(),
    onFiles: fn(),
  },
  decorators: [width(640)],
  parameters: keptColors,
} satisfies Meta<typeof DropZone>;
export default meta;
type Story = StoryObj<typeof meta>;

export const PickAndDrop: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Thêm file dữ liệu" }));
    await expect(args.onPick).toHaveBeenCalledOnce();
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File([""], "DiemHK2.xlsx"));
    const target = canvas.getByText("Kéo file dữ liệu vào đây");
    target.dispatchEvent(new DragEvent("drop", { bubbles: true, dataTransfer }));
    await waitFor(() => expect(args.onFiles).toHaveBeenCalledWith(["DiemHK2.xlsx"]));
  },
};
export const Dark: Story = { globals: dark.globals, decorators: [...dark.decorators] };
