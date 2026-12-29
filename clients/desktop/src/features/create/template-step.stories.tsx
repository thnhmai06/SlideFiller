import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { keptColors } from "@/components/ui/story-setup";
import layouts from "../../../../../daemon/tests/fixtures/data/Layouts.pptx?url";
import { StepHost, slide, stepServices } from "./step-story";
import { TemplateStep } from "./template-step";

const some = stepServices();
const reads = { count: 0 };
const real = stepServices({ deck: layouts, onRead: () => reads.count++ });
const vietnamese = stepServices({ language: "vi" });
const many = stepServices({ slides: Array.from({ length: 300 }, (_, index) => slide(index + 1)) });
const empty = stepServices({ slides: [] });
/** For what waits on the slide renderer: it is loaded with the first template, which a busy machine takes seconds for. */
const slow = { timeout: 10_000 };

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
    await expect(dialog.getByRole("button", { name: "In use" })).toBeDisabled();

    await userEvent.click(dialog.getByRole("button", { name: "Next slide" }));
    await userEvent.click(dialog.getByRole("button", { name: "Use as template" }));
    await expect(dialog.getByRole("button", { name: "In use" })).toBeDisabled();

    const chip = dialog.getByRole("button", { name: "Logo" });
    await userEvent.click(chip);
    await expect(chip).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(dialog.getByRole("button", { name: "Zoom in" }));
    await expect(dialog.getByRole("button", { name: "Zoom level: 125%" })).toBeVisible();
  },
};

/** A file that cannot be drawn says so where the slide would be, in the strip and in the preview. */
export const Undrawable: Story = {
  decorators: [some.decorator],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByRole("img", { name: "Slide 1: No preview" }, slow)).toHaveTextContent("No preview");
    await userEvent.click(canvas.getByRole("button", { name: "Preview" }));
    const dialog = within(await canvas.findByRole("dialog", { name: "Preview" }));
    await expect(await dialog.findByRole("group", { name: "Slide 1: No preview" }, slow)).toHaveTextContent(
      "No preview",
    );
  },
};

/** A real presentation, drawn: in the strip, then only in the preview, where it is zoomed. */
export const DrawnSlide: Story = {
  decorators: [real.decorator],
  beforeEach: () => {
    reads.count = 0;
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const drawn = (inside: Element) => inside.querySelectorAll("[data-drawn]");
    const strip = await canvas.findByRole("group", { name: "Choose a slide of the template" });
    await waitFor(() => expect(drawn(strip).length).toBeGreaterThan(0), slow);
    await expect(drawn(strip)[0].shadowRoot?.textContent).not.toBe("");
    // Nothing in a slide can be reached.
    await expect(drawn(strip)[0]).toHaveAttribute("inert");

    await userEvent.click(canvas.getByRole("button", { name: "Preview" }));
    const element = await canvas.findByRole("dialog", { name: "Preview" });
    const dialog = within(element);
    await waitFor(() => expect(drawn(element)).toHaveLength(1), slow);
    // Those behind the dialog are dropped.
    await expect(strip.querySelectorAll(".sg-canvas__picture")).toHaveLength(0);

    const view = dialog.getByRole("region", { name: "Slide picture" });
    const frame = view.firstElementChild as HTMLElement;
    const fitted = frame.offsetWidth;
    const shows = (percent: string) =>
      waitFor(() => expect(dialog.getByRole("button", { name: `Zoom level: ${percent}` })).toBeVisible());
    const wide = (times: number) => waitFor(() => expect(Math.abs(frame.offsetWidth - fitted * times)).toBeLessThan(2));

    await userEvent.click(dialog.getByRole("button", { name: "Zoom level: 100%" }));
    await userEvent.click(await dialog.findByRole("menuitem", { name: "300%" }));
    await shows("300%");
    await wide(3);
    await userEvent.keyboard("-");
    await shows("275%");
    await userEvent.keyboard("0");
    await shows("100%");

    // A double click goes to 200 % around the pointer and back.
    await userEvent.dblClick(view);
    await shows("200%");
    await wide(2);
    await userEvent.dblClick(view);
    await shows("100%");

    // The wheel stretches first and draws sharp once it rests, with the point under the pointer staying there.
    const at = () => frame.getBoundingClientRect();
    const before = at();
    const point = { x: before.left + before.width / 4, y: before.top + before.height / 4 };
    for (let turn = 0; turn < 3; turn++)
      view.dispatchEvent(
        new WheelEvent("wheel", { deltaY: -200, clientX: point.x, clientY: point.y, bubbles: true, cancelable: true }),
      );
    await expect((frame.firstElementChild as HTMLElement).style.transform).toContain("scale");
    await shows("212%");
    await expect((frame.firstElementChild as HTMLElement).style.transform).toBe("");
    await expect(Math.abs((point.x - at().left) / at().width - 0.25)).toBeLessThan(0.02);

    // Another slide starts fitted.
    await userEvent.click(dialog.getByRole("button", { name: "Next slide" }));
    await shows("100%");
    await waitFor(() => expect(drawn(element)).toHaveLength(1), slow);

    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(drawn(strip).length).toBeGreaterThan(0), slow);
    // The strip and the preview shared one reading of the file.
    await expect(reads.count).toBe(1);
  },
};

/** Only the thumbnails in view are drawn. */
export const ThreeHundredSlides: Story = {
  decorators: [many.decorator],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByRole("button", { name: /Slide 300/ });
    const drawing = () => canvasElement.querySelectorAll(".sg-canvas__picture").length;
    await waitFor(() => expect(drawing()).toBeGreaterThan(0));
    await expect(drawing()).toBeLessThan(40);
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
