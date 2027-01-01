/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: log.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import type { Contents, Crop, Share } from "@/daemon/contract";
import { formatCount, logSize } from "@/lib/format";
import { fileName } from "@/lib/paths";
import type { LineContext } from "../log-text";
import { rules } from "./rules";

/** A count in a sentence, with its word in the right number. */
const many = (count: number, one: string) => `${count} ${one}${count === 1 ? "" : "s"}`;
const some = (count: number, one: string) => (count ? many(count, one) : "");
const details = (...parts: string[]) => ` (${parts.filter(Boolean).join(", ")})`;
const share = ({ filled, of }: Share, one: string) => (of ? `${filled}/${of} ${one}` : "");
const quoted = (names: string[]) => names.map((name) => `"${name}"`).join(", ");
const duration = (seconds: number) =>
  seconds < 60
    ? many(seconds, "second")
    : `${some(Math.floor(seconds / 3600), "hour")} ${some(Math.floor(seconds / 60) % 60, "minute")} ${some(Math.floor(seconds % 60), "second")}`
        .replace(/ +/g, " ")
        .trim();

const isFace = (crop: Crop) => crop.type === "Anchor" && crop.anchorType !== "Image";
const cropName = (crop: Crop) => {
  if (crop.type === "Interest") return `by region (${crop.interestType})`;
  if (crop.anchorType === "Face") return "by the face";
  if (crop.anchorType !== "Image") return `by the face (${rules.crop.marks[crop.anchorType]})`;
  return crop.anchorRatio.x || crop.anchorRatio.y
    ? "around a point of the picture"
    : "around the centre of the picture";
};

type Texts = { [T in keyof Contents]: (content: Contents[T], context: LineContext) => string };

/** The lines of the log of a run. Each says one thing; a figure or a reason is in brackets. Numbers follow no region. */
const lines: Texts = {
  "Run.Started": (c) => `Started the run (${many(c.templates, "template slide")}, ${many(c.worksheets, "worksheet")})`,
  "Run.Paused": () => "Paused the run",
  "Run.Resumed": () => "Resumed the run",
  "Run.Stopped": () => "Stopped the run",
  "Run.Finished": (c) =>
    `Finished the run${details(many(c.templates, "template slide"), many(c.worksheets, "worksheet"), some(c.warnings, "warning"), some(c.failed, "error"), duration(c.seconds))}`,
  "Run.NetworkLost": () => "Lost the network",
  "Run.NetworkWaiting": () => "Waiting for the network",
  "Run.NetworkBack": () => "The network is back",
  "Template.Opened": (c) => `Opened "${fileName(c.path)}", using slide ${c.slide}`,
  "Template.Done": (c) =>
    `Finished the part for template "${c.template}"${details(many(c.worksheets, "worksheet"), some(c.warnings, "warning"), some(c.failed, "error"))}`,
  "Workbook.Opened": (_, { workbook }) => `Opened "${workbook}"`,
  "Worksheet.Waiting": () => "Waiting for its turn",
  "Worksheet.Started": () => "Started the worksheet",
  "Worksheet.Resumed": () => "Resumed the worksheet",
  "Worksheet.Paused": () => "Paused the worksheet",
  "Worksheet.Stopped": () => "Stopped the worksheet",
  "Worksheet.Read": (c) => `Read ${many(c.rows, "row")}`,
  "Worksheet.RowsChanged": (c) => `The number of rows changed from ${c.before} to ${c.after}`,
  "Worksheet.FaceModelUnreadable": () =>
    "Face detection does not work (the model file cannot be opened), pictures get their next crop",
  "Worksheet.FaceDetectionFailed": () => "Face detection does not work, pictures get their next crop",
  "Worksheet.Replaced": (c) => `Replaced the old file "${fileName(c.path)}"`,
  "Worksheet.SlidesFound": (c) => `Found ${many(c.slides, "finished slide")}`,
  "Worksheet.StartedOver": () => "The finished slides were not found",
  "Worksheet.WentOn": (c) => (c.slide === 1 ? "Starting over from slide 1" : `Going on from slide ${c.slide}`),
  "Worksheet.SlidesSaved": (c) => `Saved ${c.slides}/${c.of} slides`,
  "Worksheet.SlideLinksRemoved": () => "Links to other slides of the template are not in the new file",
  "Worksheet.Saved": (c) => `Saved "${fileName(c.path)}" (${many(c.slides, "slide")})`,
  "Worksheet.NothingToCreate": () => "Created no file (there are no rows)",
  "Row.Started": (_, { row }) => `Started row ${row}`,
  "Row.Done": (c, { row }) =>
    `Finished row ${row}${details(`slide ${c.slide}`, share(c.texts, "text"), share(c.images, "image"), some(c.warnings, "warning"), duration(c.seconds))}`,
  "Item.ColumnBlank": (c) => `column "${c.column}" is blank`,
  "Item.ColumnError": (c) => `column "${c.column}" has the error ${c.error}`,
  "Item.ColumnFailed": ({ cause }, { reason }) =>
    "column" in cause && cause.column
      ? `${cause.type === "Picture.LinkUnreachable" ? "could not load the picture from" : "cannot use"} column "${cause.column}" (${reason(cause)})`
      : `cannot use the alternative picture (${reason(cause)})`,
  "Item.NextColumn": (c) => `moving on to column "${c.column}"`,
  "Item.Downloading": (c) => `downloading from column "${c.column}"`,
  "Item.TryFailed": (c) => (c.status ? `the server answered with error ${c.status}` : "the server did not answer"),
  "Item.Retrying": (c) => `trying again in ${duration(c.seconds)} (try ${c.attempt}/${c.of})`,
  "Item.NetworkLost": () => "waiting for the network",
  "Item.NetworkBack": () => "the network is back",
  "Item.Downloaded": (c) => `downloaded (${logSize(c.bytes)}, ${duration(c.seconds)})`,
  "Item.Reused": () => "using the picture downloaded before",
  "Item.CropSkipped": (c) => (isFace(c.crop) ? "found no face" : `could not crop ${cropName(c.crop)}`),
  "Item.CropFailed": (c) =>
    `could not crop ${cropName(c.crop)} (${c.reason === "FaceDetection" ? "face detection failed" : "the app failed"})`,
  "Item.Cropped": (c) => `cropped ${cropName(c.crop)}`,
  "Item.DownloadedAhead": (c) =>
    `downloaded ahead from column "${c.column}" (${logSize(c.bytes)}, ${duration(c.seconds)})`,
  "Item.AheadFailed": (c) =>
    `could not download from column "${c.column}" (${c.status ? `error ${c.status}` : "the server does not answer"}, tried while downloading ahead)`,
  "Item.StandIn": (c) => `uses column ${quoted(c.columns)} (the worksheet does not have column ${quoted(c.missing)})`,
  "Item.NextCrop": (c) => `moving on to cropping ${cropName(c.crop)}`,
  "Item.Filled": (c) => `taken from column "${c.column}"`,
  "Item.Conditional": () => "follows the conditional block of the template",
  "Item.Missing": (c) => {
    const what = c.result === "Empty" ? "text" : "usable picture";
    const why =
      c.columns.length === 1 && c.result === "Empty"
        ? `column ${quoted(c.columns)} has no text`
        : c.columns.length
          ? `no column has a ${what}: ${quoted(c.columns)}`
          : `there is no ${what}`;
    return `${{ Empty: "left empty", TemplatePicture: "kept the template picture", AlternativePicture: "used the alternative picture" }[c.result]} (${why})`;
  },
  "Item.Unbound": () => "stays as written on every slide (it has no column)",
};

