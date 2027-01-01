/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: create-screen.stories.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fireEvent, fn, userEvent, waitFor, within } from "storybook/test";
import { dark, keptColors } from "@/components/ui/story-setup";
import { ProblemError } from "@/daemon/client";
import type { GenerationRequest, Problem } from "@/daemon/contract";
import { fileName, stem } from "@/lib/paths";
import type { DropListener } from "@/platform/platform";
import type { Services } from "@/services/services";
import { withServices } from "@/services/story-services";
import { CreateScreen } from "./create-screen";
import { type Box, DEFAULT_CROPS, type Draft, emptyDraft } from "./draft";

// #region Fake files

const sheets = (count: number) =>
  Array.from({ length: count }, (_, i) => ({ name: `Class ${i + 1}`, rows: 32, headers: ["Name", "Photo"] }));

const slide = { slide: 1, width: 960, height: 540, placeholders: ["name"], notePlaceholders: [], shapes: [] };

/** A box as an earlier session left it: a template slide, its workbooks and one rule. */
const kept = (template: string, ...books: string[]): Box => ({
  id: `${template} ${books.join(" ")}`,
  template: { path: template, slide: 1, file: null },
  books: books.map((path) => ({ path, separator: "", reading: true, problem: null, modified: null, sheets: [] })),
  texts: [{ placeholder: "name", columns: ["Name"] }],
  images: [],
  spare: { texts: [], images: [] },
  fillNotes: false,
});

/** What the app kept from before. */
const remember = (...boxes: Box[]) => ({
  load: async (): Promise<Draft> => ({ ...emptyDraft(), saveFolder: "/home/user/Slides", boxes }),
});
const two = () => [kept("/data/A.pptx", "/data/A.xlsx"), kept("/data/B.pptx", "/data/B.xlsx")];

const answers = {
  "document.workbook.summarize": () => ({ sheets: sheets(2) }),
  "document.template.summarize": () => ({ slides: [slide] }),
  "document.workbook.previewRows": () => ({ total: 32, rows: [{ row: 1, values: ["An", "a.png"] }] }),
  "generation.check": ({ recipe }: GenerationRequest) => ({
    problems: [],
    worksheets: recipe.mappings.flatMap(({ sources, template }) =>
      sources.map(({ workbook, worksheet }) => {
        const presentation = `/home/user/Slides/${stem(template.path)}/${stem(workbook.path)}/${worksheet}.pptx`;
        return {
          workbook: workbook.path,
          worksheet,
          presentation,
          rows: 32,
          problems: [],
          warnings: [{ type: "Presentation.WillOverwrite", path: presentation, message: "m" }],
        };
      }),
    ),
  }),
  "generation.run": fn(() => ({ run: "A" })),
};

// #endregion

// #region School data

const COLUMNS = ["Họ tên", "Lớp", "Danh hiệu", "Phụ huynh", "Ảnh thẻ"];
const CLASSES: Record<string, [string, number][]> = {
  "KhoiLop10.xlsx": [
    ["10A1", 42],
    ["10A2", 40],
  ],
  "KhoiLop11.xlsx": [
    ["11A1", 38],
    ["11A2", 41],
  ],
  "DanhSachThiHSG.xlsx": [["Toán", 12]],
};
const AWARDS = "/home/user/Mau/GiayKhen.pptx";
const CARDS = "/home/user/Mau/TheHocSinh.pptx";
const GRADE_10 = "/home/user/DuLieu/KhoiLop10.xlsx";
const GRADE_11 = "/home/user/DuLieu/KhoiLop11.xlsx";
const EXAM = "/home/user/DuLieu/DanhSachThiHSG.xlsx";
const TITLES: Record<string, string[]> = {
  "GiayKhen.pptx": ["GIẤY KHEN", "GIẤY CHỨNG NHẬN", "THƯ KHEN"],
  "TheHocSinh.pptx": ["THẺ HỌC SINH"],
};

const schoolSlide = (index: number) => ({
  slide: index,
  width: 960,
  height: 540,
  placeholders: ["HoTen", "Lop", "DanhHieu"],
  notePlaceholders: [],
  shapes: [{ name: "Ảnh thẻ", x: 80, y: 220, width: 200, height: 260 }],
});

const school = {
  ...answers,
  "document.workbook.summarize": ({ path }: { path: string }) => ({
    sheets: CLASSES[fileName(path)].map(([name, rows]) => ({ name, rows, headers: COLUMNS })),
  }),
  "document.template.summarize": ({ path }: { path: string }) => ({
    slides: TITLES[fileName(path)].map((_, index) => schoolSlide(index + 1)),
  }),
};

