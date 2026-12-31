/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: rules.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { formatCount, formatNumber } from "@/lib/format";
import type { rules as en } from "../en/rules";

export const rules: typeof en = {
  template: {
    choose: "Chọn mẫu",
    path: "Đường dẫn file mẫu",
    kind: "Mẫu PowerPoint",
    openFile: "Mở file",
    openFolder: "Mở thư mục",
    change: "Thay đổi",
    reading: "Đang đọc mẫu…",
    empty: "Mẫu này không có slide nào. Thêm slide vào file hoặc đổi mẫu khác.",
    retry: "Thử lại",
    summary: (name, slide) => `${name} · Slide ${formatCount(slide)}`,
    pick: "Chọn slide làm mẫu",
    taken: "đang sử dụng",
    takenSlide: (slide) => `Slide ${formatCount(slide)} đang được sử dụng.`,
    full: (name) => `Mọi slide của “${name}” đang được sử dụng.`,
    number: "Số thứ tự slide",
    outOfRange: (total) => `Nhập số từ 1 đến ${formatNumber(total)}.`,
    preview: "Xem trước",
    strip: "Chọn slide của mẫu",
    slide: (slide) => `Slide ${slide}`,
    previewThis: "Bấm để xem trước",
    noPreview: "Không xem trước được",
  },
  peek: {
    title: "Xem trước",
    view: "Hình slide",
    zoomOut: "Thu nhỏ",
    zoomIn: "Phóng to",
    zoomMenu: "Mức phóng",
    fit: "Vừa khung",
    fitTip: "Vừa khung (0)",
    save: "Lưu",
    saveTip: "Lưu slide này thành ảnh",
    saveFailed: "Không lưu được ảnh. Hãy thử tên hoặc thư mục khác.",
    saveName: (template, slide) => `${template} - slide ${slide}.png`,
    used: "Đang dùng",
    use: "Dùng",
    previous: "Slide trước",
    next: "Slide sau",
    goTo: "Đến slide",
    placeholders: (count) => `Chỗ điền (${count})`,
    noPlaceholders: "Slide này không có chỗ điền.",
  },
  shapes: {
    title: (count) => `Khung ảnh (${count})`,
    none: "Slide này không có khung ảnh.",
    ruled: "Đã thiết lập:",
    pick: (name) => `Chọn ${name}`,
    slide: "Slide mẫu",
  },
  columns: {
    intro: "Ô dùng được đầu tiên, tính theo thứ tự cột, sẽ được sử dụng.",
    tag: (name, rank) => `${rank} ${name}`,
    remove: (name) => `Bỏ ${name}`,
    selected: (names) => `Đang chọn: ${names.join(", ")}`,
    taken: "Cột này đã được thêm.",
    missing: "Không có trang tính nào đã chọn chứa cột này.",
    noneHasColumn: "Không có trang tính nào đã chọn chứa cột đã gắn",
    assigned: "Cột đã gắn:",
    move: (name) => `Chuyển quy tắc của ${name}`,
    moveTo: (what) => `Chuyển sang ${what === "shape" ? "khung ảnh" : "chỗ điền"} khác…`,
    drop: "Bỏ quy tắc",
    dropOf: (name) => `Bỏ quy tắc của ${name}`,
  },
  tips: {
    open: "Mẹo nhập",
    title: "Mẹo nhập",
    or: "hoặc",
    groups: [
      {
        name: "Chuột",
        rows: [
          [["Giữ chuột và di chuyển một cột"], "Thay đổi thứ tự ưu tiên"],
          [["Bấm vào cột"], "Sửa tên cột"],
          [["Rê vào cột, bấm nút x"], "Bỏ cột"],
          [["Bấm vào chỗ trống giữa hai cột"], "Đặt con trỏ nhập ở đó"],
          [["Giữ chuột từ chỗ trống và kéo"], "Chọn nhiều cột"],
          [[["Shift", "Bấm"]], "Chọn đến cột được bấm"],
          [[["Ctrl", "Bấm"]], "Đặt con trỏ ngay trước hoặc sau cột"],
          [["Bấm + tên cột ở dưới ô"], "Thêm cột đó"],
        ],
      },
      {
        name: "Di chuyển và chọn",
        rows: [
          [[["←"], ["→"]], "Lần lượt chọn cột và đi vào khoảng giữa"],
          [
            [
              ["Ctrl", "←"],
              ["Ctrl", "→"],
            ],
            "Lướt qua một cột",
          ],
          [
            [
              ["Shift", "←"],
              ["Shift", "→"],
            ],
            "Chọn thêm hoặc bớt một cột",
          ],
          [[["Home"], ["End"]], "Về đầu hoặc cuối (thêm Shift để chọn)"],
          [[["Ctrl", "A"]], "Chọn tất cả"],
        ],
      },
      {
        name: "Sửa",
        rows: [
          [[["Gõ chữ"]], "Thay các cột đang chọn"],
          [[["Enter"], ["Space"]], "Sửa cột đang chọn"],
          [[["Delete"], ["Backspace"]], "Xóa các cột đang chọn"],
          [
            [
              ["Ctrl", "Delete"],
              ["Ctrl", "Backspace"],
            ],
            "Xóa ngay cột bên cạnh",
          ],
          [
            [
              ["Alt", "←"],
              ["Alt", "→"],
            ],
            "Đổi thứ tự cột đang chọn",
          ],
        ],
      },
      {
        name: "Gợi ý tên cột",
        rows: [
          [[["Ctrl", "Space"]], "Mở danh sách"],
          [[["↑"], ["↓"]], "Đổi dòng đang chọn"],
          [[["Enter"], ["Tab"]], "Lấy dòng đang chọn"],
          [[["Esc"]], "Đóng danh sách hoặc bỏ thay đổi đang gõ"],
        ],
      },
    ],
  },
  text: {
    chooseTemplate: { before: "Chọn mẫu ở ", step: "bước 1", after: " để thấy các chỗ điền." },
    none: "Slide này không có chỗ điền.",
    notes: "Thay cả trong ghi chú",
    notesTip:
      "Tắt: ghi chú của slide mẫu được chép nguyên văn.\nBật: chỗ điền trong ghi chú cũng được thay bằng dữ liệu.",
    inNotes: "Trong ghi chú",
    search: "Tìm chỗ điền",
    list: "Chỗ điền",
    noMatch: "Không có chỗ điền khớp.",
    gone: "Slide mẫu không còn chỗ điền này, giá trị của cột sẽ không hiện ở đâu.",
    unset: "Chưa gắn cột vào chỗ điền.",
    lacking: (none) => `${none}, chữ sẽ để trống.`,
    columnsFor: (placeholder) => `Cột điền vào ${placeholder}`,
    columnsHint: "Cột chứa nội dung muốn điền vào",
    summary: (count) => `${formatCount(count)} chỗ điền`,
  },
  picture: {
    chooseTemplate: { before: "Chọn mẫu ở ", step: "bước 1", after: " để chọn khung ảnh." },
    summary: (count) => `${formatCount(count)} khung ảnh`,
    lost: { before: "Không tìm thấy ảnh thay thế của “", after: "”. Ô nào không lấy được ảnh sẽ giữ ảnh trên mẫu." },
    gone: { before: "Slide mẫu không còn khung ảnh “", after: "”. Khung ảnh trên mẫu giữ ảnh của nó." },
    lacking: (none, fallback) => `: ${none}, ${fallback ? "sẽ dùng ảnh thay thế." : "khung ảnh giữ ảnh trên mẫu."}`,
    pickHint: "Chọn một khung ảnh ở trên để đặt quy tắc.",
    source: "Nguồn ảnh",
    clearAll: "Xóa tất cả",
    clearTip: "Xóa cột chứa ảnh và ảnh thay thế của khung này",
    column: "Cột chứa ảnh",
    columnsFor: (shape) => `Cột ảnh cho ${shape}`,
    columnsHint: "Cột chứa đường dẫn/liên kết tới ảnh",
    fallback: "Ảnh thay thế",
    fallbackTip: "Ảnh được sử dụng khi không thể lấy được ảnh từ ô. Bỏ trống sẽ giữ nguyên như trên mẫu mà không cắt.",
    fallbackPath: (shape) => `Đường dẫn ảnh thay thế cho ${shape}`,
    fallbackKind: "Hình ảnh",
    notChosen: "Chưa chọn",
    choose: "Chọn",
    pickTitle: "Chọn ảnh",
    removeFallback: "Bỏ ảnh",
  },
  crop: {
    title: "Cách cắt",
    reset: "Đặt lại",
    resetTip: "Đưa danh sách cách cắt về mặc định",
    intro: "Cách cắt dùng được đầu tiên, tính từ trên xuống, sẽ được sử dụng.",
    add: "+ Thêm cách cắt",
    addKinds: { anchor: "Điểm neo", region: "Vùng" },
    remove: "Bỏ cách cắt",
    dragTip: "Kéo để đổi thứ tự (Alt+↑/↓)",
    kind: "Kiểu cắt",
    follows: "Neo theo",
    face: "Khuôn mặt",
    image: "Tỉ lệ ảnh",
    part: "Bộ phận",
    region: "Loại vùng",
    anchorName: (on) => `Điểm neo · ${on}`,
    regionName: (region) => `Vùng · ${region}`,
    faceName: (mark) => `Khuôn mặt · ${mark}`,
    marks: {
      Face: "Cả khuôn mặt",
      LeftEye: "Mắt trái",
      Eyes: "Giữa hai mắt",
      RightEye: "Mắt phải",
      Nose: "Mũi",
      LeftMouth: "Khoé miệng trái",
      Mouth: "Miệng",
      RightMouth: "Khoé miệng phải",
    },
    anchor: "Anchor",
    anchorTip: (on, unit) =>
      `Điểm trên ${on === "image" ? "ảnh" : "khuôn mặt"} được lấy làm mốc khi cắt. 0 là không dịch, 1 là dịch đi một lần ${
        { image: "cỡ ảnh", eyes: "khoảng cách giữa hai mắt", mouth: "bề rộng miệng", face: "cỡ khuôn mặt" }[unit]
      }.`,
    pivot: "Pivot",
    pivotTip: "Vị trí của điểm mốc trong khung ảnh sau khi cắt. 0 là mép trái hoặc trên, 1 là mép phải hoặc dưới.",
    resetAnchor: "Đặt lại Anchor",
    resetPivot: "Đặt lại Pivot",
    anchorX: "Anchor x",
    anchorY: "Anchor y",
    pivotX: "Pivot x",
    pivotY: "Pivot y",
    pivotFrame: "Pivot trong khung",
    anchorFrame: "Anchor trên ảnh",
    point: (label, left, top) => `${label}: ${left} từ trái, ${top} từ trên. Dùng phím mũi tên để dời.`,
    illustration: (text) => `Minh họa: ${text}`,
    details: "Chi tiết",
    help: {
      Attention: "Tìm những đặc điểm dễ thu hút sự chú ý của con người.",
      Entropy: "Dùng phép đo entropy.",
      Low: "Đặt khung cắt về phía tọa độ thấp.",
      High: "Đặt khung cắt về phía tọa độ cao.",
      All: "Mọi phần đều đáng chú ý. Ảnh không bị cắt mà được kéo giãn cho đầy khung.",
    },
  },
};
