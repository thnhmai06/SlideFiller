/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: about.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { formatNumber } from "@/lib/format";
import type { about as en } from "../en/about";

export const about: typeof en = {
  tagline: "Công cụ tự động tạo hàng loạt bài thuyết trình từ các mẫu.",
  creator: "Tác giả",
  source: "Mã nguồn",
  about: "Giới thiệu",
  bug: "Báo lỗi",
  documentation: "Tài liệu",
  version: "Phiên bản",
  current: "Phiên bản hiện tại",
  notes: "Có gì mới",
  recheck: "Kiểm tra lại",
  retry: "Thử lại",
  upToDate: "Bạn đang dùng bản mới nhất",
  unchecked: "Chưa kiểm tra bản cập nhật",
  never: "Chưa kiểm tra lần nào.",
  check: "Kiểm tra",
  lastCheck: (at) => `Kiểm tra lần cuối: ${at}`,
  autoUpdate: "Tự động cập nhật",
  autoNote: "Tự động tải và cập nhật khi có phiên bản mới.",
  channel: "Kênh cập nhật",
  channels: { Stable: "Ổn định", Prerelease: "Thử nghiệm" },
  checking: "Đang kiểm tra bản cập nhật…",
  checkingNote: "Đang kết nối tới GitHub Releases.",
  checkFailed: "Chưa kiểm tra được bản cập nhật",
  checkFailedNote: "Không kết nối được tới GitHub Releases. Kiểm tra mạng rồi thử lại.",
  downloadFailed: "Chưa tải được bản cập nhật",
  downloadFailedNote: "Kiểm tra mạng rồi thử lại.",
  available: (version) => `Phiên bản mới: ${version}`,
  size: (megabytes) => `${formatNumber(megabytes)} MB`,
  update: "Cập nhật",
  downloading: "Đang tải bản cập nhật…",
  downloaded: (done, total) => `${formatNumber(done)} MB / ${formatNumber(total)} MB`,
  restart: "Khởi động lại để áp dụng",
  restartNote: "Khởi động lại ứng dụng để áp dụng phiên bản mới.",
  restartButton: "Khởi động lại",
  groups: {
    added: "Thêm mới",
    changed: "Thay đổi",
    deprecated: "Sắp bỏ",
    removed: "Đã bỏ",
    fixed: "Sửa lỗi",
    security: "Bảo mật",
  },
  supportTitle: "Ủng hộ",
  supportText: [
    "SlideFiller là phần mềm miễn phí và mã nguồn mở, được phát triển với mong muốn giúp việc tạo và điền nội dung hàng loạt vào các bài thuyết trình trở nên đơn giản, thuận tiện và nhanh chóng.",
    "Nếu SlideFiller hữu ích với bạn, sự ủng hộ của bạn sẽ góp phần duy trì dự án, hỗ trợ quá trình phát triển, sửa lỗi và bổ sung những tính năng mới.",
    "Mọi đóng góp, dù lớn hay nhỏ, đều đáng được trân trọng. Cảm ơn bạn đã đồng hành cùng SlideFiller! 💙",
  ],
  signature: "Mai Thành, tác giả của SlideFiller",
  heart: "Ủng hộ SlideFiller",
  credits: "Ghi công",
  roles: { creator: "Tác giả, nhà phát triển, UI/UX", logo: "Logo" },
};
