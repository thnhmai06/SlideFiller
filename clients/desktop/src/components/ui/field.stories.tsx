/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: field.stories.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { dark, width } from "@/components/ui/story-setup";

const meta = {
  component: Field,
  args: {
    label: "Vị trí lưu",
    htmlFor: "folder",
    description: "Vị trí lưu các file trình chiếu được tạo ra.",
    children: <Input id="folder" mono defaultValue="D:\Slides" />,
    action: <Button>Chọn</Button>,
  },
  decorators: [width(420)],
} satisfies Meta<typeof Field>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Folder: Story = {};
export const Dark: Story = { globals: dark.globals, decorators: [...dark.decorators] };