export const log = {
  lines,
  error: (problem: string) => `Error: ${problem}`,
  /** The divider where the item went on again. */
  again: (at: string) => `Resumed at ${at}`,
  rows: {
    of: (sheet: string) => `Rows of ${sheet}`,
    name: (row: string) => `Row ${row}`,
    state: { Error: "Error", Waiting: "Waiting", Processing: "Processing", Done: "Done" },
    stage: {
      None: "Processing",
      Downloading: "Downloading pictures",
      WaitingForNetwork: "Waiting for the network",
      CroppingImage: "Cropping pictures",
      SavingSlide: "Saving",
    },
    goTo: "Go to row",
    goToOf: (sheet: string) => `Go to a row of ${sheet}`,
    range: (from: string | null, to: string) => (from ? `from ${from} to ${to}` : `/ ${to}`),
    notMade: (row: string) => `Row ${row} has not been created yet.`,
    outside: (from: string, to: string) => `Only rows ${from} to ${to} exist.`,
  },
  box: {
    title: "Log",
    none: "No log yet",
    of: (name: string) => `Log of ${name}`,
    expand: "Click to expand",
    expandOf: (name: string) => `Click to expand the log of ${name}`,
    fold: "Collapse",
    foldOf: (name: string) => `Collapse the log of ${name}`,
    copy: "Copy the log",
    copied: "Copied",
    level: { warn: "Warnings", block: "Errors" },
    count: {
      warn: (count: number) => `${formatCount(count)} ${count === 1 ? "warning" : "warnings"} in the log`,
      block: (count: number) => `${formatCount(count)} ${count === 1 ? "error" : "errors"} in the log`,
    },
    goTo: (what: string) => `Go to ${what}`,
    jump: {
      warn: "This log has warnings. Click to go through them.",
      block: "This log has errors. Click to go through them.",
    },
  },
};
