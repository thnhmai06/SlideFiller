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

import type { Crop, Share } from "@/daemon/contract";
import { formatCount, logSize } from "@/lib/format";
import { fileName } from "@/lib/paths";
import type { log as en } from "../en/log";
import { rules } from "./rules";

const some = (count: number, what: string) => (count ? `${count} ${what}` : "");
const details = (...parts: string[]) => ` (${parts.filter(Boolean).join(", ")})`;
const share = ({ filled, of }: Share, what: string) => (of ? `${filled}/${of} ${what}` : "");
const quoted = (names: string[]) => names.map((name) => `"${name}"`).join(", ");
const duration = (seconds: number) =>
  seconds < 60
    ? `${seconds} giây`
    : `${some(Math.floor(seconds / 3600), "giờ")} ${some(Math.floor(seconds / 60) % 60, "phút")} ${some(Math.floor(seconds % 60), "giây")}`
        .replace(/ +/g, " ")
        .trim();

const isFace = (crop: Crop) => crop.type === "Anchor" && crop.anchorType !== "Image";
const cropName = (crop: Crop) => {
  if (crop.type === "Interest") return `theo vùng ảnh (${crop.interestType})`;
  if (crop.anchorType === "Face") return "theo khuôn mặt";
  if (crop.anchorType !== "Image") return `theo khuôn mặt (${rules.crop.marks[crop.anchorType]})`;
  return crop.anchorRatio.x || crop.anchorRatio.y ? "theo điểm neo trên ảnh" : "giữa ảnh";
};

const lines: typeof en.lines = {
  "Run.Started": (c) => `Bắt đầu lượt chạy (${c.templates} slide mẫu, ${c.worksheets} trang tính)`,
  "Run.Paused": () => "Tạm dừng lượt chạy",
  "Run.Resumed": () => "Tiếp tục lượt chạy",
  "Run.Stopped": () => "Dừng lượt chạy",
  "Run.Finished": (c) =>
    `Đã xong lượt chạy${details(`${c.templates} slide mẫu`, `${c.worksheets} trang tính`, some(c.warnings, "cảnh báo"), some(c.failed, "lỗi"), duration(c.seconds))}`,
  "Run.NetworkLost": () => "Mất mạng",
  "Run.NetworkWaiting": () => "Đang chờ có mạng",
  "Run.NetworkBack": () => "Đã có mạng lại",
  "Template.Opened": (c) => `Đã mở "${fileName(c.path)}", dùng slide ${c.slide}`,
  "Template.Done": (c) =>
    `Đã xong phần ứng với mẫu "${c.template}"${details(`${c.worksheets} trang tính`, some(c.warnings, "cảnh báo"), some(c.failed, "lỗi"))}`,
  "Workbook.Opened": (_, { workbook }) => `Đã mở "${workbook}"`,
  "Worksheet.Waiting": () => "Đang chờ tới lượt",
  "Worksheet.Started": () => "Bắt đầu trang tính",
  "Worksheet.Resumed": () => "Tiếp tục trang tính",
  "Worksheet.Paused": () => "Tạm dừng trang tính",
  "Worksheet.Stopped": () => "Dừng trang tính",
  "Worksheet.Read": (c) => `Đã đọc ${c.rows} hàng`,
  "Worksheet.RowsChanged": (c) => `Số hàng đổi từ ${c.before} thành ${c.after}`,
  "Worksheet.FaceModelUnreadable": () =>
    "Không dùng được nhận diện khuôn mặt (không mở được file model), các ảnh sẽ dùng kiểu cắt tiếp theo",
  "Worksheet.FaceDetectionFailed": () => "Không dùng được nhận diện khuôn mặt, các ảnh sẽ dùng kiểu cắt tiếp theo",
  "Worksheet.Replaced": (c) => `Thay file cũ "${fileName(c.path)}"`,
  "Worksheet.SlidesFound": (c) => `Đã có ${c.slides} slide`,
  "Worksheet.StartedOver": () => "Không thấy các slide đã làm",
  "Worksheet.WentOn": (c) => (c.slide === 1 ? "Làm lại từ slide 1" : `Làm tiếp từ slide ${c.slide}`),
  "Worksheet.SlidesSaved": (c) => `Đã lưu ${c.slides}/${c.of} slide`,
  "Worksheet.SlideLinksRemoved": () => "File mới không có các liên kết tới slide khác của file mẫu",
  "Worksheet.Saved": (c) => `Đã lưu "${fileName(c.path)}" (${c.slides} slide)`,
  "Worksheet.NothingToCreate": () => "Không tạo file (không có hàng nào)",
  "Row.Started": (_, { row }) => `Bắt đầu hàng ${row}`,
  "Row.Done": (c, { row }) =>
    `Đã xong hàng ${row}${details(`slide ${c.slide}`, share(c.texts, "text"), share(c.images, "image"), some(c.warnings, "cảnh báo"), duration(c.seconds))}`,
  "Item.ColumnBlank": (c) => `cột "${c.column}" trống`,
  "Item.ColumnError": (c) => `cột "${c.column}" bị lỗi ${c.error}`,
  "Item.ColumnFailed": ({ cause }, { reason }) =>
    "column" in cause && cause.column
      ? `${cause.type === "Picture.LinkUnreachable" ? "không tải được từ" : "không dùng được"} cột "${cause.column}" (${reason(cause)})`
      : `không dùng được ảnh thay thế (${reason(cause)})`,
  "Item.NextColumn": (c) => `chuyển sang cột "${c.column}"`,
  "Item.Downloading": (c) => `đang tải từ cột "${c.column}"`,
  "Item.TryFailed": (c) => (c.status ? `máy chủ báo lỗi ${c.status}` : "máy chủ không trả lời"),
  "Item.Retrying": (c) => `thử lại sau ${duration(c.seconds)} (lần ${c.attempt}/${c.of})`,
  "Item.NetworkLost": () => "đang chờ có mạng",
  "Item.NetworkBack": () => "đã có mạng lại",
  "Item.Downloaded": (c) => `đã tải xong (${logSize(c.bytes)}, ${duration(c.seconds)})`,
  "Item.Reused": () => "dùng lại ảnh đã tải",
  "Item.CropSkipped": (c) => (isFace(c.crop) ? "không thấy khuôn mặt" : `không cắt được ${cropName(c.crop)}`),
  "Item.CropFailed": (c) =>
    `không cắt được ${cropName(c.crop)} (${c.reason === "FaceDetection" ? "nhận diện khuôn mặt bị lỗi" : "ứng dụng gặp lỗi"})`,
  "Item.Cropped": (c) => `đã cắt ${cropName(c.crop)}`,
  "Item.DownloadedAhead": (c) => `đã tải trước từ cột "${c.column}" (${logSize(c.bytes)}, ${duration(c.seconds)})`,
  "Item.AheadFailed": (c) =>
    `không tải được từ cột "${c.column}" (${c.status ? `lỗi ${c.status}` : "máy chủ không trả lời"}, đã thử khi tải trước)`,
  "Item.StandIn": (c) => `dùng cột ${quoted(c.columns)} (trang tính không có cột ${quoted(c.missing)})`,
  "Item.NextCrop": (c) => `chuyển sang cắt ${cropName(c.crop)}`,
  "Item.Filled": (c) => `lấy từ cột "${c.column}"`,
  "Item.Conditional": () => "theo khối điều kiện của file mẫu",
  "Item.Missing": (c) => {
    const what = c.result === "Empty" ? "chữ" : "ảnh dùng được";
    const why =
      c.columns.length === 1 && c.result === "Empty"
        ? `cột ${quoted(c.columns)} không có chữ`
        : c.columns.length
          ? `mọi cột đều không có ${what}: ${quoted(c.columns)}`
          : `không có ${what}`;
    return `${{ Empty: "để trống", TemplatePicture: "giữ ảnh của file mẫu", AlternativePicture: "dùng ảnh thay thế" }[c.result]} (${why})`;
  },
  "Item.Unbound": () => "giữ nguyên trên mọi slide (chưa gắn cột nào)",
};

