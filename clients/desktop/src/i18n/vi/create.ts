/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: create.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { formatCount, formatNumber } from "@/lib/format";
import type { create as en } from "../en/create";
import { own } from "../own-name";

export const create: typeof en = {
  title: "Tạo mới",
  subtitle: "Bắt đầu lượt chạy tạo hàng loạt mới.",

  path: {
    empty: "Chọn vị trí lưu.",
    notFull: (os) => `Cần đường dẫn đầy đủ, ví dụ ${os === "windows" ? "D:\\Slides" : "/home/me/Slides"}.`,
    badEnd: "Tên thư mục hoặc file không được kết thúc bằng dấu cách hay dấu chấm.",
    reserved: (name) => `Windows không cho đặt tên “${name}”.`,
    tooLong: "Tên thư mục hoặc file dài quá 255 ký tự.",
    extension: (extensions) => `Chỉ nhận file ${extensions.map((e) => `.${e}`).join(", ")}.`,
    refused: 'Đường dẫn không được chứa < > " | ? * và chỉ có dấu : sau tên ổ đĩa.',
    choose: "Chọn…",
    change: "Thay đổi",
  },

  clearAll: "Xóa tất cả",
  name: "Tên lượt chạy",
  nameTip: "Tên để phân biệt với các lượt chạy khác.",
  noName: "Chưa có tên. Nhập tên cho lượt chạy.",
  nameTaken: (where) =>
    `Đã có lượt chạy tên này. Đổi tên, hoặc xóa lượt chạy cũ ở ${own(where === "progress" ? "Tiến độ" : "Kết quả")}.`,
  folder: "Vị trí lưu",
  folderTip: "Vị trí lưu các file trình chiếu được tạo ra.",
  folderRefused: "Không ghi được vào thư mục này. Chọn vị trí khác.",
  format: "Loại file",
  formatTip: ".pptx: File trình chiếu PowerPoint.\n.ppsx: File PowerPoint mở ra là chiếu ngay.",
  formatLabel: "Loại file tạo ra",
  localPaths: "Cho phép đường dẫn ảnh trên máy",
  localPathsTip: "Cho phép lấy ảnh đang có trên máy. Bao gồm cả ảnh lưu trên máy và đường dẫn cục bộ.",

  boxes: (count) => `Các slide mẫu (${formatCount(count)}):`,
  searchBoxes: "Tìm slide mẫu",
  noBoxMatch: "Không có slide mẫu khớp.",
  drop: "Kéo file mẫu PowerPoint vào đây",
  dropHint: "Hỗ trợ: .pptx, .potx.",
  addBox: "Thêm file mẫu",
  pickTemplate: "Chọn file mẫu",
  needBox: "Mở hoặc thêm một slide mẫu trước.",
  add: "Thêm file dữ liệu",
  otherFile: "Chọn file khác…",
  pickTitle: "Chọn file dữ liệu",
  pickKind: "File dữ liệu",
  pickFolderTitle: "Chọn vị trí lưu",
  skippedKind: (count, names) =>
    `Bỏ qua ${formatCount(count)} file không phải mẫu hay dữ liệu: ${names
      .slice(0, 3)
      .map((name) => `“${name}”`)
      .join(", ")}${names.length > 3 ? "…" : ""}.`,
  skippedKnown: (count) => `Bỏ qua ${formatCount(count)} file dữ liệu đã có trong danh sách.`,
  reread: (books, templates) =>
    `Đã đọc lại ${[books ? `${formatCount(books)} file dữ liệu` : "", templates ? `${formatCount(templates)} file mẫu` : ""].filter(Boolean).join(" và ")} vừa được sửa.`,

  book: {
    path: "Đường dẫn file dữ liệu",
    openFile: "Mở file",
    openFolder: "Mở thư mục",
    remove: (name) => `Bỏ file dữ liệu ${name}`,
    taken: (name) => `File dữ liệu “${name}” đã có trong slide mẫu này.`,
    reading: "Đang đọc file…",
    readingLong: "Đang đọc file. Bạn vẫn có thể thiết lập file dữ liệu khác.",
    notFound: "Không tìm thấy file",
    unread: "Không đọc được file",
    needsPassword: "Cần mật khẩu",
    failed: {
      missing: "File không tồn tại hoặc không thể truy cập được.",
      corrupt: "Không đọc được file này. File có thể bị hỏng hoặc không đúng định dạng.",
      busy: "File đang bị chương trình khác khóa. Đóng chương trình đó rồi thử lại.",
    },
    retry: "Thử lại",
    summary: (presentations, slides) => `${formatCount(presentations)} file trình chiếu · ${formatCount(slides)} slide`,
  },

  box: {
    copy: "Chép sang…",
    remove: (name) => `Bỏ slide mẫu ${name}`,
    removeTitle: "Bỏ slide mẫu?",
    removeConfirm: "Bỏ slide mẫu",
    removeText: (name) => `Bỏ “${name}” khỏi lượt chạy.`,
    loses: "Dữ liệu và quy tắc thay thế đã đặt cho slide mẫu này sẽ bị xóa. File trên máy vẫn còn.",
  },

  lock: {
    title: "File này được đặt mật khẩu.",
    text: "Nhập mật khẩu để đọc các trang tính.",
    label: "Mật khẩu file dữ liệu",
    placeholder: "Mật khẩu",
    unlock: "Mở khóa",
    wrong: "Mật khẩu không đúng.",
    lost: "Mất kết nối nên chưa mở khóa được. Hãy bấm Mở khóa lại.",
    show: "Hiện mật khẩu",
    hide: "Ẩn mật khẩu",
  },

  steps: {
    template: "Mẫu",
    data: "Dữ liệu",
    texts: "Thay thế Văn bản",
    pictures: "Thay thế Hình ảnh",
    output: "Kết quả",
  },
  dataSummary: (chosen, all, rows) =>
    `${formatCount(chosen)}/${formatCount(all)} trang tính · ${formatCount(rows)} hàng`,

  level: { ok: "Ổn", warn: "Cảnh báo", block: "Vấn đề" },
  means: {
    block: "Phải sửa xong thì mới chạy được.",
    warn: "Vẫn chạy được, nhưng kết quả có thể không như ý. Nên xem lại.",
  },
  warnings: (count) => `${formatCount(count)} cảnh báo`,
  problemsCount: (count) => `${formatCount(count)} vấn đề`,

  data: {
    separator: "Dấu phân cách",
    separators: {
      auto: "Tự động nhận",
      comma: "Dấu phẩy ( , )",
      semicolon: "Chấm phẩy ( ; )",
      tab: "Tab",
      pipe: "Gạch đứng ( | )",
    },
    selectAll: "Chọn tất cả",
    selectFound: (count) => `Chọn tất cả kết quả tìm (${formatNumber(count)})`,
    searchBooks: "Tìm file dữ liệu",
    books: "Các file dữ liệu",
    noBookMatch: "Không có file dữ liệu khớp.",
    search: "Tìm trang tính",
    sheets: "Các trang tính",
    noMatch: "Không có trang tính khớp.",
    noData: "Không có dữ liệu để tiếp tục.",
    include: (name) => `Lấy trang tính ${name}`,
    rows: (count) => `${formatNumber(count)} hàng`,
    badFilter: "Bộ lọc chưa hợp lệ",
    slides: (count) => `${formatNumber(count)} slide`,
    skipped: "Bỏ qua",
    orphan: "Dữ liệu trang tính này không được sử dụng ở Bước 3 hoặc Bước 4.",
    oneColumn: "Chỉ đọc được một cột. Kiểm tra lại dấu phân cách ở trên.",
    nameless:
      "Hàng đầu tiên có vẻ không phải hàng tên cột. Tên cột phải nằm ở hàng đầu tiên có nội dung của trang tính.",
    twice: (names) => `Có nhiều cột cùng tên ${names}. Chỉ cột đầu tiên được sử dụng.`,
    filter: "Nội dung cần lấy",
    all: "Tất cả",
    range: "Khoảng",
    part: "Chia phần",
    from: "Từ",
    to: "Đến",
    partNumber: "Phần số",
    partCount: "Tổng số phần",
    preview: "Xem trước",
    using: (first, last, total) =>
      `Sử dụng nội dung từ ${formatNumber(first)} đến ${formatNumber(last)} (tổng: ${formatNumber(total)}).`,
    noneInRange: "Không có nội dung trong phạm vi này. Sẽ không tạo file.",
    emptySheet: "Trang tính này không có nội dung. Sẽ không tạo file.",
    showing: (count) => `Hiển thị ${formatNumber(count)} hàng đầu tiên được sử dụng.`,
    previewOf: (name) => `Xem trước ${name}`,
    rowNumber: "Thứ tự",
    nameLess: "(không tên)",
    noContent: "Không có nội dung.",
  },

  output: {
    noRule: `Cần ít nhất 1 thiết lập ${own("Thay thế")} để tiếp tục.`,
    none: "Không có file trình chiếu nào sẽ được tạo.",
    head: (count) => `${formatCount(count)} file trình chiếu sẽ tạo trong lượt chạy này:`,
    list: "Các file trình chiếu sẽ tạo",
    from: "Từ trang tính",
    goSheet: "Xem trang tính này ở bước 2",
    tooLong: "Đường dẫn quá dài",
    goRun: "Một lượt chạy đang chạy",
    goRunTip: "Xem trang tính này ở lượt chạy đó",
    hints: {
      workbookNotFound: "Không thấy file dữ liệu. Đưa file về chỗ cũ, hoặc bỏ file dữ liệu này rồi thêm file khác.",
      templateNotFound: "Không thấy file mẫu. Chọn lại mẫu ở bước 1.",
      overwritesInput: "File sẽ tạo trùng với file đầu vào. Đổi vị trí lưu hoặc bỏ trang tính này.",
      usedByRun: " cũng ghi vào file này. Chờ lượt chạy đó xong hoặc đổi vị trí lưu.",
      tooLong: "Đường dẫn dài hơn 259 ký tự nên PowerPoint có thể không mở được file. Đổi vị trí lưu ngắn hơn.",
      willOverwrite: "Đã có file này trong thư mục; lượt chạy mới sẽ thay thế nó.",
    },
  },

  remove: {
    title: "Bỏ file dữ liệu?",
    confirm: "Bỏ file dữ liệu",
    text: (name) => `Bỏ “${name}” khỏi slide mẫu này.`,
    loses: "Trang tính đã chọn và bộ lọc của file dữ liệu này sẽ bị xóa. File trên máy vẫn còn.",
  },
  replace: {
    title: "Thay đổi file dữ liệu?",
    confirm: "Thay đổi",
    text: (from, to) => `Đổi “${from}” thành “${to}”.`,
    loses: "Trang tính đã chọn và bộ lọc của file dữ liệu này sẽ bị xóa.",
  },
  clear: {
    title: "Xóa tất cả?",
    titleBoxes: "Xóa các slide mẫu?",
    confirm: "Xóa tất cả",
    confirmBoxes: "Xóa các slide mẫu",
    text: "Tất cả thiết lập chuẩn bị cho lượt chạy sẽ bị xóa.",
    textBoxes: "Tất cả slide mẫu cùng thiết lập của chúng sẽ bị xóa.",
    undone: "Không thể hoàn tác.",
    onlyBoxes: "Chỉ xóa các slide mẫu",
  },
  overwrite: {
    title: (count) => `Ghi đè ${formatCount(count)} file trình chiếu đã có?`,
    confirm: "Ghi đè",
    text: "Các file trình chiếu cũ sẽ mất ngay khi những slide đầu tiên được lưu.",
  },

  copy: {
    title: "Chép thiết lập",
    confirm: "Chép thiết lập",
    intro: (name) =>
      `Chép ${own("Dữ liệu")}, ${own("Thay thế Văn bản")}, ${own("Thay thế Hình ảnh")} của “${name}” sang:`,
    search: "Tìm theo tên file mẫu",
    selectAll: (count) => `Chọn tất cả (${formatNumber(count)})`,
    reading: "đang đọc mẫu",
    unread: "không đọc được mẫu",
    same: "cùng file mẫu",
    other: "khác file mẫu",
    noteData: ["Dữ liệu:", "file dữ liệu, trang tính đã chọn và bộ lọc thay cho dữ liệu cũ."],
    noteRules: ["Quy tắc:", "chỉ lấy được ở chỗ điền và khung ảnh trùng tên. Slide mẫu giữ nguyên."],
    overTitle: "Ghi đè thiết lập cũ?",
    overConfirm: "Ghi đè",
    overText: "Một số slide mẫu đã có thiết lập. Thiết lập cũ sẽ bị thay thế.",
  },

  footer: {
    boxes: (count) => `${formatCount(count)} slide mẫu`,
    presentations: (count) => `${formatCount(count)} file trình chiếu`,
    slides: (count) => `${formatCount(count)} slide`,
    empty: "Chưa có slide mẫu nào.",
    reading: (count) => `Đang đọc ${formatCount(count)} file…`,
    run: "Chạy",
    runTip: "Chạy (Ctrl+Enter)",
  },
};
