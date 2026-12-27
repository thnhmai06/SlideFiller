import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, spyOn, userEvent, within } from "storybook/test";
import { keptColors } from "@/components/ui/story-setup";
import { RefusedScreen } from "./refused-screen";

const meta = {
  component: RefusedScreen,
  parameters: { ...keptColors, layout: "fullscreen" },
  args: { folder: "/opt/SlideFiller-Data", os: "linux", language: "en", theme: "light", onQuit: fn() },
} satisfies Meta<typeof RefusedScreen>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Linux: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const copy = spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    await userEvent.click(canvas.getByRole("button", { name: "/opt/SlideFiller-Data" }));
    await expect(copy).toHaveBeenCalledWith("/opt/SlideFiller-Data");
    await expect(await canvas.findByText("Copied")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Quit" }));
    await expect(args.onQuit).toHaveBeenCalled();
  },
};

export const LinuxInVietnamese: Story = { args: { language: "vi" } };

export const MacInVietnamese: Story = {
  args: { folder: "/private/var/folders/x/SlideFiller-Data", os: "macos", language: "vi", theme: "dark" },
};