export const log: typeof en = {
  lines,
  error: (problem) => `Lỗi: ${problem}`,
  again: (at) => `Tiếp tục lúc ${at}`,
  rows: {
    of: (sheet) => `Các hàng của ${sheet}`,
    name: (row) => `Hàng ${row}`,
    state: { Error: "Lỗi", Waiting: "Đang chờ", Processing: "Đang xử lý", Done: "Xong" },
    stage: {
      None: "Đang xử lý",
      Downloading: "Đang tải ảnh",
      WaitingForNetwork: "Đang chờ mạng",
      CroppingImage: "Đang cắt ảnh",
      SavingSlide: "Đang lưu",
    },
    goTo: "Đến hàng",
    goToOf: (sheet) => `Đến hàng số mấy của ${sheet}`,
    range: (from, to) => (from ? `từ ${from} đến ${to}` : `/ ${to}`),
    notMade: (row) => `Hàng ${row} chưa được tạo.`,
    outside: (from, to) => `Chỉ có hàng ${from} đến ${to}.`,
  },
  box: {
    title: "Log",
    none: "Chưa có log",
    of: (name) => `Log của ${name}`,
    expand: "Nhấn để mở rộng",
    expandOf: (name) => `Nhấn để mở rộng log của ${name}`,
    fold: "Thu gọn",
    foldOf: (name) => `Thu gọn log của ${name}`,
    copy: "Sao chép log",
    copied: "Đã sao chép",
    level: { warn: "Cảnh báo", block: "Lỗi" },
    count: {
      warn: (count) => `${formatCount(count)} cảnh báo trong log`,
      block: (count) => `${formatCount(count)} lỗi trong log`,
    },
    goTo: (what) => `Tới ${what}`,
    jump: {
      warn: "Có cảnh báo trong log này. Bấm để tới từng cảnh báo.",
      block: "Có lỗi trong log này. Bấm để tới từng lỗi.",
    },
  },
};
