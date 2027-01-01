/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: runs.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { formatCount } from "@/lib/format";
import type { Words } from "../en";
import { own } from "../own-name";

export const runs: Words["runs"] = {
  progress: {
    title: "Tiến độ",
    subtitle: "Theo dõi các lượt chạy đang được xử lý.",
    empty: "Không có lượt chạy nào đang chạy",
    emptyText: `Lượt chạy mới xuất hiện ở đây ngay khi bạn bấm ${own("Chạy")}.`,
    create: "Tạo mới",
  },
  results: {
    title: "Kết quả",
    subtitle: "Xem lại các lượt chạy đã hoàn tất.",
    empty: "Chưa có kết quả nào",
    emptyText: "Lượt chạy xong, đã dừng hoặc bị lỗi sẽ được ghi lại ở đây.",
  },
  status: {
    Pending: "Đang chờ",
    Running: "Đang chạy",
    Paused: "Tạm dừng",
    Complete: "Xong",
    Failed: "Lỗi",
    Cancelled: "Đã dừng",
  },
  underWay: { pause: "Đang tạm dừng…", stop: "Đang dừng…", delete: "Đang xóa…" },
  age: {
    today: "Hôm nay",
    yesterday: "Hôm qua",
    thisWeek: "Đầu tuần này",
    lastWeek: "Tuần trước",
    thisMonth: "Đầu tháng này",
    lastMonth: "Tháng trước",
    thisYear: "Đầu năm nay",
    lastYear: "Năm ngoái",
    older: "Cũ hơn",
  },
  row: {
    slide: (slide) => `Slide ${slide}`,
    toWarning: (count) => `Tới ${formatCount(count)} cảnh báo`,
    warningTitle: "Cảnh báo",
    warningText: "Có chỗ chưa được đúng như thiết lập.",
    errorTitle: "Lỗi",
    errorText: "Có trang tính không tạo được. Bấm để tới chỗ bị lỗi.",
    toError: "Tới lỗi",
    toFailed: "Lỗi, tới chỗ bị lỗi",
    failed: "Lỗi",
    matching: (count) => `${formatCount(count)} trang tính khớp`,
    newRun: "Mới tạo",
    newResult: "Mới xong",
  },
  item: {
    run: "lượt chạy",
    template: (name) => `slide mẫu ${name}`,
    workbook: (name) => `file dữ liệu ${name}`,
    worksheet: (name) => `trang tính ${name}`,
    pause: (what) => `Tạm dừng ${what}`,
    resume: (what) => `Tiếp tục ${what}`,
    stop: (what) => `Dừng ${what}`,
    remove: (what) => `Xóa ${what} khỏi Kết quả`,
    choose: (what) => `Chọn ${what}`,
    openFolder: "Mở thư mục",
    openFolderOf: (path) => `Mở thư mục ${path}`,
    openFile: (name) => `Mở file trình chiếu ${name}`,
    noFolder: (path, opened) => `Không thấy thư mục “${path}”. Đã mở thư mục gần nhất: “${opened}”.`,
    noFile: (name, folder) =>
      `Không thấy file trình chiếu “${name}” trong “${folder}”. Có thể file đã bị di chuyển hoặc xóa.`,
    started: "Giờ bắt đầu chạy",
    failedAt: "Giờ bị lỗi",
    finishedAt: "Giờ chạy xong",
    tip: (created, ended, folder) =>
      `Tạo lúc ${created}${ended ? ` · ${ended.failed ? "bị lỗi" : "xong"} lúc ${ended.at}` : ""}\nLưu tại ${folder}`,
    hidden: (count) => `Đang ẩn ${formatCount(count)} trang tính không khớp.`,
    showAll: "Hiện tất cả",
    toTop: ["Lên", "trên", "cùng"],
    toBottom: ["Xuống", "dưới", "cùng"],
    toTopOf: (name) => `Đưa lượt chạy ${name} lên trên cùng`,
    toBottomOf: (name) => `Đưa lượt chạy ${name} xuống dưới cùng`,
    toTopTip: "Đưa lên đầu hàng đợi",
    toBottomTip: "Đưa xuống cuối hàng đợi",
  },
  filter: { name: "Trạng thái", tip: "Lọc theo trạng thái", all: "Chọn tất cả trạng thái" },
  frame: {
    counts: (running, all) =>
      `${running ? `${formatCount(running)} đang diễn ra · ` : ""}${formatCount(all)} lượt chạy`,
    search: "Tìm lượt chạy, slide mẫu, file dữ liệu, trang tính…",
    choose: "Chọn",
    leave: "Thoát chọn",
    leaveTip: "Thoát chọn (Esc)",
    chooseAll: "Chọn tất cả",
    chosen: (runs, worksheets) => `${formatCount(runs)} lượt chạy, ${formatCount(worksheets)} trang tính đã chọn`,
    found: (count) => `Tìm thấy ${formatCount(count)} lượt chạy`,
    noMatch: "Không có lượt chạy nào khớp",
    noMatchText: "Thử từ khóa khác hoặc bỏ bớt trạng thái.",
    clear: "Xóa tìm kiếm và bộ lọc",
    pause: "Tạm dừng",
    resume: "Tiếp tục",
    stop: "Dừng",
    delete: "Xóa",
    action: (verb, count) => (count === null ? `${verb} tất cả` : `${verb} (${formatCount(count)})`),
  },
  confirm: {
    stopTitle: (count) => `Dừng ${formatCount(count)} trang tính?`,
    stop: "Dừng",
    stopAllTitle: (runs) => `Dừng tất cả (${formatCount(runs)} lượt chạy)?`,
    stopAll: "Dừng tất cả",
    kept: "Các slide đã làm xong được lưu và vẫn nằm trong file.",
    keptOf: (count) => `Các slide đã làm xong của ${formatCount(count)} trang tính được lưu và vẫn nằm trong file.`,
    noResume: "Không thể tiếp tục sau khi dừng.",
    deleteTitle: (count) => `Xóa ${formatCount(count)} trang tính khỏi Kết quả?`,
    delete: "Xóa khỏi Kết quả",
    deleteAllTitle: (runs, count) => `Xóa tất cả (${formatCount(runs)} lượt chạy, ${formatCount(count)} trang tính)?`,
    deleteAll: "Xóa tất cả",
    history: "Lịch sử và log của chúng sẽ bị xóa.",
    filesStay: (count) => `${formatCount(count)} file trình chiếu đã tạo vẫn còn trên máy.`,
    short: (count) => `Trong đó ${formatCount(count)} file trình chiếu còn thiếu slide.`,
    noRetry: "Trang tính bị lỗi sẽ không chạy tiếp được nữa.",
    emptied: (names) =>
      `Lượt chạy ${names.map((name) => `“${name}”`).join(", ")} sẽ bị xóa vì không còn trang tính nào.`,
    hidden: (count) => `Gồm ${formatCount(count)} trang tính đang bị ẩn.`,
  },
};
