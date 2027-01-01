/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: settings-dialog.stories.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { dark, keptColors } from "@/components/ui/story-setup";
import type { Settings } from "@/daemon/contract";
import type { Services } from "@/services/services";
import { withServices } from "@/services/story-services";
import { SettingsDialog } from "./settings-dialog";

const settings: Settings = {
  performance: { maxConcurrentWorksheets: 5 },
  network: {
    proxy: { useProxy: true, proxyAddress: "proxy.local:8080", domain: "", username: "lan", password: "secret" },
    retry: { maxRetries: 3, timeout: 30, maxRetryDelay: 16 },
    maxDownloadBytes: 52_428_800,
    maxBytesPerSecond: 0,
  },
  preview: { fallbackFont: "Arial", maxConcurrentPreviews: 2 },
  update: { autoUpdate: true, channel: "Stable" },
};
const replies = {
  "settings.get": () => ({ revision: 0, settings }),
  "settings.getDefaults": () => settings,
};

let services: Services;
const keep = (opened: Services) => {
  services = opened;
};

const meta = {
  component: SettingsDialog,
  args: { theme: { theme: "system", choose: fn() }, onDismiss: fn() },
  decorators: [
    (Story) => (
      <div style={{ position: "relative", width: 1000, height: 640 }}>
        <Story />
      </div>
    ),
  ],
  parameters: keptColors,
} satisfies Meta<typeof SettingsDialog>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Appearance: Story = { decorators: [withServices({ replies })] };

export const WithoutTray: Story = {
  decorators: [withServices({ replies, machine: { tray: false } })],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByRole("switch", { name: "Close to tray" })).toBeDisabled();
    await waitFor(() => expect(canvas.getByText(/has no tray/)).toBeVisible());
  },
};

export const OnMacOS: Story = {
  decorators: [withServices({ replies, machine: { os: "macos" } })],
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByRole("switch", { name: "Close to Dock" })).toBeEnabled();
  },
};

export const Network: Story = {
  decorators: [withServices({ replies, prepare: keep })],
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole("button", { name: "Network" }));
    const retries = await canvas.findByLabelText("Number of retries");
    await userEvent.clear(retries);
    await userEvent.type(retries, "7");
    await expect(retries).toHaveValue(7);
    // Another window saves something: the draft stays.
    const now = services.mirror.getState().settings as Settings;
    services.mirror.setState({
      settings: { ...now, performance: { maxConcurrentWorksheets: now.performance.maxConcurrentWorksheets + 1 } },
    });
    await waitFor(() => expect(canvas.getByText(/changed elsewhere/)).toBeVisible());
    await expect(retries).toHaveValue(7);
    await userEvent.click(canvas.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(canvas.getByRole("dialog", { name: "Save your changes?" })).toBeVisible());
    await waitFor(() => expect(canvas.getByText("You have 1 unsaved change.")).toBeVisible());
    await expect(args.onDismiss).not.toHaveBeenCalled();
  },
};

export const Diagnostics: Story = {
  decorators: [withServices({ replies })],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole("button", { name: "Diagnostics" }));
    await waitFor(() => expect(canvas.getByRole("log")).toBeVisible());
  },
};

export const ExportFails: Story = {
  decorators: [withServices({ replies, files: { exportLogs: () => Promise.reject(new Error("disk full")) } })],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole("button", { name: "Diagnostics" }));
    await userEvent.click(await canvas.findByRole("button", { name: "Export logs" }));
    await waitFor(() => expect(canvas.getByRole("alert")).toHaveTextContent("Couldn't export the logs"));
    await expect(canvas.getByRole("button", { name: "Export logs" })).toBeEnabled();
  },
};

let finishExport: (path: string | null) => void;

export const Exporting: Story = {
  decorators: [
    withServices({
      replies,
      files: {
        exportLogs: () =>
          new Promise((resolve) => {
            finishExport = resolve;
          }),
      },
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole("button", { name: "Diagnostics" }));
    const button = await canvas.findByRole("button", { name: "Export logs" });
    await userEvent.click(button);
    await waitFor(() => expect(button).toBeDisabled());
    finishExport(null);
    await waitFor(() => expect(button).toBeEnabled());
  },
};

export const NotConnectedYet: Story = {
  decorators: [withServices()],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole("button", { name: "Performance" }));
    await waitFor(() => expect(canvas.getByRole("status", { name: "Loading" })).toBeVisible());
  },
};

export const VietnameseDark: Story = {
  ...dark,
  decorators: [...dark.decorators, withServices({ language: "vi", replies })],
};
