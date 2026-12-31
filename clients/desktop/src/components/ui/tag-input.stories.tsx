/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: tag-input.stories.tsx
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
import { dark, keptColors, width } from "@/components/ui/story-setup";
import { TagInput, type TagInputProps } from "@/components/ui/tag-input";

function Controlled(props: TagInputProps) {
  const [value, setValue] = useState(props.value);
  return <TagInput {...props} value={value} onChange={setValue} />;
}

const columns = ["Họ và tên", "Ảnh", "Ảnh cũ", "Lớp", "Điểm trung bình"];

const meta = {
  component: TagInput,
  args: {
    label: "Cột điền vào {{HoTen}}",
    placeholder: "Cột chứa nội dung muốn điền vào",
    value: [],
    suggestions: columns,
    tagLabel: (name: string, rank: number) => `${rank} ${name}, sửa cột`,
    removeLabel: (name: string) => `Bỏ cột ${name}`,
    selectionLabel: (names: string[]) => `Đang chọn cột ${names.join(", ")}`,
    takenText: "Cột này đã được chọn.",
    missingText: "Cột không tồn tại.",
  },
  render: (args) => <Controlled {...args} />,
  decorators: [width(420)],
  parameters: { layout: "padded" },
} satisfies Meta<typeof TagInput>;
export default meta;
type Story = StoryObj<typeof meta>;

const tagNames = (canvasElement: HTMLElement) =>
  [...canvasElement.querySelectorAll("[data-tag]")].map((tag) => tag.getAttribute("data-tag"));

export const Empty: Story = {};
export const One: Story = { args: { value: ["Ảnh"] } };
export const Many: Story = { args: { value: columns } };

export const Unknown: Story = {
  parameters: keptColors,
  args: { value: ["Ngày sinh"] },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("alert")).toHaveTextContent("Cột không tồn tại.");
  },
};

export const LongName: Story = {
  args: {
    value: ["Đường dẫn ảnh chân dung của học sinh chụp đầu năm học 2026-2027 do giáo viên chủ nhiệm gửi về trường"],
  },
};

export const Suggesting: Story = {
  args: { value: ["Ảnh"] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole("combobox"), "anh");
    await waitFor(() => expect(canvas.getByRole("listbox")).toBeVisible());
    await expect(canvas.getByRole("option", { name: "Ảnh cũ" })).toBeVisible();
  },
};

/** The column named like the target, then the likely ones, then the rest. */
export const Likely: Story = {
  args: {
    target: "Ảnh",
    likely: (name) => /logo|chữ ký/i.test(name),
    suggestions: ["Tên", "Thành phố", "Logo", "Chữ ký", "Ảnh"],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("combobox"));
    await userEvent.keyboard("{ArrowDown}");
    const names = canvas.getAllByRole("option").map((option) => option.textContent);
    await expect(names).toEqual(["Ảnh", "Logo", "Chữ ký", "Thành phố", "Tên"]);
  },
};

export const Keyboard: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("combobox");
    await userEvent.tab();
    await expect(input).toHaveFocus();
    await userEvent.keyboard("lop{Enter}anhcu{Enter}");
    await expect(tagNames(canvasElement)).toEqual(["Lớp", "Ảnh cũ"]);
    // Alt+arrow reorders a selected tag; Backspace selects first and then removes.
    await userEvent.keyboard("{Escape}{Backspace}{Alt>}{ArrowLeft}{/Alt}");
    await expect(tagNames(canvasElement)).toEqual(["Ảnh cũ", "Lớp"]);
    await expect(canvas.getByText("Đang chọn cột Ảnh cũ")).toBeInTheDocument();
    await userEvent.keyboard("{Backspace}");
    await expect(tagNames(canvasElement)).toEqual(["Lớp"]);
  },
};

