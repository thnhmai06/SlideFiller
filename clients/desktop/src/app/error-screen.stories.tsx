/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: error-screen.stories.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { keptColors } from "@/components/ui/story-setup";
import { fakePlatform } from "@/platform/fake-platform";
import { ErrorBoundary, ErrorScreen } from "./error-screen";

const onReload = fn();
const exported = fn(async (_name: string) => null);
const written = fn(async (_text: string) => {
  throw new Error("disk full");
});
const meta = {
  component: ErrorScreen,
  args: { language: "en", theme: "light", files: fakePlatform({ files: { exportLogs: exported } }).files, onReload },
  parameters: keptColors,
} satisfies Meta<typeof ErrorScreen>;
export default meta;
type Story = StoryObj<typeof meta>;

function Broken(): never {
  throw new Error("cannot be drawn");
}

/** What the window shows when a part of the app cannot be drawn. It stays when the error cannot be written. */
export const Crashed: Story = {
  render: (args) => (
    <ErrorBoundary files={{ writeFailure: written }} fallback={() => <ErrorScreen {...args} />}>
      <Broken />
    </ErrorBoundary>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByRole("alert")).toHaveTextContent("Your runs are not affected.");
    await expect(written).toHaveBeenCalledWith(expect.stringContaining("Error: cannot be drawn"));
    await userEvent.click(canvas.getByRole("button", { name: "Reload" }));
    await expect(onReload).toHaveBeenCalled();
    await userEvent.click(canvas.getByRole("button", { name: "Export logs" }));
    await expect(exported).toHaveBeenCalledWith(expect.stringMatching(/^SlideFiller-logs-.+\.zip$/));
  },
};

export const ExportFails: Story = {
  args: { files: fakePlatform({ files: { exportLogs: () => Promise.reject(new Error("disk full")) } }).files },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Export logs" }));
    await expect(await canvas.findByText(/Couldn't export the logs/)).toBeVisible();
  },
};

export const Vietnamese: Story = {
  args: { language: "vi", theme: "dark" },
};
