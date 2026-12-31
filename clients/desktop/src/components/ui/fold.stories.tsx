/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: fold.stories.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { Fold } from "@/components/ui/fold";
import { width } from "@/components/ui/story-setup";

const STEPS = ["Worksheets", "Mẫu", "Kết quả"];

const meta = {
  component: Fold,
  args: { title: "Mẫu" },
  render: function Render() {
    const [open, setOpen] = useState(0);
    // WebKitGTK does not keep the place of what is on the screen when something above it changes its height.
    return (
      <div data-testid="page" style={{ height: 300, overflow: "auto", overflowAnchor: "none" }}>
        {STEPS.map((title, i) => (
          <Fold key={title} reveal title={title} open={open === i} onToggle={() => setOpen(i)}>
            <div style={{ height: 500 }} />
          </Fold>
        ))}
      </div>
    );
  },
  decorators: [width(420)],
} satisfies Meta<typeof Fold>;
export default meta;
type Story = StoryObj<typeof meta>;

/** The step that opens is at the top of the page, whatever shut above it. */
const opensAtTheTop: Story["play"] = async ({ canvasElement }) => {
  const page = within(canvasElement);
  const head = page.getByRole("button", { name: "Mẫu" });
  await userEvent.click(head);
  await waitFor(() => {
    const gap = head.getBoundingClientRect().top - page.getByTestId("page").getBoundingClientRect().top;
    expect(Math.abs(gap)).toBeLessThan(10);
  });
};

export const NextStep: Story = { play: opensAtTheTop };
export const NextStepWithoutMotion: Story = {
  beforeEach: () => {
    document.documentElement.dataset.still = "";
    return () => {
      delete document.documentElement.dataset.still;
    };
  },
  play: opensAtTheTop,
};
