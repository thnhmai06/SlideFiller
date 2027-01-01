/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: pages.js
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/* The addresses and what their heads say. The build writes it into the HTML; the router keeps it current. */

export const ORIGIN = "https://thnhmai06.github.io";

/* `path` is the English address. The Vietnamese one has vi/ in front: /SlideFiller/vi/download/. */
export const PAGES = {
  home: {
    path: "/SlideFiller/",
    vi: [
      "SlideFiller - Chỉ cần thiết kế, còn lại SlideFiller lo",
      "Tự động tạo bài thuyết trình hàng loạt từ mẫu. Mỗi hàng trong bảng tính thành một slide.",
    ],
    en: [
      "SlideFiller - Just design, SlideFiller does the rest",
      "Make presentations in bulk from a template. Every row of your spreadsheet becomes a slide.",
    ],
  },
  download: {
    path: "/SlideFiller/download/",
    vi: ["Tải xuống | SlideFiller", "Tải SlideFiller miễn phí cho Windows, macOS và Linux."],
    en: ["Download | SlideFiller", "Download SlideFiller for free, for Windows, macOS and Linux."],
  },
  about: {
    path: "/SlideFiller/about/",
    vi: ["Giới thiệu | SlideFiller", "Câu chuyện của SlideFiller, và cách ủng hộ, đóng góp cho dự án."],
    en: ["About | SlideFiller", "The story of SlideFiller, and how to support and contribute to the project."],
  },
  acknowledgements: {
    path: "/SlideFiller/acknowledgements/",
    vi: ["Lời cảm ơn | SlideFiller", "Các dự án mà SlideFiller sử dụng, kèm giấy phép của từng dự án."],
    en: ["Acknowledgements | SlideFiller", "The projects that SlideFiller is built on, with their licenses."],
  },
};

/** The address of the same page in the given language. */
export const localize = (path, en) => path.replace(/^\/SlideFiller\/(vi\/)?/, en ? "/SlideFiller/" : "/SlideFiller/vi/");

/** The page at an address of either language, or nothing. */
export const viewAt = (path) => Object.keys(PAGES).find((view) => PAGES[view].path === localize(path, true));
