/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: about-dialog.stories.tsx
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
import type { Settings, UpdateChannel, UpdateState } from "@/daemon/contract";
import { withServices } from "@/services/story-services";
import { AboutDialog } from "./about-dialog";

const MB = 1024 * 1024;
const release = {
  version: "0.10.0",
  date: "2026-12-18T00:00:00Z",
  size: 84 * MB,
  added: ["Read .xlsb and .tsv workbooks."],
  changed: ["Pictures keep their own resolution."],
  deprecated: [],
  removed: [],
  fixed: ["A run stopped at 99% when a picture cell was empty."],
  security: [],
};
const openPage = fn(async () => {});
const changeSettings = fn(() => ({}));
const app = (update: Partial<UpdateState>, language: "en" | "vi" = "en", channel: UpdateChannel = "Stable") =>
  withServices({
    language,
    shell: { openPage },
    replies: {
      // The dialog reads nothing but the updates of the settings.
      "settings.get": () => ({ revision: 0, settings: { update: { autoUpdate: true, channel } } as Settings }),
      "settings.update": changeSettings,
      "daemon.getInfo": () => ({
        version: channel === "Stable" ? "0.9.0" : "0.10.0-beta.1",
        releasedAt: "2026-12-12T00:00:00Z",
        folder: "/home/user/.local/share/SlideFiller",
        logPath: "/home/user/.local/share/SlideFiller/Logs/System/now.log",
      }),
      "update.get": () => ({
        revision: 0,
        update: { status: "Idle", lastChecked: null, release: null, downloaded: 0, error: null, ...update },
      }),
    },
  });

const meta = {
  component: AboutDialog,
  args: { onDismiss: fn() },
  decorators: [
    (Story) => (
      <div style={{ position: "relative", width: 900, height: 700 }}>
        <Story />
      </div>
    ),
  ],
  parameters: keptColors,
} satisfies Meta<typeof AboutDialog>;
export default meta;
type Story = StoryObj<typeof meta>;

export const NotPackaged: Story = {
  decorators: [app({})],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByText("Updates not checked")).toBeVisible(), { timeout: 3000 });
    await userEvent.click(canvas.getByRole("link", { name: "Source code" }));
    await expect(openPage).toHaveBeenCalledWith("https://github.com/thnhmai06/SlideFiller");
    await userEvent.click(canvas.getByRole("link", { name: "Documentation" }));
    await expect(openPage).toHaveBeenCalledWith("https://thnhmai06.github.io/SlideFiller/docs/en/");
    await userEvent.click(canvas.getByRole("link", { name: "About" }));
    await expect(openPage).toHaveBeenCalledWith("https://thnhmai06.github.io/SlideFiller/about/");
    await userEvent.click(canvas.getByRole("link", { name: /© \d+ Mai Thành/ }));
    await expect(openPage).toHaveBeenCalledWith("https://github.com/thnhmai06/SlideFiller/blob/main/LICENSE");
    await userEvent.click(canvas.getByRole("link", { name: /GitHub Sponsors/ }));
    await expect(openPage).toHaveBeenCalledWith("https://github.com/sponsors/thnhmai06");
    await userEvent.click(canvas.getByRole("link", { name: /Ko-fi/ }));
    await expect(openPage).toHaveBeenCalledWith("https://ko-fi.com/thnhmai06");
  },
};

export const Available: Story = {
  decorators: [app({ status: "Available", release })],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole("button", { name: "What's new" }));
    await waitFor(() => expect(canvas.getByText("Read .xlsb and .tsv workbooks.")).toBeVisible());
  },
};

/** The control of the channel, once the settings are read. */
async function channelRow(canvasElement: HTMLElement, value: string) {
  const canvas = within(canvasElement);
  const channel = await canvas.findByRole("group", { name: "Update channel" });
  const trigger = within(channel).getByRole("button", { name: value });
  return { canvas, trigger };
}

export const StableChannel: Story = {
  decorators: [app({ status: "UpToDate", lastChecked: new Date().toISOString() })],
  play: async ({ canvasElement }) => {
    const { canvas, trigger } = await channelRow(canvasElement, "Stable");
    await expect(canvas.getByText("Stable", { selector: ".sg-pill" })).toHaveClass("sg-pill--success");
    await waitFor(() => expect(trigger).toBeEnabled());
    await userEvent.click(trigger);
    await userEvent.click(canvas.getByRole("option", { name: "Pre-release" }));
    await waitFor(() => expect(changeSettings).toHaveBeenLastCalledWith({ update: { channel: "Prerelease" } }));
  },
};

export const PrereleaseChannel: Story = {
  decorators: [app({ status: "UpToDate", lastChecked: new Date().toISOString() }, "en", "Prerelease")],
  play: async ({ canvasElement }) => {
    const { canvas, trigger } = await channelRow(canvasElement, "Pre-release");
    await expect(canvas.getByText("Pre-release", { selector: ".sg-pill" })).toHaveClass("sg-pill--warning");
    await waitFor(() => expect(trigger).toBeEnabled());
    await userEvent.click(trigger);
    await userEvent.click(canvas.getByRole("option", { name: "Stable" }));
    await waitFor(() => expect(changeSettings).toHaveBeenLastCalledWith({ update: { channel: "Stable" } }));
  },
};

const locked: Story["play"] = async ({ canvasElement }) => {
  const { canvas, trigger } = await channelRow(canvasElement, "Stable");
  await canvas.findByText(/^(Downloading the update|Restart to apply)/);
  await expect(trigger).toBeDisabled();
};

export const Downloading: Story = {
  decorators: [app({ status: "Downloading", release, downloaded: 30 * MB })],
  play: locked,
};

/** A check in between does not unlock it. */
export const CheckingWhileWaiting: Story = {
  decorators: [app({ status: "Checking", release, downloaded: release.size })],
  play: async ({ canvasElement }) => {
    const { canvas, trigger } = await channelRow(canvasElement, "Stable");
    await canvas.findByText(/^Checking for updates/);
    await expect(trigger).toBeDisabled();
  },
};

export const RestartRequired: Story = { decorators: [app({ status: "RestartRequired", release })], play: locked };

export const CheckFailed: Story = {
  decorators: [app({ status: "Failed", error: { type: "Update.CheckFailed", message: "m" } })],
};

export const VietnameseDark: Story = {
  ...dark,
  decorators: [...dark.decorators, app({ status: "UpToDate", lastChecked: new Date().toISOString() }, "vi")],
};
