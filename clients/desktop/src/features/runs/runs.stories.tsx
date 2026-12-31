/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: runs.stories.tsx
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fireEvent, fn, userEvent, waitFor, within } from "storybook/test";
import { keptColors, width } from "@/components/ui/story-setup";
import type { LogLine, Run, Status, Template, Worksheet } from "@/daemon/contract";
import { withServices } from "@/services/story-services";
import { ProgressScreen } from "./progress-screen";
import { ResultsScreen } from "./results-screen";
import { stateOf } from "./runs";

const at = "2026-12-24T09:15:00Z";
const sheet = (name: string, status: Status, over: Partial<Worksheet> = {}): Worksheet => ({
  name,
  source: name,
  presentation: `/out/Grades/${name}.pptx`,
  status,
  order: status === "Complete" || status === "Cancelled" ? null : 1,
  current: status === "Complete" ? 32 : 9,
  total: 32,
  warnings: 0,
  finished: null,
  error: null,
  ...over,
});
const template = (name: string, sheets: Worksheet[], over: Partial<Template> = {}): Template => ({
  name,
  path: `/data/${name}.pptx`,
  slide: 1,
  status: stateOf(sheets),
  warnings: 0,
  workbooks: [
    { name: "Grades.xlsx", path: "/data/Grades.xlsx", status: stateOf(sheets), warnings: 0, worksheets: sheets },
  ],
  ...over,
});
const run = (name: string, order: number, sheets: Worksheet[], over: Partial<Run> = {}): Run => ({
  name,
  status: sheets[0].status,
  order,
  created: at,
  finished: null,
  saveFolder: "/out",
  logPath: "/log",
  warnings: 0,
  templates: [template("Report card", sheets, { warnings: over.warnings ?? 0 })],
  ...over,
});

const going = [
  run("Term 2", 1, [sheet("Class A", "Running"), sheet("Class B", "Pending", { order: 2 })]),
  run("Term 1", 2, [sheet("Class C", "Paused")]),
];
const locked = { type: "Workbook.Locked", message: "m", path: "/data/Grades.xlsx" } as const;
const ended = [
  run("Finished", 1, [sheet("Class D", "Complete")], { finished: new Date().toISOString() }),
  run("Broken", 2, [sheet("Class E", "Failed", { error: locked })], { finished: at }),
];

/** A daemon with these runs, and what it was asked. */
function daemon(runs: Run[], readLog = "") {
  const asked = fn().mockName("asked");
  const note = (message: string) => (body: unknown) => {
    asked(message, body);
  };
  const messages = ["run.worksheet.pause", "run.worksheet.stop", "run.worksheet.reorder", "run.reorder", "run.delete"];
  return {
    asked,
    decorator: withServices({
      replies: {
        "run.list": () => ({ revision: 0, runs }),
        ...Object.fromEntries(messages.map((message) => [message, note(message)])),
      },
      files: { readLog: async (_, from) => ({ text: readLog.slice(from), end: readLog.length }) },
    }),
  };
}

const meta = {
  component: ProgressScreen,
  parameters: { ...keptColors, layout: "fullscreen" },
  // `app`: in the frame of the app and as wide as the browser, so that its columns, sticky rows and narrow rules apply.
  decorators: [
    (Story, context) =>
      context.parameters.app ? (
        <div className="kit" style={{ height: "100vh", minHeight: 0 }}>
          <main className="kit-main">
            <Story />
          </main>
        </div>
      ) : (
        width(1100)(Story, context)
      ),
  ],
} satisfies Meta<typeof ProgressScreen>;
export default meta;
type Story = StoryObj<typeof meta>;

