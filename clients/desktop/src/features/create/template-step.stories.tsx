/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: template-step.stories.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect } from "react";
import { expect, fireEvent, fn, userEvent, waitFor, within } from "storybook/test";
import { keptColors } from "@/components/ui/story-setup";
import { withServices } from "@/services/story-services";
import type { Box } from "./draft";
import { useDraft } from "./draft-context";
import { StepHost, slide, stepServices } from "./step-story";
import { TemplateStep } from "./template-step";

const some = stepServices();
const renderers = { started: 0 };
const savePreview = fn(async (_preview: string, _name: string) => true);
const drawing = stepServices({ draws: "pictures", onStart: () => renderers.started++, savePreview });
const broken = stepServices({ draws: "nothing" });
const vietnamese = stepServices({ language: "vi" });
const many = stepServices({ draws: "pictures", slides: Array.from({ length: 300 }, (_, index) => slide(index + 1)) });
const empty = stepServices({ slides: [] });
const meta = {
  component: StepHost,
  args: { step: TemplateStep },
  parameters: keptColors,
} satisfies Meta<typeof StepHost>;
export default meta;
type Story = StoryObj<typeof meta>;

/** Another box has slide 1 of the same file, so this one took the next and cannot go back to it. */
export const TakenSlide: Story = {
  args: { others: 1 },
  decorators: [some.decorator],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const first = await canvas.findByRole("button", { name: /Slide 1.*in use/ });
    await expect(first).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(first);
    await expect(first).toHaveAttribute("aria-pressed", "false");

    const number = canvas.getByRole("spinbutton", { name: "Slide number" });
    await userEvent.clear(number);
    await userEvent.type(number, "1{Enter}");
    await expect(canvas.getByRole("alert")).toHaveTextContent("Slide 01 is in use.");
    await expect(canvas.getByRole("button", { name: /Slide 2/ })).toHaveAttribute("aria-pressed", "true");

    // The arrows pass over the slide of the other box.
    await expect(canvas.getByRole("button", { name: "Previous slide" })).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(canvas.getByRole("button", { name: "Next slide" }));
    await expect(canvas.getByRole("button", { name: /Slide 3/ })).toHaveAttribute("aria-pressed", "true");
    await expect(canvas.getByRole("button", { name: "Next slide" })).toHaveAttribute("aria-disabled", "true");
  },
};

export const ChoosingSlide: Story = {
  decorators: [some.decorator],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const second = await canvas.findByRole("button", { name: /Slide 2/ });
    await userEvent.click(second);
    await expect(second).toHaveAttribute("aria-pressed", "true");

    const number = canvas.getByRole("spinbutton", { name: "Slide number" });
    await userEvent.clear(number);
    await userEvent.type(number, "9");
    await expect(canvas.getByRole("alert")).toHaveTextContent("Enter a number from 1 to 3.");
    await userEvent.clear(number);
    await userEvent.type(number, "3{Enter}");
    await expect(canvas.getByRole("button", { name: /Slide 3/ })).toHaveAttribute("aria-pressed", "true");
  },
};

export const Preview: Story = {
  decorators: [some.decorator],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole("button", { name: "Preview" }));
    const dialog = within(await canvas.findByRole("dialog", { name: "Preview" }));
    await expect(dialog.getByRole("button", { name: "In use" })).toHaveAttribute("aria-disabled", "true");

    await userEvent.click(dialog.getByRole("button", { name: "Next slide" }));
    await userEvent.click(dialog.getByRole("button", { name: "Use" }));
    await expect(dialog.getByRole("button", { name: "In use" })).toHaveAttribute("aria-disabled", "true");

    // The shapes only light up under the pointer here; there is nothing to press.
    await expect(dialog.queryByRole("button", { name: "Logo" })).toBeNull();
    await userEvent.click(dialog.getByRole("button", { name: "Zoom in" }));
    const percent = dialog.getByRole("spinbutton", { name: "Zoom level" });
    await expect(percent).toHaveValue(125);
    await userEvent.clear(percent);
    await userEvent.type(percent, "137{Enter}");
    // The slider is not drawn where it has no room.
    await expect(dialog.getByRole("slider", { hidden: true })).toHaveValue("137");
  },
};

