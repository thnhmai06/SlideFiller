/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: status-dot.stories.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
import { StatusDot } from "@/components/ui/status-dot";
import { dark } from "@/components/ui/story-setup";

const meta = { component: StatusDot } satisfies Meta<typeof StatusDot>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Tones: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 12 }}>
      {(["neutral", "accent", "info", "success", "warning", "danger"] as const).map((tone) => (
        <StatusDot key={tone} tone={tone} title={tone} />
      ))}
      <StatusDot tone="accent" pulse title="Đang kiểm tra" />
    </div>
  ),
};
export const Dark: Story = { ...Tones, ...dark };