const progress = daemon(going);
export const PausesAndStops: Story = {
  decorators: [progress.decorator],
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("01 running · 02 runs")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Term 2" }));
    await userEvent.click(await canvas.findByRole("button", { name: "Report card" }));
    await userEvent.click(await canvas.findByRole("button", { name: "Grades.xlsx" }));
    const first = await canvas.findByRole("button", { name: "Class A" });
    await waitFor(() => expect(first).toBeVisible());

    await userEvent.click(canvas.getByRole("button", { name: "Pause worksheet Class A" }));
    await expect(progress.asked).toHaveBeenCalledWith("run.worksheet.pause", {
      worksheets: [{ run: "Term 2", template: "Report card", workbook: "Grades.xlsx", worksheet: "Class A" }],
    });
    await expect(canvas.getByRole("button", { name: "Pause worksheet Class A" })).toHaveAttribute("aria-disabled");
    await expect(canvas.getByText("Pausing…")).toBeVisible();

    await userEvent.click(canvas.getByRole("button", { name: "Stop worksheet Class B" }));
    const dialog = await within(document.body).findByRole("dialog", { name: "Stop 01 worksheet?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Stop" }));
    await expect(progress.asked).toHaveBeenCalledWith("run.worksheet.stop", {
      worksheets: [{ run: "Term 2", template: "Report card", workbook: "Grades.xlsx", worksheet: "Class B" }],
    });
  },
};

const chosen = daemon(going);
export const ChoosesAll: Story = {
  decorators: [chosen.decorator],
  play: async ({ canvas }) => {
    await canvas.findByRole("button", { name: "Term 2" });
    await userEvent.keyboard("{Control>}a{/Control}");
    await expect(canvas.getByText("02 runs, 03 worksheets selected")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Stop (03)" })).toBeVisible();
    await userEvent.click(canvas.getAllByRole("checkbox", { name: "Select the run", checked: true })[0]);
    await userEvent.keyboard("{Escape}");
    await expect(canvas.getByRole("button", { name: "Stop all" })).toBeVisible();
  },
};

const found = daemon(going);
export const SearchesAndFilters: Story = {
  decorators: [found.decorator],
  play: async ({ canvas }) => {
    const search = await canvas.findByRole("searchbox");
    await userEvent.type(search, "Class C");
    await expect(await canvas.findByText("Found 01 run")).toBeVisible();
    await userEvent.type(search, "zzz");
    await expect(await canvas.findByText("No matching runs")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Clear search and filter" }));

    await userEvent.click(canvas.getByRole("button", { name: "Status" }));
    await userEvent.click(canvas.getByRole("checkbox", { name: "Paused" }));
    await expect(await canvas.findByText("Found 01 run")).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await expect(canvas.getByRole("button", { name: "Status: 01" })).toHaveFocus();
  },
};

const order = daemon(going);
export const MovesWithTheKeyboard: Story = {
  decorators: [order.decorator],
  play: async ({ canvas }) => {
    const first = await canvas.findByRole("button", { name: "Term 2" });
    first.focus();
    await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
    await expect(order.asked).toHaveBeenCalledWith("run.reorder", { runs: ["Term 2"], before: null });
    // Out of sight until the pointer goes to its side of the row.
    canvas.getByLabelText("Move the run Term 1 to the top").click();
    await expect(order.asked).toHaveBeenCalledWith("run.reorder", { runs: ["Term 1"], before: "Term 2" });
  },
};

const line = (number: number): LogLine => ({
  number,
  timestamp: at,
  level: "Warning",
  attempt: 1,
  message: "m",
  error: null,
  at: { run: "Term 1", template: "Report card", workbook: "Grades.xlsx", worksheet: "Class C", row: null },
  content: { type: "Worksheet.SlideLinksRemoved" },
});
const warned = daemon(
  [run("Term 1", 1, [sheet("Class C", "Paused", { warnings: 1 })], { warnings: 1 })],
  `${JSON.stringify(line(1))}\n`,
);
export const JumpsToAWarningOfAClosedRun: Story = {
  decorators: [warned.decorator],
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Go to 01 warning" }));
    const worksheet = await canvas.findByRole("button", { name: "Class C" });
    await expect(worksheet).toHaveAttribute("aria-expanded", "true");
    await waitFor(() => expect(worksheet).toHaveFocus());
  },
};

const results = daemon(ended);
export const DeletesAResult: Story = {
  decorators: [results.decorator],
  render: () => <ResultsScreen />,
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("heading", { name: "Today" })).toBeVisible();
    await expect(canvas.getByText("“Grades.xlsx” is open in another program")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Resume the run" })).toBeVisible();

    await userEvent.click(canvas.getAllByRole("button", { name: "Open folder /out" })[0]);
    await expect(await canvas.findByText(/The folder “\/out” was not found/)).toBeVisible();

    const [remove] = canvas.getAllByRole("button", { name: "Delete the run from Results" });
    await userEvent.click(remove);
    const dialog = await within(document.body).findByRole("dialog", { name: "Delete 01 worksheet from Results?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete from Results" }));
    await expect(results.asked).toHaveBeenCalledWith("run.delete", { runs: ["Finished"] });
    await expect(canvas.getByText("Deleting…")).toBeVisible();
  },
};

