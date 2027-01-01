/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: words.js
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/* The Vietnamese of every English text of the page, and patterns for the texts with numbers in them. */

export const WORDS = [
  [
    "The Replace Text step: the whole app window, with columns assigned to text placeholders brought forward",
    "Bước Thay thế Văn bản: cả cửa sổ ứng dụng, nổi bật phần gắn cột vào chỗ điền",
  ],
  [
    "The Replace Pictures step: the whole app window, with the template slide and its chosen picture shape brought forward",
    "Bước Thay thế Hình ảnh: cả cửa sổ ứng dụng, nổi bật slide mẫu với khung ảnh đã chọn",
  ],
  [
    "The Progress tab: the whole app window, with the run and its progress bars brought forward",
    "Tab Tiến độ: cả cửa sổ ứng dụng, nổi bật lượt chạy với các thanh tiến độ",
  ],
  ["Tabs of the app", "Các tab của ứng dụng"],
  [
    "Pictures come in all sizes. SlideFiller keeps their proportions and finds where to crop.",
    "Ảnh mỗi tấm một cỡ. SlideFiller giữ đúng tỉ lệ và tự chọn chỗ cắt.",
  ],
  ["Picture 1", "Ảnh 1"],
  ["Picture 2", "Ảnh 2"],
  ["Picture 3", "Ảnh 3"],
  ["Only the slides not saved yet are made again.", "Chỉ làm lại những slide chưa lưu."],
  ["The file being made is not damaged.", "File đang làm không bị hỏng."],
  ["No picture is skipped because of it.", "Không bỏ ảnh nào vì mất mạng."],
  ["Open the app again", "Mở lại ứng dụng"],
  ["Turn the computer on", "Bật máy lại"],
  ["Connect again", "Nối mạng lại"],
  ["The app closed", "Ứng dụng đã tắt"],
  ["Power went out", "Mất điện"],
  ["The app closes suddenly", "Ứng dụng tắt đột ngột"],
  ["The app closes", "Ứng dụng tắt"],
  ["Main", "Chính"],
  ["SlideFiller, home", "SlideFiller, trang chủ"],
  ["One step back", "Lùi một bước"],
  ["One step forward", "Tới một bước"],
  ["Timeline of the example", "Dòng thời gian của ví dụ"],
  ["A smiling person at the door of a meeting room", "Một người đứng bên cửa phòng họp, đang cười"],
  ["By hand: the picture is stretched", "Làm thủ công: ảnh bị kéo méo"],
  ["By hand: the picture is cut to its middle", "Làm thủ công: ảnh cắt lấy phần giữa"],
  ["SlideFiller: the picture is aligned to the face", "SlideFiller: ảnh căn theo khuôn mặt"],
  ["Slides being made", "Các slide đang được tạo"],
  ["SlideFiller at work", "SlideFiller đang chạy"],
  ["Support SlideFiller", "Ủng hộ SlideFiller"],
  ["Unzip the file into a folder of its own.", "Giải nén file .zip vào một thư mục riêng của bạn."],
  ["Open SlideFiller.", "Mở SlideFiller."],
  [
    'If "Windows protected your PC" appears, choose More info, then Run anyway.',
    'Nếu hiện "Windows protected your PC", chọn More info rồi Run anyway.',
  ],
  [
    "Unzip it, then use Finder to move SlideFiller to Applications.",
    "Giải nén, rồi dùng Finder chuyển SlideFiller vào Applications.",
  ],
  [
    "If macOS says that the app is damaged, run this command once in Terminal:",
    "Nếu macOS báo ứng dụng bị hỏng, chạy lệnh này một lần trong Terminal:",
  ],
  ["Install", "Cài đặt"],
  ["Runs on", "Chạy trên"],
  ["The speed here is for illustration only", "Tốc độ ở đây chỉ để minh hoạ"],
  ["Press a case to try it:", "Bấm một tình huống để thử:"],
  ["Every row of your spreadsheet becomes a slide.", "Mỗi hàng trong bảng tính thành một slide."],
  [
    "Pictures can come from share links, picture links and files on your computer.",
    "Ảnh lấy được từ link chia sẻ, link ảnh và file trên máy.",
  ],
  ["The people and data on this page are examples.", "Người và dữ liệu trong trang chỉ là ví dụ."],
  ["Edit the data", "Sửa dữ liệu"],
  ["Edit the template slide", "Sửa slide mẫu"],
  ["Result slide", "Slide kết quả"],
  ["(opens a new tab)", "(mở tab mới)"],
  ["Start over", "Chạy lại từ đầu"],
  ["Running", "Đang chạy"],
  ["Open the app, press Continue", "Mở lại ứng dụng, bấm Tiếp tục"],
  ["Carries on from the saved slides", "Chạy tiếp từ slide đã lưu"],
  ["The computer turns off", "Máy tắt"],
  ["Turn it on, open the app, press Continue", "Bật máy, mở ứng dụng, bấm Tiếp tục"],
  ["No network, the app waits", "Mất mạng, ứng dụng chờ"],
  ["The network is back", "Có mạng lại"],
  ["Carries on by itself", "Tự chạy tiếp"],
  ["Download", "Tải xuống"],
  ["About", "Giới thiệu"],
  ["Make presentations in bulk from a template", "Tự động tạo bài thuyết trình hàng loạt từ mẫu"],
  ["Download for free", "Tải xuống miễn phí"],
  ["See an example", "Xem ví dụ"],
  ["Your spreadsheet", "Bảng tính của bạn"],
  ["Run again", "Chạy lại"],
  ["You design, SlideFiller does the rest", "Bạn thiết kế, SlideFiller làm phần còn lại"],
  ["Design the template", "Thiết kế mẫu"],
  ["Provide the data", "Cung cấp dữ liệu"],
  ["Set up the run", "Cấu hình lượt chạy"],
  ["won", "đạt"],
  ["in the contest", "cuộc thi"],
  ["Congratulations", "Chúc mừng"],
  ["Template slide", "Slide mẫu"],
  ["Text", "Chữ"],
  ["Pictures fit their frame by themselves", "Ảnh tự căn vào đúng khung"],
  ["Original picture", "Ảnh gốc"],
  ["Frame on the slide", "Khung trên slide"],
  ["Wide", "Ngang"],
  ["Round", "Tròn"],
  ["Tall", "Dọc"],
  ["By SlideFiller", "SlideFiller làm"],
  ["Stretched to fit the frame", "Kéo ảnh cho vừa khung"],
  ["Wrong proportions, a distorted person", "Sai tỉ lệ, người bị méo"],
  ["Cut to the middle", "Cắt lấy phần giữa"],
  ["Right proportions, but the head is gone", "Đúng tỉ lệ, nhưng mất đầu"],
  ["Aligned to the face", "Căn theo khuôn mặt"],
  ["Right proportions, right place, automatic for every picture", "Đúng tỉ lệ, đúng vị trí, tự động cho mọi ảnh"],
  ["By face", "Theo khuôn mặt"],
  [
    "The whole face, between the eyes, one eye, the nose, the mouth or a corner of the mouth.",
    "Cả khuôn mặt, giữa hai mắt, một mắt, mũi, miệng hoặc khóe miệng.",
  ],
  ["By picture ratio", "Theo tỉ lệ ảnh"],
  [
    "The middle or any other point of the picture, put where you choose in the frame.",
    "Chính giữa hay bất kỳ điểm nào của ảnh, đặt vào chỗ bạn chọn trong khung.",
  ],
  ["By what stands out", "Theo vùng đáng chú ý"],
  [
    "Finds the part that draws the eye or has the most detail. Good for products and landscapes.",
    "Tìm phần dễ thu hút mắt hoặc nhiều chi tiết, hợp với ảnh sản phẩm, phong cảnh.",
  ],
  ["Power cut", "Máy mất điện"],
  ["No network", "Mất mạng"],
  ["Free", "Miễn phí"],
  ["And open source", "Và mã nguồn mở"],
  ["See the source code", "Xem mã nguồn"],
  ["Support the project", "Ủng hộ dự án"],
  ["Download SlideFiller", "Tải SlideFiller"],
  ["Operating system", "Hệ điều hành"],
  ["Architecture", "Kiến trúc"],
  ["Windows 10 1903 and later", "Windows 10 1903 trở lên"],
  ["macOS 14 and later", "macOS 14 trở lên"],
  ["glibc 2.35 and later, WebKitGTK 4.1", "glibc 2.35 trở lên, WebKitGTK 4.1"],
  ["Channel", "Kênh"],
  ["Stable", "Ổn định"],
  ["Pre-release", "Thử nghiệm"],
  ["Finished versions, for everyday work.", "Phiên bản hoàn chỉnh, dùng cho công việc hằng ngày."],
  ["New features first. These versions are less tested.", "Có tính năng mới sớm hơn, nhưng ít được kiểm tra hơn."],
  [
    "No pre-release is newer now, so this is the stable version.",
    "Chưa có bản thử nghiệm mới hơn. Đây là bản ổn định.",
  ],
  ["GitHub did not answer. Choose a version there.", "GitHub không trả lời. Hãy chọn phiên bản ở đó."],
  ["See all versions on GitHub", "Xem mọi phiên bản trên GitHub"],
  [
    "The package is not signed yet, so your computer asks before opening it. Download only from this page or the project on GitHub.",
    "Gói chưa được ký số nên máy sẽ hỏi trước khi mở. Chỉ tải từ trang này hoặc GitHub của dự án.",
  ],
  ["Move the file to the folder where you want to keep the app.", "Chuyển file vào thư mục bạn muốn để ứng dụng."],
  ["Allow it to run:", "Cho phép chạy:"],
  ["Open the file.", "Mở file."],
  [
    "A tool that makes presentations in bulk from templates.",
    "Công cụ tự động tạo hàng loạt bài thuyết trình từ các mẫu.",
  ],
  ["The story of SlideFiller", "Câu chuyện của SlideFiller"],
  ["Author of SlideFiller", "Tác giả của SlideFiller"],
  [
    "At my school, every award ceremony and conference meant making a presentation, one slide for each person honoured, with their name, achievement and photo. Some events took thousands of slides.",
    "Ở trường học của mình, cứ đến lễ khen thưởng hay hội nghị là lại phải làm trình chiếu, mỗi người được vinh danh một slide với tên, thành tích và ảnh. Có đợt lên tới hàng nghìn slide.",
  ],
  [
    "By hand, that meant copying each name and placing each photo, slide after slide. A script had to be written again the next time, and one missing photo or a lost connection broke it.",
    "Làm tay thì phải chép tên, chèn ảnh cho từng slide. Viết script thì lần sau lại phải viết lại, mà chỉ thiếu một tấm ảnh hay mất mạng là hỏng.",
  ],
  [
    "Existing tools charged for large batches, and still lacked what I needed: downloading photos, cropping them, aligning them to the face.",
    "Công cụ có sẵn thì làm nhiều phải trả phí, mà vẫn thiếu thứ mình cần: tự tải ảnh, cắt ảnh, căn theo khuôn mặt.",
  ],
  [
    "So I made SlideFiller: you just design the slide, and the computer does the rest.",
    "Vậy nên mình đã tạo ra SlideFiller: bạn chỉ cần thiết kế slide, còn lại để máy lo.",
  ],
  [
    "Slides are filled automatically. Please review them before presenting.",
    "Slide do máy điền tự động, bạn nên xem lại trước khi trình chiếu.",
  ],
  ["Not for profit.", "Dự án phi lợi nhuận."],
  ["Support", "Ủng hộ"],
  [
    "is free and open-source software, built to make creating and filling presentations in bulk simple, convenient and fast.",
    "là phần mềm miễn phí và mã nguồn mở, được phát triển với mong muốn giúp việc tạo và điền nội dung hàng loạt vào các bài thuyết trình trở nên đơn giản, thuận tiện và nhanh chóng.",
  ],
  ["If", "Nếu"],
  [
    "helps you, your support keeps the project going: development, bug fixes and new features.",
    "hữu ích với bạn, sự ủng hộ của bạn sẽ góp phần duy trì dự án, hỗ trợ quá trình phát triển, sửa lỗi và bổ sung những tính năng mới.",
  ],
  [
    "Every contribution, big or small, is appreciated. Thank you for being with",
    "Mọi đóng góp, dù lớn hay nhỏ, đều đáng được trân trọng. Cảm ơn bạn đã đồng hành cùng",
  ],
  ["- Mai Thành, author of SlideFiller -", "- Mai Thành, tác giả của SlideFiller -"],
  ["Credits", "Ghi công"],
  ["Author, developer, UI/UX", "Tác giả, nhà phát triển, UI/UX"],
  ["Contribute", "Đóng góp"],
  ["Report a bug or suggest an idea", "Báo lỗi hoặc đề xuất"],
  ["Contribute code", "Đóng góp code"],
  ["Developer documentation", "Tài liệu cho nhà phát triển"],
  ["License", "Giấy phép"],
  ["Acknowledgements", "Lời cảm ơn"],
  [
    "SlideFiller is built on the work of these projects. Thank you to everyone who makes them.",
    "SlideFiller được làm nên nhờ các dự án dưới đây. Xin cảm ơn những người đã làm ra chúng.",
  ],
  ["Desktop app", "Ứng dụng trên máy tính"],
  ["Website", "Trang web"],
  ["Fonts, icons, photos and models", "Phông chữ, biểu tượng, ảnh và mô hình"],
  ["Development tools", "Công cụ phát triển"],
  ["Public domain", "Phạm vi công cộng"],
  ["Photos of WOCinTech Chat, cropped", "Ảnh của WOCinTech Chat, đã cắt"],
  [
    "Photo of a zebra by Yathin S Krishnappa, resized",
    "Ảnh ngựa vằn của Yathin S Krishnappa, đã đổi kích thước",
  ],
  ["Just design, SlideFiller does the rest.", "Chỉ cần thiết kế, còn lại SlideFiller lo."],
  ["By hand", "Làm thủ công"],
  ["Pause", "Tạm dừng"],
  ["Open the menu", "Mở menu"],
  ["Close the menu", "Đóng menu"],
  ["SlideFiller runs on a computer.", "SlideFiller chạy trên máy tính."],
  ["Send this page to your computer.", "Gửi trang này sang máy tính của bạn."],
  ["Share", "Chia sẻ"],
  ["Link copied.", "Đã chép link."],
  ["Could not copy the link. Copy it from the address bar.", "Không chép được link. Hãy chép từ thanh địa chỉ."],
  ["Paused", "Đã tạm dừng"],
  ["Continue", "Tiếp tục"],
  ["Right proportions, but it ignores where the face is", "Đúng tỉ lệ, nhưng không quan tâm mặt ở đâu"],
  [
    "Make it like any other slide. Where something changes, write it as {{{Full name}}}.",
    "Làm như một slide bình thường. Chỗ nào cần thay thì viết dạng {{{Họ tên}}}.",
  ],
  [
    "Choose your spreadsheet. Each row is a slide, each column a piece of information.",
    "Chọn file bảng tính của bạn. Mỗi hàng là một slide, mỗi cột là một thông tin.",
  ],
  ["Docs", "Tài liệu"],
  ["All you do is design.", "Bạn chỉ việc thiết kế."],
  ["Tell the app which column goes where.", "Cho ứng dụng biết cột nào điền vào chỗ nào."],
  ["Data", "Dữ liệu"],
  ["changes", "thay đổi"],
  [", formatting", ", định dạng"],
  ["stays", "giữ nguyên"],
  ["{{{Content}}}", "{{{Nội dung}}}"],
  ["{{{Style}}}", "{{{Kiểu chữ}}}"],
  [
    "Font, size and colour stay as designed. Change the data, and the formatting stays.",
    "Giữ nguyên font, cỡ và màu chữ như thiết kế. Đổi dữ liệu, định dạng vẫn giữ nguyên.",
  ],
  [
    "Works in Text Boxes, Shapes, Tables, SmartArt, Charts and Notes.",
    "Hỗ trợ Text Box, Shape, Table, SmartArt, Chart và Notes.",
  ],
  ["Try it with", "Thử ngay với"],
  ["Change the data or the template below.", "Thay đổi dữ liệu hoặc mẫu trình chiếu bên dưới."],
  ["Blank cell", "Ô trống"],
  ["Leave empty", "Để trống"],
  ["The braces are not closed", "Dấu ngoặc nhọn chưa khép"],
  [
    "SlideFiller is not for profit and open source on GitHub, under the Apache 2.0 license. Everyone can read it, change it and contribute.",
    "SlideFiller là dự án phi lợi nhuận, mã nguồn mở trên GitHub theo giấy phép Apache 2.0. Mọi người đều có thể xem, chỉnh sửa và đóng góp.",
  ],
  ["Crashes halfway, still carries on", "Sập giữa chừng, vẫn chạy tiếp"],
  ["The work goes on after an incident.", "Tiếp tục xử lý khi gặp sự cố."],
  ["Saved", "Đã lưu"],
  ["Unsaved", "Chưa lưu"],
  ["Play the film", "Phát video"],
  ["Pause the film", "Dừng video"],
  ["Make it small again", "Thu nhỏ"],
  ["Full screen", "Xem toàn màn hình"],
  ["Using SlideFiller, from a new run until it is complete", "Dùng SlideFiller từ lúc tạo mới tới khi chạy xong"],
  ["The slide of Emma Clarke", "Slide của Emma Clarke"],
  ["OUR TEAM", "ĐỘI NGŨ"],
  ["{{{Full name}}}", "{{{Họ tên}}}"],
  ["{{{Job title}}}", "{{{Chức vụ}}}"],
  ["{{{City}}}", "{{{Thành phố}}}"],
  ["Full name", "Họ tên"],
  ["Job title", "Chức vụ"],
  ["City", "Thành phố"],
  ["Photo", "Ảnh"],
  ["Designer", "Thiết kế"],
  ["Developer", "Lập trình"],
  ["Helpdesk", "Hỗ trợ"],
  ["Illustrator", "Minh hoạ"],
  ["HR", "Nhân sự"],
  ["Da Nang", "Đà Nẵng"],
  ["Hanoi", "Hà Nội"],
  ["Hue", "Huế"],
  ["Can Tho", "Cần Thơ"],
  ["Ho Chi Minh City", "TP. Hồ Chí Minh"],
  ["photo to follow", "sẽ gửi ảnh sau"],
  ["D:\\Photos\\sofia.jpg", "D:\\Anh\\sofia.jpg"],
  ["Staff.xlsx", "NhanSu.xlsx"],
  ["Template.pptx", "Mau.pptx"],
  ["Result.pptx", "KetQua.pptx"],
  ["Align to the face", "Căn theo mặt"],
  ["Run", "Chạy"],
  ["{{{Prize}}}", "{{{Giải}}}"],
  ["{{{Contest}}}", "{{{Cuộc thi}}}"],
  ["Prize", "Giải"],
  ["Contest", "Cuộc thi"],
  ["First Prize", "Giải Nhất"],
  ["Second Prize", "Giải Nhì"],
  ["Honourable Mention", "Giải Khuyến khích"],
  ["Young Design 2026", "Thiết kế trẻ 2026"],
  ["Summer of Code Camp", "Lập trình mùa hè"],
  ["Pictures of Home", "Ảnh đẹp quê hương"],
  ["Skills", "Kỹ năng"],
  ["Phone", "SĐT"],
  ["Drawing", "Vẽ"],
  ["Drawing, Photography", "Vẽ, Chụp ảnh"],
  ["Drawing, Photography, Film editing", "Vẽ, Chụp ảnh, Dựng phim"],
  ["Good at: {{{Skills}}}", "Giỏi về: {{{Kỹ năng}}}"],
  [
    "{{#Phone}}Call {{{Phone}}}{{/Phone}}{{^Phone}}No phone number{{/Phone}}",
    "{{#SĐT}}Gọi {{{SĐT}}}{{/SĐT}}{{^SĐT}}Chưa có số{{/SĐT}}",
  ],
];
/* Rules only word what the scripts write: the build needs the way back of every text of the markup. */
export const RULES = [
  ["^(.+) slides saved$", "Đã lưu $1 slide"],
  ["^Play row (\\d+)$", "Chạy hàng $1"],
  ["^Full name, row (\\d+)$", "Họ tên, hàng $1"],
  ["^Job title, row (\\d+)$", "Chức vụ, hàng $1"],
  ["^City, row (\\d+)$", "Thành phố, hàng $1"],
  ["^Theme: Light\\. Click to switch to Dark\\.$", "Giao diện: Sáng. Bấm để chuyển sang Tối."],
  ["^Theme: Dark\\. Click to switch to Light\\.$", "Giao diện: Tối. Bấm để chuyển sang Sáng."],
  ["^(.+) / (.+) slides$", "$1 / $2 slide"],
  ["^Saving: (.+)$", "Đang lưu: $1 slide"],
  ["^Unsaved: (.+)$", "Chưa lưu: $1 slide"],
  ["^The closing tag (.+) is missing$", "Thiếu thẻ đóng $1"],
  ["^The closing tag (.+) has no opening tag$", "Thẻ đóng $1 không có thẻ mở"],
  ["^Row (\\d+): an empty cell leaves its place empty$", "Hàng $1: ô trống, chỗ đó để trống"],
  ["^Done, (.+) slides$", "Xong $1 slide"],
  ["^Row (\\d+)$", "Hàng $1"],
  ["^Reading row (\\d+)$", "Đọc hàng $1"],
  ["^Slide from row (\\d+)$", "Slide từ hàng $1"],
  ["^Row (\\d+): filling in the name$", "Hàng $1: điền họ tên"],
  ["^Row (\\d+): filling in the job$", "Hàng $1: điền chức vụ"],
  ["^Row (\\d+): filling in the city$", "Hàng $1: điền thành phố"],
  ["^Row (\\d+): placing the photo, aligned to the face$", "Hàng $1: đặt ảnh, căn theo khuôn mặt"],
  ["^Row (.+): no picture, the shape of the template stays$", "Hàng $1: không có ảnh, giữ ảnh của mẫu"],
  ["^Download for (.+)$", "Tải cho $1"],
].map(([a, b]) => [new RegExp(a), b]);

/* Drawn elements make their own words, and [data-keep] is never translated. */
export const OWN = "script,.slide,.award,.seg b,.chip,[data-keep]";
export const ATTRS = ["alt", "aria-label", "title", "placeholder"];

/** One key for a text however its lines are broken. */
const flat = (s) => s.trim().replace(/\s+/g, " ");
const words = new Map(WORDS.map(([en, vi]) => [flat(en), vi]));
const back = new Map(WORDS.map(([en, vi]) => [flat(vi), flat(en)]));

/** The Vietnamese of a text, with the space around it kept, or nothing when it has none. */
export const vietnamese = (s) => {
  const x = flat(s);
  let y = words.get(x);
  if (!y)
    for (const [a, b] of RULES)
      if (a.test(x)) {
        y = x.replace(a, b);
        break;
      }
  return y && s.replace(s.trim(), () => y);
};

/** The English of a text that `vietnamese` has worded, or nothing. */
export const english = (s) => {
  const y = back.get(flat(s));
  return y && s.replace(s.trim(), () => y);
};
