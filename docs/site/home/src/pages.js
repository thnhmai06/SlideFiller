/* The three addresses and what their heads say. The build writes it into the HTML; the router keeps it current. */

export const ORIGIN = "https://thnhmai06.github.io";

export const PAGES = {
  home: {
    path: "/SlideFiller/",
    vi: [
      "SlideFiller - Tự động tạo bài thuyết trình hàng loạt từ mẫu",
      "Tự động tạo bài thuyết trình hàng loạt từ mẫu. Mỗi hàng trong bảng tính thành một slide.",
    ],
    en: [
      "SlideFiller - Make presentations in bulk from a template",
      "Make presentations in bulk from a template. Every row of your spreadsheet becomes a slide.",
    ],
  },
  download: {
    path: "/SlideFiller/download/",
    vi: ["Tải về | SlideFiller", "Tải SlideFiller miễn phí cho Windows, macOS và Linux."],
    en: ["Download | SlideFiller", "Download SlideFiller for free, for Windows, macOS and Linux."],
  },
  about: {
    path: "/SlideFiller/about/",
    vi: ["Giới thiệu | SlideFiller", "Câu chuyện của SlideFiller, và cách ủng hộ, đóng góp cho dự án."],
    en: ["About | SlideFiller", "The story of SlideFiller, and how to support and contribute to the project."],
  },
};