export const NothingUnderWay: Story = {
  decorators: [daemon([]).decorator],
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("No runs in progress")).toBeVisible();
  },
};

export const NoResults: Story = {
  decorators: [daemon([]).decorator],
  render: () => <ResultsScreen />,
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("No results yet")).toBeVisible();
  },
};

const dragged = daemon(going);
export const MovesByDragging: Story = {
  decorators: [dragged.decorator],
  play: async ({ canvas }) => {
    const first = await canvas.findByRole("button", { name: "Term 2" });
    const second = canvas.getByRole("button", { name: "Term 1" }).getBoundingClientRect();
    const from = first.getBoundingClientRect();
    await fireEvent.pointerDown(first, { button: 0, clientX: from.x + 5, clientY: from.y + 5 });
    await fireEvent.pointerMove(window, { clientX: from.x + 5, clientY: second.bottom + 20 });
    await fireEvent.pointerUp(window);
    await expect(dragged.asked).toHaveBeenCalledWith("run.reorder", { runs: ["Term 2"], before: null });
    await expect(first).toHaveAttribute("aria-expanded", "false");
  },
};

const many = daemon([
  run(
    "Term 3",
    1,
    Array.from({ length: 300 }, (_, index) =>
      index === 249
        ? sheet("Class 250", "Failed", { error: locked, order: 250 })
        : sheet(`Class ${index + 1}`, "Paused", { order: index + 1 }),
    ),
  ),
]);
export const DrawsWorksheetsAsTheyComeNear: Story = {
  decorators: [many.decorator],
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Term 3" }));
    await userEvent.click(await canvas.findByRole("button", { name: "Report card" }));
    await userEvent.click(await canvas.findByRole("button", { name: "Grades.xlsx" }));
    await waitFor(() => expect(canvas.getByRole("button", { name: "Class 1" })).toBeVisible());
    const rows = canvasElement.querySelectorAll<HTMLElement>("[data-sheet]");
    await expect(rows).toHaveLength(300);
    // What has ended comes last, so the failed one is out of sight.
    const failed = () => canvas.queryByRole("button", { name: "Class 250" });
    await expect(failed()).toBeNull();
    // An empty row is as high as a drawn one, so nothing moves when it is drawn.
    await expect(rows[299].offsetHeight).toBe(rows[0].offsetHeight);

    await userEvent.click(canvas.getAllByRole("button", { name: "Go to the error" })[0]);
    await waitFor(() => expect(failed()).toBeVisible());
    await waitFor(() => expect(document.activeElement?.closest("[data-sheet]")).toContainElement(failed()));
    await expect(canvas.queryByRole("button", { name: "Class 150" })).toBeNull();

    const list = rows[0].parentElement as HTMLElement;
    list.scrollTop = list.scrollHeight / 2;
    await expect(await canvas.findByRole("button", { name: "Class 150" })).toBeVisible();

    await userEvent.type(canvas.getByRole("searchbox"), "Class 15");
    await waitFor(() => expect(canvas.getByRole("button", { name: "Class 159" })).toBeVisible());
  },
};

