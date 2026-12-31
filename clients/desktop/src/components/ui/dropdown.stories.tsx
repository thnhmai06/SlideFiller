/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: dropdown.stories.tsx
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
import { Dropdown, type DropdownProps } from "@/components/ui/dropdown";
import { dark, width } from "@/components/ui/story-setup";

function Controlled(props: DropdownProps) {
  const [value, setValue] = useState(props.value);
  return <Dropdown {...props} value={value} onChange={setValue} />;
}

const meta = {
  component: Dropdown,
  args: {
    label: "Cách cắt",
    placeholder: "+ Thêm cách cắt",
    value: "Face",
    options: [
      { value: "Face", label: "Khuôn mặt" },
      { value: "Image", label: "Tỉ lệ ảnh" },
    ],
  },
  render: (args) => <Controlled {...args} />,
  decorators: [width(240)],
} satisfies Meta<typeof Dropdown>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Selected: Story = {};
export const Empty: Story = { args: { value: "" } };
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("button")).toBeDisabled();
  },
};

export const Keyboard: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole("button");
    trigger.focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(canvas.getByRole("listbox", { name: "Cách cắt" })).toBeVisible());
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect(trigger).toHaveTextContent("Tỉ lệ ảnh");
    await userEvent.keyboard("{Enter}{Escape}");
    await expect(canvas.queryByRole("listbox")).toBeNull();
  },
};

export const Dark: Story = {
  globals: dark.globals,
  decorators: [...dark.decorators],

  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button"));
  },
};

/** The menu comes into view when it opens, and then leaves the scrolling to the user. */
export const InScrollingBox: Story = {
  decorators: [
    (Story) => (
      <div data-testid="box" style={{ height: 120, overflow: "auto" }}>
        <div style={{ height: 80 }} />
        <Story />
        <div style={{ height: 300 }} />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const box = canvas.getByTestId("box");
    await userEvent.click(canvas.getByRole("button"));
    await waitFor(() => expect(box.scrollTop).toBeGreaterThan(0));
    box.scrollTop = 0;
    await userEvent.keyboard("{ArrowDown}");
    await expect(box.scrollTop).toBe(0);
  },
};