const box = (id: string, template: string, at: number, ...books: string[]): Box => ({
  ...kept(template, ...books),
  id,
  template: { path: template, slide: at, file: null },
  texts: [
    { placeholder: "HoTen", columns: ["Họ tên"] },
    { placeholder: "Lop", columns: ["Lớp"] },
    { placeholder: "DanhHieu", columns: ["Danh hiệu"] },
  ],
  images: [{ shape: "Ảnh thẻ", columns: ["Ảnh thẻ"], crops: DEFAULT_CROPS, fallback: "" }],
});

const vietnamese = (boxes: Box[], replies: Record<string, (body: never) => unknown> = school) =>
  withServices({
    language: "vi",
    replies,
    draft: {
      load: async (): Promise<Draft> => ({ ...emptyDraft(), saveFolder: "/home/user/KetQua", boxes }),
    },
  });

const shared = () => [box("a", AWARDS, 1, GRADE_10, GRADE_11), box("b", CARDS, 1, GRADE_10)];

type Canvas = ReturnType<typeof within>;
const openBox = async (canvas: Canvas, name: RegExp) =>
  userEvent.click(await canvas.findByRole("button", { name }, { timeout: 3000 }));
const openStep = async (canvas: Canvas, name: RegExp) => {
  const head = await canvas.findByRole("button", { name });
  if (head.getAttribute("aria-expanded") !== "true") await userEvent.click(head);
};

// #endregion

const picked = [
  ["/data/A.pptx", "/data/B.pptx"],
  ["/data/A.xlsx", "/data/B.xlsx"],
];
const reveal = fn(async () => {});
let dropped: DropListener;
let app: Services;