const deep = daemon([
  ...Array.from({ length: 12 }, (_, index) => run(`Earlier ${index + 1}`, index + 1, [sheet("Class A", "Paused")])),
  run(
    "Term 3",
    13,
    Array.from({ length: 30 }, (_, index) => sheet(`Class ${index + 1}`, "Paused", { order: index + 1 })),
  ),
  ...Array.from({ length: 12 }, (_, index) => run(`Later ${index + 1}`, index + 14, [sheet("Class A", "Paused")])),
]);
/** Whatever was opened comes right under the heads that stay in view, on the page and in a list of its own. */
export const ScrollsToWhatWasOpened: Story = {
  parameters: { app: true },
  decorators: [deep.decorator],
  play: async ({ canvas, canvasElement }) => {
    const pin = canvasElement.querySelector(".kit-run__pin") as HTMLElement;
    const head = (name: string) =>
      canvas.getByRole("button", { name }).closest(".kit-run__head")?.getBoundingClientRect() as DOMRect;
    const open = async (name: string, above?: string) => {
      await userEvent.click(await canvas.findByRole("button", { name }));
      await waitFor(() => {
        const top = above ? head(above).bottom : pin.getBoundingClientRect().bottom;
        const gap = head(name).top - top;
        expect(gap).toBeGreaterThanOrEqual(-2);
        expect(gap).toBeLessThan(16);
      });
    };
    await open("Term 3");
    await open("Report card", "Term 3");
    await open("Grades.xlsx", "Report card");
    await open("Class 6", "Grades.xlsx");
  },
};

const far = daemon([
  run(
    "Term 3",
    1,
    Array.from({ length: 300 }, (_, index) => sheet(`Class ${index + 1}`, "Paused", { order: index + 1 })),
  ),
]);
export const DragsPastWorksheetsNotDrawnYet: Story = {
  decorators: [far.decorator],
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Term 3" }));
    await userEvent.click(await canvas.findByRole("button", { name: "Report card" }));
    await userEvent.click(await canvas.findByRole("button", { name: "Grades.xlsx" }));
    const first = await canvas.findByRole("button", { name: "Class 1" });
    const list = canvasElement.querySelector("[data-sheet]")?.parentElement as HTMLElement;
    await waitFor(() => expect(list.clientHeight).toBeLessThan(600));
    await waitFor(() => expect(first).toBeVisible());
    const from = first.getBoundingClientRect();
    await fireEvent.pointerDown(first, { button: 0, clientX: from.x + 5, clientY: from.y + 5 });
    // Far below the list, which can still be rolling open, so that it scrolls at full speed.
    await fireEvent.pointerMove(window, { clientX: from.x + 5, clientY: window.innerHeight });
    await waitFor(() => expect(list.scrollTop).toBeGreaterThan(2500), { timeout: 10_000 });
    await fireEvent.pointerUp(window);
    // This daemon moves nothing, so what it was asked last tells how far the row came.
    const [message, move] = far.asked.mock.lastCall ?? [];
    await expect(message).toBe("run.worksheet.reorder");
    await expect(move.worksheets).toEqual([{ template: "Report card", workbook: "Grades.xlsx", worksheet: "Class 1" }]);
    await expect(Number(move.before.worksheet.slice("Class ".length))).toBeGreaterThan(50);
  },
};

// #region A run with two templates

const pupils = (folder: string, name: string, status: Status, over: Partial<Worksheet> = {}) =>
  sheet(name, status, { presentation: `/out/${folder}/DiemHK2/${name}.pptx`, ...over });
const failure = { type: "Workbook.Locked", message: "m", path: "/du-lieu/DiemHK2.xlsx" } as const;
const report = [
  pupils("Phiếu điểm", "Lop10A", "Complete"),
  pupils("Phiếu điểm", "Lop10B", "Running", { current: 14, order: 2 }),
];
const award = [pupils("Giấy khen", "Lop10A", "Failed", { error: failure, warnings: 2, finished: at })];
const school = (name: string, slide: number, sheets: Worksheet[], warnings = 0, folder = "/du-lieu") => {
  const workbook = { name: "DiemHK2", path: "/du-lieu/DiemHK2.xlsx", status: stateOf(sheets), warnings };
  return template(name, sheets, {
    path: `${folder}/${name}.pptx`,
    slide,
    warnings,
    workbooks: [{ ...workbook, worksheets: sheets }],
  });
};
const term = (templates: Template[], over: Partial<Run> = {}): Run => ({
  ...run("Bảng điểm học kỳ 2", 1, report),
  status: "Running",
  warnings: 2,
  templates,
  ...over,
});
const both = () => term([school("Phiếu điểm", 1, report), school("Giấy khen", 2, award, 2)]);

