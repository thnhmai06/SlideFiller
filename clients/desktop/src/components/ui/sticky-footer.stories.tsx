/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: sticky-footer.stories.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { Button } from "@/components/ui/button";
import { Shine, StickyFooter } from "@/components/ui/sticky-footer";
import { dark, keptColors, width } from "@/components/ui/story-setup";

const meta = {
  component: StickyFooter,
  args: {
    summary: (
      <>
        <span>02 workbook</span>
        <span>03 file trình chiếu</span>
        <span>96 slide</span>
      </>
    ),
    children: (
      <Button variant="primary">
        Chạy
        <Shine />
      </Button>
    ),
    style: { border: "1px solid var(--border)", borderRadius: "var(--radius-panel) var(--radius-panel) 0 0" },
  },
  decorators: [width(640)],
  parameters: keptColors,
} satisfies Meta<typeof StickyFooter>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Totals: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("button", { name: "Chạy" })).toBeVisible();
    // Moving anything but these two paints the page again in every frame, also while it scrolls.
    const moved = canvasElement
      .querySelector(".sg-footbar")
      ?.getAnimations({ subtree: true })
      .flatMap((animation) => (animation.effect as KeyframeEffect).getKeyframes())
      .flatMap(({ offset, computedOffset, easing, composite, ...properties }) => Object.keys(properties));
    await expect([...new Set(moved)].sort()).toEqual(["opacity", "transform"]);
  },
};

/** Press Run: the light leaves the button and goes round the footer until the run has started. */
export const Sending: Story = {
  render: function Render(args) {
    const [busy, setBusy] = useState(false);
    const run = () => {
      setBusy(true);
      setTimeout(() => setBusy(false), 5000);
    };
    return (
      <StickyFooter {...args} busy={busy}>
        <Button variant="primary" disabled={busy} onClick={run}>
          Chạy
          <Shine />
        </Button>
      </StickyFooter>
    );
  },
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole("button", { name: "Chạy" });
    await userEvent.click(button);
    await expect(button).toBeDisabled();
    await expect(canvasElement.querySelector(".sg-footbar")).toHaveAttribute("aria-busy", "true");
    const [light] = canvasElement.querySelector("rect")?.getAnimations() ?? [];
    await expect(light.effect?.getTiming().iterations).toBe(Number.POSITIVE_INFINITY);
  },
};
export const Dark: Story = { globals: dark.globals, decorators: [width(640), ...dark.decorators] };