/** The keys that move among the tags, select them and remove them. */
export const Moving: Story = {
  args: { value: ["Họ và tên", "Ảnh", "Lớp"] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const chosen = () => canvas.queryByText(/^Đang chọn cột/)?.textContent;
    canvas.getByRole("combobox").focus();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(chosen()).toBe("Đang chọn cột Lớp");
    await userEvent.keyboard("{ArrowLeft}");
    await expect(chosen()).toBeUndefined();
    await userEvent.keyboard("{Shift>}{ArrowLeft}{ArrowLeft}{/Shift}");
    await expect(chosen()).toBe("Đang chọn cột Họ và tên, Ảnh");
    await userEvent.keyboard("{Escape}{Delete}");
    await expect(chosen()).toBe("Đang chọn cột Lớp");
    await userEvent.keyboard("{Delete}");
    await expect(tagNames(canvasElement)).toEqual(["Họ và tên", "Ảnh"]);
    await userEvent.keyboard("{Home}{Backspace}{Alt>}{ArrowRight}{/Alt}");
    await expect(chosen()).toBeUndefined();
    await userEvent.keyboard("{Shift>}{End}{/Shift}");
    await expect(chosen()).toBe("Đang chọn cột Họ và tên, Ảnh");
    await userEvent.keyboard("{End}{Control>}a{/Control}");
    await expect(chosen()).toBe("Đang chọn cột Họ và tên, Ảnh");
    await userEvent.keyboard("{Home}{Control>}{ArrowRight}{Backspace}{/Control}");
    await expect(tagNames(canvasElement)).toEqual(["Ảnh"]);
  },
};

/** The keys that open a tag, leave it and remove it once it is empty. */
export const Editing: Story = {
  args: { value: ["Họ và tên", "Ảnh", "Lớp"] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("combobox");
    input.focus();
    await userEvent.keyboard("{ArrowLeft}{Enter}");
    await expect(input).toHaveValue("Lớp");
    await userEvent.keyboard("{Escape}");
    await expect(canvas.getByText("Đang chọn cột Lớp")).toBeInTheDocument();
    await userEvent.keyboard("[Space]");
    await expect(input).toHaveValue("Lớp");
    await userEvent.keyboard("{ArrowRight}");
    await expect(input).toHaveValue("");
    await userEvent.keyboard("{ArrowLeft}{Enter}{Control>}a{/Control}{Backspace}");
    await expect(input).toHaveValue("");
    await userEvent.keyboard("{Backspace}");
    await expect(tagNames(canvasElement)).toEqual(["Họ và tên", "Ảnh"]);
    // Out of the tag on its left side, so Delete takes the tag that was open.
    await userEvent.keyboard("{ArrowLeft}{Enter}{Home}{ArrowLeft}{Delete}{Delete}");
    await expect(tagNames(canvasElement)).toEqual(["Họ và tên"]);
  },
};

/** The keys that open the suggestions, walk them and take one. */
export const Choosing: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("combobox");
    input.focus();
    await userEvent.keyboard("{Control>}[Space]{/Control}");
    await expect(input).toHaveAttribute("aria-expanded", "true");
    await userEvent.keyboard("{Escape}");
    await expect(input).toHaveAttribute("aria-expanded", "false");
    await userEvent.keyboard("{ArrowDown}{ArrowUp}{Enter}");
    await expect(tagNames(canvasElement)).toEqual(["Điểm trung bình"]);
    await userEvent.keyboard("lop{Tab}anh cu,");
    await expect(input).toHaveFocus();
    await expect(tagNames(canvasElement)).toEqual(["Điểm trung bình", "Lớp", "Ảnh cũ"]);
    // A column that already is a tag is not swapped for a similar one.
    await userEvent.keyboard("lop{Enter}");
    await expect(tagNames(canvasElement)).toEqual(["Điểm trung bình", "Lớp", "Ảnh cũ"]);
  },
};

export const Dark: Story = {
  args: { value: ["Họ và tên", "Ngày sinh"] },
  globals: dark.globals,
  decorators: [width(420), ...dark.decorators],
};