/** Opens rows one inside the other, by their names; the first of a name is the one. */
async function openRows(canvas: ReturnType<typeof within>, ...names: string[]) {
  for (const name of names) {
    const [row] = await canvas.findAllByRole("button", { name });
    await userEvent.click(row);
  }
}

const two = daemon([both()]);
export const TwoTemplates: Story = {
  decorators: [two.decorator],
  parameters: { ...keptColors, layout: "fullscreen", app: true },
  play: async ({ canvas }) => {
    await openRows(canvas, "Bảng điểm học kỳ 2", "Giấy khen", "DiemHK2");
    await userEvent.click(canvas.getByRole("button", { name: "Stop template slide Phiếu điểm" }));
    const dialog = await within(document.body).findByRole("dialog", { name: "Stop 01 worksheet?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Stop" }));
    await expect(two.asked).toHaveBeenCalledWith("run.worksheet.stop", {
      worksheets: [{ run: "Bảng điểm học kỳ 2", template: "Phiếu điểm", workbook: "DiemHK2", worksheet: "Lop10B" }],
    });
  },
};

const templateLine: LogLine = {
  ...line(1),
  level: "Error",
  at: { run: "Bảng điểm học kỳ 2", template: "Giấy khen", workbook: null, worksheet: null, row: null },
  content: { type: "Template.Locked", message: "m", path: "/du-lieu/Giấy khen.pptx" },
};
const told = daemon([both()], `${JSON.stringify(templateLine)}\n`);
export const LogOfATemplate: Story = {
  decorators: [told.decorator],
  parameters: { ...keptColors, layout: "fullscreen", app: true },
  play: async ({ canvas }) => {
    await openRows(canvas, "Bảng điểm học kỳ 2", "Giấy khen");
    await userEvent.click(await canvas.findByRole("button", { name: "Click to expand the log of Giấy khen" }));
    await expect(await canvas.findByRole("log", { name: "Log of Giấy khen" })).toHaveTextContent("Giấy khen.pptx");
  },
};

const over = [report[0], pupils("Phiếu điểm", "Lop10B", "Complete")];
const done = daemon([
  {
    ...term([school("Phiếu điểm", 1, over), school("Giấy khen", 2, award, 2)]),
    status: "Failed",
    order: null,
    finished: new Date().toISOString(),
  },
]);
export const TwoTemplatesInResults: Story = {
  decorators: [done.decorator],
  parameters: { ...keptColors, layout: "fullscreen", app: true },
  render: () => <ResultsScreen />,
  play: async ({ canvas }) => {
    await openRows(canvas, "Bảng điểm học kỳ 2", "Phiếu điểm", "DiemHK2");
    await expect(canvas.getAllByRole("button", { name: "Lop10A" })).toHaveLength(1);
  },
};

const longRun = "Bảng điểm và giấy khen học kỳ 2 của toàn bộ học sinh khối 10";
const long = "Phiếu điểm và nhận xét cuối năm học dành cho phụ huynh học sinh khối 10";
const longBook = "Tổng hợp điểm trung bình các môn học kỳ 2 năm học 2026-2027 toàn trường";
const longSheet = "Lớp 10A1 chuyên Toán và Tin học nâng cao";
const lengthy = [pupils(long, longSheet, "Running", { warnings: 12, current: 14 })];
const longTemplate = (name: string, folder: string): Template => ({
  ...school(name, 12, lengthy, 12),
  path: `${folder}/${long}.pptx`,
  workbooks: [
    { name: longBook, path: `/du-lieu/${longBook}.xlsx`, status: "Running", warnings: 12, worksheets: lengthy },
  ],
});
const narrow = daemon([
  {
    ...term([longTemplate(long, "/du-lieu/nam-2026"), longTemplate(`${long} (1)`, "/du-lieu/nam-2025")]),
    name: longRun,
    warnings: 24,
  },
]);
export const LongNamesInTheSmallestWindow: Story = {
  decorators: [narrow.decorator],
  parameters: { ...keptColors, layout: "fullscreen", app: true },
  play: async ({ canvas }) => {
    await openRows(canvas, longRun, long, longBook, longSheet);
  },
};

// #endregion