/** A file that cannot be drawn says so where the slide would be, in the strip and in the preview. */
export const Undrawable: Story = {
  decorators: [broken.decorator],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByRole("img", { name: "Slide 1: No preview" })).toHaveTextContent("No preview");
    await userEvent.click(canvas.getByRole("button", { name: "Preview" }));
    const dialog = within(await canvas.findByRole("dialog", { name: "Preview" }));
    await expect(await dialog.findByRole("img", { name: "Slide 1: No preview" })).toHaveTextContent("No preview");
  },
};

/** The pictures of a renderer: in the strip, then in the preview, where they are zoomed. */
export const DrawnSlide: Story = {
  decorators: [drawing.decorator],
  beforeEach: () => {
    renderers.started = 0;
    savePreview.mockClear();
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const drawn = (inside: Element) => inside.querySelectorAll("img.sg-canvas__picture");
    const strip = await canvas.findByRole("group", { name: "Choose a slide of the template" });
    await waitFor(() => expect(drawn(strip).length).toBeGreaterThan(0));

    await userEvent.click(canvas.getByRole("button", { name: "Preview" }));
    const element = await canvas.findByRole("dialog", { name: "Preview" });
    const dialog = within(element);
    await waitFor(() => expect(drawn(element)).toHaveLength(1));

    const view = dialog.getByRole("region", { name: "Slide picture" });
    const frame = view.firstElementChild as HTMLElement;
    const fitted = frame.offsetWidth;
    const shows = (percent: number) =>
      waitFor(() => expect(dialog.getByRole("spinbutton", { name: "Zoom level" })).toHaveValue(percent));
    const wide = (times: number) => waitFor(() => expect(Math.abs(frame.offsetWidth - fitted * times)).toBeLessThan(2));

    const typed = dialog.getByRole("spinbutton", { name: "Zoom level" });
    await userEvent.clear(typed);
    await userEvent.type(typed, "300{Enter}");
    view.focus();
    await shows(300);
    await wide(3);
    await userEvent.keyboard("-");
    await shows(275);
    await userEvent.keyboard("0");
    await shows(100);

    await userEvent.keyboard("---");
    await shows(50);
    await wide(0.5);
    await userEvent.keyboard("0");
    await shows(100);

    // A double click goes to 200 % around the pointer and back.
    await userEvent.dblClick(view);
    await shows(200);
    await wide(2);
    await userEvent.dblClick(view);
    await shows(100);

    // Each notch of the wheel is 25 % and shows at once, with the point under the pointer staying there.
    const at = () => frame.getBoundingClientRect();
    const before = at();
    const point = { x: before.left + before.width / 4, y: before.top + before.height / 4 };
    for (let turn = 0; turn < 3; turn++)
      view.dispatchEvent(
        new WheelEvent("wheel", { deltaY: -200, clientX: point.x, clientY: point.y, bubbles: true, cancelable: true }),
      );
    await shows(175);
    await expect(Math.abs((point.x - at().left) / at().width - 0.25)).toBeLessThan(0.02);

    await userEvent.click(dialog.getByRole("button", { name: "Save" }));
    await expect(savePreview).toHaveBeenCalledWith(expect.any(String), "Mau - slide 1.png");
    savePreview.mockRejectedValueOnce(new Error("the disk is full"));
    await userEvent.click(dialog.getByRole("button", { name: "Save" }));
    await expect(await dialog.findByText(/Couldn't save the picture/)).toBeVisible();

    // Another slide starts fitted.
    await userEvent.click(dialog.getByRole("button", { name: "Next slide" }));
    await shows(100);
    await expect(dialog.queryByText(/Couldn't save the picture/)).toBeNull();
    await waitFor(() => expect(drawn(element)).toHaveLength(1));

    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(drawn(strip).length).toBeGreaterThan(0));
    // Every slide has its picture, and the strip and the preview shared one renderer.
    await expect(renderers.started).toBe(1);
  },
};

/** Only the thumbnails in view and three on each side have pictures. */
/** The keys of the preview work whatever was used last. */
export const KeepsTheKeyboard: Story = {
  decorators: [drawing.decorator],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole("button", { name: "Preview" }));
    const dialog = within(await canvas.findByRole("dialog", { name: "Preview" }));
    const typed = dialog.getByRole("spinbutton", { name: "Zoom level" });
    const shows = (percent: number) => waitFor(() => expect(typed).toHaveValue(percent));
    const painted = () => new Promise((done) => requestAnimationFrame(() => setTimeout(done)));

    // Fit has nothing left to do after its click, and still keeps the focus.
    await userEvent.keyboard("+");
    await shows(125);
    await userEvent.click(dialog.getByRole("button", { name: "Fit" }));
    await shows(100);
    await painted();
    await userEvent.keyboard("+");
    await shows(125);

    await userEvent.click(dialog.getByRole("button", { name: "Next slide" }));
    await userEvent.click(dialog.getByRole("button", { name: "Use" }));
    await painted();
    await userEvent.keyboard("+");
    await shows(125);

    // On the slider, the arrows are its own and the other keys are the preview's.
    dialog.getByRole("slider", { hidden: true }).focus();
    await userEvent.keyboard("+");
    if (document.activeElement?.matches("[type=range]")) await shows(150);

    // The wheel puts aside a number that was typed and not entered.
    await userEvent.clear(typed);
    await userEvent.type(typed, "300");
    const view = dialog.getByRole("region", { name: "Slide picture" });
    view.dispatchEvent(new WheelEvent("wheel", { deltaY: 200, bubbles: true, cancelable: true }));
    await waitFor(() => expect(typed).not.toHaveValue(300));
    const now = Number((typed as HTMLInputElement).value);
    view.dispatchEvent(new WheelEvent("wheel", { deltaY: -200, bubbles: true, cancelable: true }));
    await shows(now + 25);
    typed.blur();
    await painted();
    await shows(now + 25);
  },
};

export const ThreeHundredSlides: Story = {
  decorators: [many.decorator],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByRole("button", { name: /Slide 300/ });
    const pictures = () => canvasElement.querySelectorAll("img.sg-canvas__picture").length;
    await waitFor(() => expect(pictures()).toBeGreaterThan(0));
    await expect(pictures()).toBeLessThan(40);
  },
};