const meta = {
  component: CreateScreen,
  parameters: { ...keptColors, layout: "fullscreen" },
  decorators: [
    (Story) => (
      <div className="kit" style={{ height: "100vh", overflow: "auto" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof CreateScreen>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Loading: Story = {
  decorators: [withServices({ replies: { "run.list": () => undefined } })],
};

/** Nothing yet: the page invites to add a template slide. */
export const Empty: Story = {
  decorators: [vietnamese([])],
};

export const EmptyDark: Story = { ...dark, decorators: [vietnamese([]), ...dark.decorators] };

export const AddAndSetUp: Story = {
  decorators: [
    withServices({
      replies: answers,
      files: {
        pick: async () => picked.shift() ?? [],
        reveal,
        onDrop: (listener) => {
          dropped = listener;
          return () => {};
        },
      },
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByText("No template slides yet.")).toBeVisible());
    // A workbook has nowhere to go without a box.
    dropped.dropped(["/data/A.xlsx"]);
    await expect(await canvas.findByText("Open or add a template slide first.")).toBeVisible();

    await userEvent.click(canvas.getByRole("button", { name: "Add template file" }));
    await waitFor(() => expect(canvas.getByText("Template slides (02):")).toBeVisible());
    // The last one added is open, at its slide.
    await openStep(canvas, /^2\s*Data/);
    await userEvent.click(canvas.getByRole("button", { name: "Add workbook" }));
    await canvas.findByRole("region", { name: "A.xlsx" });

    dropped.dropped(["/data/A.xlsx", "/data/notes.txt"]);
    await waitFor(() =>
      expect(canvas.getByText(/Skipped 1 file that is not a template or a workbook: “notes.txt”/)).toBeVisible(),
    );
    // A dropped template makes a box of its own.
    dropped.dropped(["/data/C.potx"]);
    await waitFor(() => expect(canvas.getByText("Template slides (03):")).toBeVisible());
    await userEvent.click(canvas.getByRole("button", { name: "Remove template slide C.potx · Slide 01" }));
    await waitFor(() => expect(canvas.getByText("Template slides (02):")).toBeVisible());
    await openBox(canvas, /B\.pptx · Slide 01.*presentation/);

    const again = within(await canvas.findByRole("region", { name: "B.xlsx" }));
    // The one that was dropped last is open.
    await userEvent.click(again.getByRole("button", { name: /^B\.xlsx/ }));
    await expect(await again.findByRole("checkbox", { name: "Use worksheet Class 1" })).toBeChecked();
    await userEvent.click(again.getAllByRole("radio", { name: "Range" })[0]);
    const to = again.getByRole("spinbutton", { name: "To" });
    await userEvent.clear(to);
    await waitFor(() => expect(canvas.getByText("Invalid filter")).toBeVisible());
    await userEvent.type(to, "4");
    await waitFor(() => expect(canvas.getByText("4 slides")).toBeVisible());
    await userEvent.click(again.getAllByRole("button", { name: "Preview" })[0]);
    await waitFor(() => expect(canvas.getByRole("cell", { name: "An" })).toBeVisible());

    await userEvent.type(again.getByRole("searchbox", { name: "Search worksheets" }), "2");
    await expect(again.getByRole("checkbox", { name: "Select all results (1)" })).toBeInTheDocument();

    const path = again.getByRole("textbox", { name: "Workbook file path" });
    await userEvent.clear(path);
    await userEvent.type(path, "/data/A.xlsx{Enter}");
    await expect(await canvas.findByText("Workbook “A.xlsx” is already in this template slide.")).toBeInTheDocument();
    await userEvent.click(again.getByRole("button", { name: "Open folder" }));
    await expect(reveal).toHaveBeenCalledWith("/data/B.xlsx");

    await userEvent.type(canvas.getByRole("searchbox", { name: "Search template slides" }), "zzz");
    await waitFor(() => expect(canvas.getByText("No matching template slides.")).toBeVisible());
    await userEvent.keyboard("{Escape}");

    await userEvent.click(canvas.getByRole("button", { name: "Remove workbook B.xlsx" }));
    // A filter was chosen, so it asks; Esc keeps it.
    const dialog = within(document.body);
    await expect(await dialog.findByRole("dialog", { name: "Remove workbook?" })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await userEvent.click(canvas.getByRole("button", { name: "Remove workbook A.xlsx" }));
    await waitFor(() => expect(canvas.queryByRole("region", { name: "A.xlsx" })).toBeNull());
    await waitFor(() => expect(document.activeElement).toHaveAccessibleName("Remove workbook B.xlsx"));
    // With no workbook left, the focus goes to the button that adds one.
    await userEvent.click(canvas.getByRole("button", { name: "Remove workbook B.xlsx" }));
    const last = await dialog.findByRole("dialog", { name: "Remove workbook?" });
    await userEvent.click(within(last).getByRole("button", { name: "Remove workbook" }));
    await waitFor(() => expect(document.activeElement).toHaveAccessibleName("Add workbook"));

    await userEvent.click(canvas.getByRole("button", { name: "Clear all" }));
    const asked = await dialog.findByRole("dialog", { name: "Clear all?" });
    await userEvent.click(within(asked).getByRole("button", { name: "Clear all" }));
    await waitFor(() => expect(canvas.getByText("No template slides yet.")).toBeVisible());
  },
};

export const ReadyToRun: Story = {
  decorators: [
    withServices({
      replies: answers,
      draft: remember(...two()),
      prepare: (services) => {
        app = services;
      },
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const dialog = within(document.body);
    const run = await canvas.findByRole("button", { name: "Run" });
    await waitFor(() => expect(run).toBeEnabled(), { timeout: 3000 });
    await expect(canvas.getByRole("textbox", { name: "Run name" })).toHaveValue("A");

    // The footer leads to the next warning, also to a box that a search hides.
    await userEvent.type(canvas.getByRole("searchbox", { name: "Search template slides" }), "zzz");
    await userEvent.click(await canvas.findByRole("button", { name: /warnings/ }, { timeout: 3000 }));
    await waitFor(() => expect(canvas.getByRole("button", { name: /^5\s*Output/ })).toBeVisible());
    await expect(canvas.getByRole("searchbox", { name: "Search template slides" })).toHaveValue("");
    await userEvent.click(canvas.getByRole("button", { name: /A\.pptx.*presentation/ }));
    await userEvent.click(canvas.getByRole("button", { name: /^5\s*Output/ }));
    await waitFor(() => expect(canvas.getByText("02 presentations to create in this run:")).toBeVisible());

    await userEvent.click(canvas.getAllByRole("button", { name: "Copy to…" })[0]);
    await userEvent.click(await dialog.findByRole("checkbox", { name: "B.pptx · Slide 01" }));
    await userEvent.click(dialog.getByRole("button", { name: "Copy settings" }));
    await userEvent.click(await dialog.findByRole("button", { name: "Overwrite" }));

    await waitFor(() => expect(run).toBeEnabled(), { timeout: 3000 });
    await userEvent.keyboard("{Control>}{Enter}{/Control}");
    await userEvent.click(await dialog.findByRole("button", { name: "Replace" }));
    await waitFor(() => expect(app.navigation.getState().target).toEqual({ run: "A" }));
    await waitFor(() => expect(canvas.getByText("No template slides yet.")).toBeVisible());
  },
};

let answer: { reject: (error: Error) => void };
/** The daemon takes its time with the run. */
const slowDaemon = (services: Services) => {
  app = services;
  const send = services.client.send.bind(services.client);
  services.client.send = ((method: string, body: never) =>
    method === "generation.run"
      ? new Promise((_, reject) => {
          answer = { reject };
        })
      : send(method as never, body)) as typeof services.client.send;
};

const isUsable = (control: HTMLElement) => !control.matches(":disabled, [aria-disabled='true']");

/** Between the press of Run and the answer: everything can be looked at, nothing changed. */
export const Sending: Story = {
  decorators: [
    withServices({
      replies: answers,
      draft: remember(...two()),
      prepare: slowDaemon,
      files: {
        onDrop: (listener) => {
          dropped = listener;
          return () => {};
        },
      },
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const dialog = within(document.body);
    const run = await canvas.findByRole("button", { name: "Run" });
    await waitFor(() => expect(run).toBeEnabled(), { timeout: 3000 });
    const name = canvas.getByRole("textbox", { name: "Run name" });
    const send = async () => {
      await userEvent.keyboard("{Control>}{Enter}{/Control}");
      await userEvent.click(await dialog.findByRole("button", { name: "Replace" }));
      await waitFor(() => expect(answer).toBeDefined(), { timeout: 3000 });
    };
    const refuse = () => answer.reject(new ProblemError({ type: "Daemon.Failed", message: "m" } as Problem));

    // What had the focus loses it while it is disabled, and gets it back.
    await userEvent.click(name);
    await send();
    await expect(name).toBeDisabled();
    refuse();
    await waitFor(() => expect(name).toHaveFocus());

    answer = undefined as never;
    await send();

    await expect(canvas.getByRole("button", { name: "Clear all" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Add template file" })).toBeDisabled();
    dropped.dropped(["/data/C.pptx"]);
    await openBox(canvas, /A\.pptx.*presentation/);
    for (const step of [/^1\s*Template/, /^2\s*Data/, /^3\s*Replace Text/, /^4\s*Replace Pictures/]) {
      await openStep(canvas, step);
      await expect(canvas.queryAllByRole("button", { name: /^Remove|Add workbook|^Copy to/ }).filter(isUsable)).toEqual(
        [],
      );
      for (const control of canvasElement.querySelectorAll<HTMLElement>(".kit-steps input:not([type='search'])"))
        await expect(control).toBeDisabled();
    }
    await expect(canvas.getByText("Template slides (02):")).toBeVisible();

    refuse();
    await waitFor(() => expect(name).toBeEnabled());
    await expect(canvas.getByRole("button", { name: "Add template file" })).toBeEnabled();
    await expect(name).toHaveValue("A");
  },
};

/** One file is locked, one is gone. */
export const Unread: Story = {
  decorators: [
    withServices({
      replies: answers,
      draft: remember(kept("/data/A.pptx", "/data/locked.xlsx", "/data/gone.xlsx")),
      prepare: (services) => {
        const send = services.client.send.bind(services.client);
        services.client.send = ((method: string, body: { path: string; password?: string }) => {
          if (method !== "document.workbook.summarize" || body.password === "open")
            return send(method as never, body as never);
          const type = body.path.includes("locked")
            ? body.password
              ? "Workbook.WrongPassword"
              : "Workbook.PasswordRequired"
            : "Workbook.NotFound";
          return Promise.reject(new ProblemError({ type, path: body.path, message: "m" } as Problem));
        }) as typeof services.client.send;
      },
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await openBox(canvas, /A\.pptx.*Password required/);
    await userEvent.click(await canvas.findByRole("button", { name: /^gone\.xlsx/ }));
    await waitFor(() => expect(canvas.getByText("The file does not exist or cannot be reached.")).toBeVisible());

    await userEvent.click(canvas.getByRole("button", { name: /^locked\.xlsx/ }));
    const password = await canvas.findByLabelText("Workbook password");
    await userEvent.type(password, "no{Enter}");
    await waitFor(() => expect(canvas.getByText("Incorrect password.")).toBeVisible());
    await userEvent.clear(password);
    await userEvent.type(password, "open{Enter}");
    await expect(
      await within(canvas.getByRole("region", { name: "locked.xlsx" })).findByRole("checkbox", {
        name: "Use worksheet Class 1",
      }),
    ).toBeChecked();
  },
};

/** Worksheets are drawn as they come near, and a search or a jump from step 5 finds those that were not. */
export const ManyWorksheets: Story = {
  decorators: [
    withServices({
      replies: { ...answers, "document.workbook.summarize": () => ({ sheets: sheets(300) }) },
      draft: remember(kept("/data/A.pptx", "/data/A.xlsx")),
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const check = (name: string) => canvas.queryByRole("checkbox", { name: `Use worksheet ${name}` });
    await openBox(canvas, /A\.pptx.*300 presentations/);
    await waitFor(() => expect(check("Class 1")).toBeInTheDocument());
    await expect(canvasElement.querySelectorAll("[data-sheet]")).toHaveLength(300);
    await expect(check("Class 200")).toBeNull();

    const search = canvas.getByRole("searchbox", { name: "Search worksheets" });
    await userEvent.type(search, "Class 200");
    await waitFor(() => expect(canvas.getByText("Class 200")).toBeVisible());
    await userEvent.clear(search);
    await waitFor(() => expect(canvas.getByText("Class 1")).toBeVisible());

    await userEvent.click(canvas.getByRole("checkbox", { name: "Select all" }));
    await expect(check("Class 1")).not.toBeChecked();
    await userEvent.click(canvas.getByRole("checkbox", { name: "Select all" }));
    await expect(check("Class 1")).toBeChecked();

    await userEvent.click(canvas.getByRole("button", { name: /^5/ }));
    await expect(check("Class 177")).toBeNull();
    await userEvent.click((await canvas.findAllByTitle("Show this worksheet in step 2"))[176]);
    await waitFor(() => expect(check("Class 177")).toHaveFocus());
  },
};

const sharedPlay: Story["play"] = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await openBox(canvas, /GiayKhen\.pptx · Slide 01.*file trình chiếu/);
  await expect(await canvas.findByRole("region", { name: "KhoiLop11.xlsx" })).toBeInTheDocument();
};

/** Two boxes that share a workbook; the first has two. */
export const SharedWorkbook: Story = { decorators: [vietnamese(shared())], play: sharedPlay };
export const SharedWorkbookDark: Story = {
  ...dark,
  decorators: [vietnamese(shared()), ...dark.decorators],
  play: sharedPlay,
};

/** The workbooks of a box are searched by file name, and scroll in their own area. */
export const SearchesWorkbooks: Story = {
  decorators: [vietnamese(shared())],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await openBox(canvas, /GiayKhen\.pptx · Slide 01.*file trình chiếu/);
    const list = await canvas.findByRole("region", { name: "Các file dữ liệu" });
    await waitFor(() => expect(list.scrollHeight).toBeGreaterThan(list.clientHeight));

    const search = canvas.getByRole("searchbox", { name: "Tìm file dữ liệu" });
    await userEvent.type(search, "KhoiLop11");
    await waitFor(() => expect(canvas.queryByRole("region", { name: "KhoiLop10.xlsx" })).toBeNull());
    await expect(canvas.getByRole("region", { name: "KhoiLop11.xlsx" })).toBeVisible();
    await userEvent.type(search, "zzz");
    await expect(await canvas.findByText("Không có file dữ liệu khớp.")).toBeVisible();

    // The footer can lead to a workbook that the search hides.
    await userEvent.click(canvas.getByRole("button", { name: /^\d+ cảnh báo/ }));
    await waitFor(() => expect(search).toHaveValue(""));
  },
};

let finishReading = () => {};
/** A workbook that is added rolls open where it can be seen, and grows once its file is read. */
export const AddedWorkbookRollsOpen: Story = {
  decorators: [
    withServices({
      language: "vi",
      replies: {
        ...school,
        "document.workbook.summarize": async (body: { path: string }) => {
          if (body.path === EXAM) await new Promise<void>((resolve) => (finishReading = resolve));
          return school["document.workbook.summarize"](body);
        },
      },
      files: { pick: async () => [EXAM] },
      draft: {
        load: async (): Promise<Draft> => ({
          ...emptyDraft(),
          saveFolder: "/home/user/KetQua",
          boxes: [box("a", AWARDS, 1, GRADE_10, GRADE_11)],
        }),
      },
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await openBox(canvas, /GiayKhen\.pptx · Slide 01.*file trình chiếu/);
    const list = await canvas.findByRole("region", { name: "Các file dữ liệu" });
    const add = await canvas.findByRole("button", { name: "Thêm file dữ liệu" });
    // What was there from the start does not roll.
    const last = () => list.lastElementChild as HTMLElement;
    await expect(last().getAnimations()).toHaveLength(0);

    await userEvent.click(add);
    await waitFor(() => expect(list.children).toHaveLength(3));
    await expect(last().getAnimations()).toHaveLength(1);
    const settled = () =>
      Promise.all(
        last()
          .getAnimations()
          .map((roll) => roll.finished),
      );
    await settled();
    const { bottom } = list.getBoundingClientRect();
    await waitFor(() => expect(last().getBoundingClientRect().top).toBeLessThan(bottom));
    const reading = last().offsetHeight;

    finishReading();
    await waitFor(() => expect(last().getAnimations()).toHaveLength(1));
    await settled();
    await expect(last().offsetHeight).toBeGreaterThan(reading);
  },
};

export const SeparatorFillsItsField: Story = {
  decorators: [
    vietnamese([box("a", AWARDS, 1, "/home/user/DuLieu/KhoiLop10.csv")], {
      ...school,
      "document.workbook.summarize": () => ({ sheets: [{ name: "KhoiLop10", rows: 3, headers: COLUMNS }] }),
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await openBox(canvas, /GiayKhen\.pptx · Slide 01.*file trình chiếu/);
    await openStep(canvas, /^2\s*Dữ liệu/);
    const field = () => canvasElement.querySelector<HTMLElement>(".sg-field__control:has(.sg-dropdown)");
    await waitFor(() => expect(field()).toBeVisible());
    const dropdown = field()?.querySelector<HTMLElement>(".sg-dropdown");
    await waitFor(() => expect(dropdown?.offsetWidth).toBe(field()?.offsetWidth));
  },
};

export const FoldsWorkbooks: Story = {
  decorators: SearchesWorkbooks.decorators,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await openBox(canvas, /GiayKhen\.pptx · Slide 01.*file trình chiếu/);
    const list = within(await canvas.findByRole("region", { name: "Các file dữ liệu" }));
    const heads = () => list.getAllByRole("button", { name: /\.xlsx.*trang tính/ });
    const states = () => heads().map((head) => head.getAttribute("aria-expanded"));
    // Only the first is open, and another one that opens shuts it and comes to the top of the list.
    const opened = () => states().flatMap((state, index) => (state === "true" ? [index] : []));
    await expect(opened()).toEqual([0]);
    const next = heads()[1];
    await userEvent.click(next);
    await waitFor(() => expect(opened()).toEqual([1]));
    // It comes right under the heads that stay in view, or its list ends before it can.
    const step = canvas.getByRole("button", { name: /^2\s*Dữ liệu/ });
    await waitFor(() => {
      const gap = next.getBoundingClientRect().top - step.getBoundingClientRect().bottom;
      expect(gap).toBeGreaterThanOrEqual(0);
      expect(gap).toBeLessThan(60);
    });

    const [first] = heads();
    await userEvent.click(first);
    const card = first.closest<HTMLElement>("[data-book]") as HTMLElement;
    const sheet = card.querySelector<HTMLElement>("[data-sheet]")?.dataset.sheet ?? "";
    await userEvent.click(first);
    await waitFor(() => expect(card.querySelector("[data-sheet]")).toBeNull());
    await waitFor(() => expect(opened()).toEqual([]));

    // The way to a worksheet opens its workbook.
    await openStep(canvas, /^5\s*Kết quả/);
    await userEvent.click((await canvas.findAllByRole("button", { name: sheet }))[0]);
    await waitFor(() => expect(canvasElement.querySelector(`[data-sheet="${sheet}"]`)).toBeVisible());
  },
};

const twicePlay: Story["play"] = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await openBox(canvas, /GiayKhen\.pptx · Slide 02.*file trình chiếu/);
  await openStep(canvas, /^1\s*Mẫu/);
  await expect(await canvas.findByRole("button", { name: /Slide 1.*đang sử dụng/ })).toHaveAttribute(
    "aria-disabled",
    "true",
  );
};
const twice = () => [box("a", AWARDS, 1, GRADE_10), box("b", AWARDS, 2, GRADE_11)];

/** One template file in two boxes: the slide of the other is greyed in the picker. */
export const OneTemplateTwice: Story = { decorators: [vietnamese(twice())], play: twicePlay };
export const OneTemplateTwiceDark: Story = {
  ...dark,
  decorators: [vietnamese(twice()), ...dark.decorators],
  play: twicePlay,
};

/** The search goes by what the head of a box says, so its slide number finds it too. */
export const SearchesByTitle: Story = {
  decorators: [vietnamese([...twice(), box("c", CARDS, 1, EXAM)])],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const head = (title: RegExp) => canvas.queryByRole("button", { name: title });
    await waitFor(() => expect(head(/GiayKhen\.pptx · Slide 01.*file trình chiếu/)).toBeVisible());
    const search = canvas.getByRole("searchbox", { name: "Tìm slide mẫu" });
    await userEvent.type(search, "GiayKhen.pptx");
    await waitFor(() => expect(head(/TheHocSinh\.pptx/)).toBeNull());
    await expect(head(/GiayKhen\.pptx · Slide 01.*file trình chiếu/)).toBeVisible();
    await expect(head(/GiayKhen\.pptx · Slide 02.*file trình chiếu/)).toBeVisible();

    await userEvent.type(search, " slide 02");
    await waitFor(() => expect(head(/GiayKhen\.pptx · Slide 01.*file trình chiếu/)).toBeNull());
    await expect(head(/GiayKhen\.pptx · Slide 02.*file trình chiếu/)).toBeVisible();
  },
};

const menu = () => [box("a", AWARDS, 1, GRADE_10, GRADE_11), box("b", CARDS, 1, EXAM), box("c", AWARDS, 2)];
const menuPlay: Story["play"] = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await openBox(canvas, /GiayKhen\.pptx · Slide 02.*file trình chiếu/);
  await openStep(canvas, /^2\s*Dữ liệu/);
  const add = await canvas.findByRole("button", { name: "Thêm file dữ liệu" });
  await waitFor(() => expect(add).toHaveAttribute("aria-haspopup", "menu"));
  // The menu works by keyboard alone.
  add.focus();
  await userEvent.keyboard("{Enter}");
  const items = await canvas.findAllByRole("menuitem");
  await expect(items).toHaveLength(4);
  await waitFor(() => expect(items[0]).toHaveFocus());
  await userEvent.keyboard("{ArrowDown}");
  await expect(items[1]).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect(add).toHaveFocus();
  // A second click closes it. WebKit does not focus a clicked button, so the press must leave the focus in the menu.
  await userEvent.click(add);
  await waitFor(async () => expect((await canvas.findAllByRole("menuitem"))[0]).toHaveFocus());
  await expect(fireEvent.mouseDown(add)).toBe(false);
  await userEvent.click(add);
  await expect(canvas.queryByRole("menu")).toBeNull();
  await expect(add).toHaveFocus();
  await userEvent.keyboard("{ArrowDown}");
  await waitFor(() => expect(canvas.getByRole("menu")).toBeVisible());
};

/** The open menu of "Thêm file dữ liệu", with the files that other boxes have loaded. */
export const AddWorkbookMenu: Story = { decorators: [vietnamese(menu())], play: menuPlay };
export const AddWorkbookMenuDark: Story = {
  ...dark,
  decorators: [vietnamese(menu()), ...dark.decorators],
  play: menuPlay,
};

/** Folders and names as long as people make them: a deep folder, one with a long name, and a file with a long name. */
const DEEP = "/home/user/Tài liệu nhà trường/Năm học 2026-2027/Học kỳ 2/Khen thưởng/Danh sách theo khối";
const LONG = "/home/user/Danh sách học sinh đạt thành tích cao trong kỳ thi học sinh giỏi cấp thành phố năm 2026";
const LONG_BOOK = "Danh sách học sinh giỏi cấp thành phố năm học 2026-2027 đã duyệt lần cuối.xlsx";
const LONG_TEMPLATE = "Giấy khen học sinh giỏi cấp thành phố năm học 2026-2027 bản in màu.pptx";
const lengthy = {
  ...school,
  "document.workbook.summarize": () => ({ sheets: [{ name: "10A1", rows: 42, headers: COLUMNS }] }),
  "document.template.summarize": () => ({ slides: [schoolSlide(1), schoolSlide(2), schoolSlide(3)] }),
};
const longPaths = () => [
  box("a", `${DEEP}/GiayKhen.pptx`, 1, `${DEEP}/KhoiLop10.xlsx`, `${LONG}/KhoiLop10.xlsx`, `${DEEP}/${LONG_BOOK}`),
  box("b", `${LONG}/${LONG_TEMPLATE}`, 1),
];
/** Nothing is wider than the menu, and the menu stays in the window. */
const fits = async (menu: HTMLElement) => {
  await expect(menu.scrollWidth).toBeLessThanOrEqual(menu.clientWidth);
  const { left, right } = menu.getBoundingClientRect();
  await expect(left).toBeGreaterThanOrEqual(0);
  await expect(right).toBeLessThanOrEqual(document.documentElement.clientWidth);
};

/** The menus with long folders and names. */
export const LongPathsInWorkbookMenu: Story = {
  decorators: [vietnamese(longPaths(), lengthy)],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await openBox(canvas, /bản in màu\.pptx · Slide 01.*file trình chiếu/);
    await openStep(canvas, /^2\s*Dữ liệu/);
    await userEvent.click(await canvas.findByRole("button", { name: "Thêm file dữ liệu" }));
    await expect(await canvas.findAllByRole("menuitem")).toHaveLength(4);
    await fits(canvas.getByRole("menu"));
  },
};
export const LongPathsInTemplateMenu: Story = {
  decorators: [vietnamese(longPaths(), lengthy)],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByRole("button", { name: /bản in màu\.pptx · Slide 01.*file trình chiếu/ }, { timeout: 3000 });
    await userEvent.click(canvas.getByRole("button", { name: "Thêm file mẫu" }));
    await expect(await canvas.findAllByRole("menuitem")).toHaveLength(3);
    await fits(canvas.getByRole("menu"));
  },
};

const templateMenuPlay: Story["play"] = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const boxes = () => canvasElement.querySelectorAll("[data-box]");
  const add = await canvas.findByRole("button", { name: "Thêm file mẫu" });
  await userEvent.click(add);
  // The only slide of the card is in use, so its file is not offered.
  await expect(await canvas.findAllByRole("menuitem")).toHaveLength(2);
  await userEvent.click(canvas.getByRole("menuitem", { name: /GiayKhen/ }));
  await waitFor(() => expect(boxes()).toHaveLength(3));
  await userEvent.click(add);
  await waitFor(() => expect(canvas.getByRole("menu")).toBeVisible());
};

/** "Thêm file mẫu" offers the template files that have a free slide, and takes the next free slide of the chosen one. */
export const AddTemplateMenu: Story = { decorators: [vietnamese(shared())], play: templateMenuPlay };
export const AddTemplateMenuDark: Story = {
  ...dark,
  decorators: [vietnamese(shared()), ...dark.decorators],
  play: templateMenuPlay,
};

const locked = {
  ...school,
  "document.workbook.summarize": () => undefined,
};
/** The password of a workbook that two boxes have is asked in each of them, and typed once. */
export const LockedShared: Story = {
  decorators: [
    withServices({
      language: "vi",
      replies: locked,
      draft: {
        load: async (): Promise<Draft> => ({
          ...emptyDraft(),
          saveFolder: "/home/user/KetQua",
          boxes: [box("a", AWARDS, 1, GRADE_10), box("b", CARDS, 1, GRADE_10)],
        }),
      },
      prepare: (services) => {
        const send = services.client.send.bind(services.client);
        services.client.send = ((method: string, body: { path: string; password?: string }) => {
          if (method !== "document.workbook.summarize") return send(method as never, body as never);
          if (body.password) return Promise.resolve(school["document.workbook.summarize"](body));
          return Promise.reject(new ProblemError({ type: "Workbook.PasswordRequired", path: body.path, message: "m" }));
        }) as typeof services.client.send;
      },
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await openBox(canvas, /GiayKhen\.pptx.*Cần mật khẩu/);
    await expect(await canvas.findByLabelText("Mật khẩu file dữ liệu")).toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: /TheHocSinh\.pptx.*Cần mật khẩu/ })).toBeVisible();
  },
};

const checkPlay: Story["play"] = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await openBox(canvas, /GiayKhen\.pptx.*file trình chiếu/);
  await openStep(canvas, /^5\s*Kết quả/);
  await waitFor(() => expect(canvas.getByText("04 file trình chiếu sẽ tạo trong lượt chạy này:")).toBeVisible(), {
    timeout: 3000,
  });
};

/** The warnings of step 5 come from two workbooks, so the files are grouped by workbook. */
export const CheckTwoWorkbooks: Story = { decorators: [vietnamese(shared())], play: checkPlay };
export const CheckTwoWorkbooksDark: Story = {
  ...dark,
  decorators: [vietnamese(shared()), ...dark.decorators],
  play: checkPlay,
};

const copyPlay: Story["play"] = async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const dialog = within(document.body);
  await userEvent.click((await canvas.findAllByRole("button", { name: "Chép sang…" }, { timeout: 3000 }))[0]);
  await userEvent.click(await dialog.findByRole("checkbox", { name: "TheHocSinh.pptx · Slide 01" }));
  await userEvent.click(dialog.getByRole("button", { name: "Chép thiết lập" }));
  await expect(await dialog.findByRole("button", { name: "Ghi đè" })).toBeInTheDocument();
};

/** The copy dialog, with its question about the settings that would be replaced. */
export const CopyQuestion: Story = { decorators: [vietnamese(shared())], play: copyPlay };
export const CopyQuestionDark: Story = {
  ...dark,
  decorators: [vietnamese(shared()), ...dark.decorators],
  play: copyPlay,
};
