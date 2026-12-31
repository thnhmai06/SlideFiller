/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: icon.stories.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { Icon } from "@/components/ui/icon";
import { type IconName, icons } from "@/components/ui/icon-data";
import { dark } from "@/components/ui/story-setup";

const meta = { component: Icon, args: { name: "workbook" } } satisfies Meta<typeof Icon>;
export default meta;
type Story = StoryObj<typeof meta>;

export const All: Story = {
  render: () => (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 12, width: 360 }}>
      {(Object.keys(icons) as IconName[]).map((name) => (
        <Icon key={name} name={name} title={name} />
      ))}
    </div>
  ),
};

export const Named: Story = {
  args: { name: "running", filled: true, title: "Tiến độ" },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("img", { name: "Tiến độ" })).toBeVisible();
  },
};

export const Dark: Story = { ...All, ...dark };