export const NoSlides: Story = {
  decorators: [empty.decorator],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByRole("alert")).toHaveTextContent("This template has no slides.");
    await expect(canvas.getByRole("button", { name: "Try again" })).toBeVisible();
  },
};

export const Vietnamese: Story = {
  decorators: [vietnamese.decorator],
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByText("Chọn slide làm mẫu")).toBeVisible();
  },
};

/** The template file as it was last saved. */
let saved = { at: 1, slides: 3 };
const resaved = withServices({
  files: { modified: async (paths) => paths.map(() => saved.at) },
  replies: {
    "document.workbook.summarize": () => ({ sheets: [] }),
    "document.template.summarize": () => ({
      slides: Array.from({ length: saved.slides }, (_, index) => slide(index + 1)),
    }),
  },
});

/** Reads the files again when the window gets the focus, as the screen does. */
function Watched({ box }: { box: Box }) {
  const draft = useDraft();
  useEffect(() => {
    const read = () => void draft.refresh();
    window.addEventListener("focus", read);
    return () => window.removeEventListener("focus", read);
  }, [draft]);
  return <TemplateStep box={box} />;
}

/** Slides are removed from the template while one of them is looked at. */
export const SlidesLostWhileLooking: Story = {
  args: { step: Watched },
  decorators: [resaved],
  play: async ({ canvasElement }) => {
    saved = { at: 1, slides: 3 };
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole("button", { name: "Preview" }));
    const dialog = within(await canvas.findByRole("dialog", { name: "Preview" }));
    await userEvent.click(dialog.getByRole("button", { name: "Next slide" }));
    await userEvent.click(dialog.getByRole("button", { name: "Next slide" }));

    const zoom = dialog.getByRole("spinbutton", { name: "Zoom level" });
    const fit = (zoom as HTMLInputElement).value;
    await userEvent.click(dialog.getByRole("button", { name: "Zoom in" }));
    await expect(zoom).not.toHaveValue(Number(fit));

    saved = { at: 2, slides: 2 };
    await fireEvent.focus(window);
    await waitFor(() => expect(dialog.getByRole("spinbutton", { name: "Go to slide" })).toHaveValue(2));
    await expect(zoom).toHaveValue(Number(fit));

    saved = { at: 3, slides: 0 };
    await fireEvent.focus(window);
    await waitFor(() => expect(canvas.queryByRole("dialog")).toBeNull());
    await expect(canvas.getByRole("alert")).toHaveTextContent("This template has no slides.");
  },
};
