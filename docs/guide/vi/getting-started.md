---
title: Bắt đầu
sidebar_position: 3
---

Trong bài này, bạn tạo thẻ nhân sự cho bảy người thuộc hai nhóm. Kết quả là hai file trình chiếu, mỗi nhóm một file. Bài này mất khoảng mười phút.

Nếu chưa có ứng dụng, hãy [cài đặt ứng dụng](install.md) trước.

## 1. Tải file ví dụ {#1-sample-files}

Tải xuống hai file sau vào cùng một thư mục:

- [`NhanSu.xlsx`](pathname:///SlideFiller/samples/NhanSu.xlsx) là file dữ liệu. File có hai trang tính *Thiết kế* và *Hỗ trợ*, với các cột Họ tên, Chức vụ, Thành phố, Email và Ảnh.
- [`TheNhanSu.pptx`](pathname:///SlideFiller/samples/TheNhanSu.pptx) là file mẫu. Slide trong file có các **chỗ điền**, tức là những chỗ sẽ được thay bằng chữ: `{{{Họ tên}}}`, `{{{Chức vụ}}}`, `{{{Thành phố}}}`, `{{{Email}}}` và một ảnh tròn tên *Ảnh*.

Ảnh: [WOCinTech Chat](https://www.flickr.com/photos/wocintechchat/), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), đã cắt.

Mở ra xem hai file khớp với nhau thế nào, rồi đóng lại. Ảnh chân dung là link tới trang này nên máy cần có mạng.

## 2. Thêm file mẫu {#2-template}

Mở SlideFiller. Bạn đang ở thẻ **Tạo mới**.

![Thẻ Tạo mới khi chưa thêm gì](/img/vi/new-empty.png)

Bấm **Thêm file mẫu** và chọn `TheNhanSu.pptx`, hoặc kéo file vào cửa sổ. Tên file được lấy làm tên lượt chạy; bạn có thể gõ tên khác.

Ở **Vị trí lưu**, bấm **Chọn…** và chọn nơi lưu các file trình chiếu.

Slide mẫu giờ hiện năm bước. Bước 1, **Mẫu**, đã chọn sẵn slide duy nhất của file nên bạn không cần làm gì ở đó.

![Bước 1 với slide mẫu](/img/vi/step-1.png)

## 3. Thêm file dữ liệu {#3-workbook}

Mở bước 2, **Dữ liệu**, bấm **Thêm file dữ liệu** và chọn `NhanSu.xlsx`. Cả hai trang tính đã được chọn sẵn. Mỗi trang tính sẽ thành một file trình chiếu.

![Bước 2 với file dữ liệu và hai trang tính của nó](/img/vi/step-2.png)

## 4. Cho biết cột nào điền vào đâu {#4-columns-for-text-and-pictures}

Mở bước 3, **Thay thế Văn bản**. Mỗi chỗ điền của slide có một ô. Bấm vào cột cần điền vào đó: **+ Họ tên** dưới *Họ tên*, **+ Chức vụ** dưới *Chức vụ*, và tương tự với các ô còn lại.

![Bước 3 với cột của từng chỗ điền](/img/vi/step-3.png)

Mở bước 4, **Thay thế Hình ảnh**. Bấm vào ảnh tròn trên slide, rồi bấm **+ Ảnh** ở **Cột chứa ảnh**. Giữ nguyên phần **Cách cắt**: SlideFiller tự tìm khuôn mặt và cắt ảnh cho vừa khung tròn.

![Bước 4 với cột Ảnh đã chọn](/img/vi/step-4.png)

## 5. Kiểm tra và chạy {#5-final-check-and-run}

Bước 5, **Kết quả**, liệt kê những file bạn sắp có: `Thiết kế.pptx` với 4 slide và `Hỗ trợ.pptx` với 3 slide.

![Bước 5 với hai file trình chiếu](/img/vi/step-5.png)

Bấm **Chạy**. Ứng dụng chuyển sang **Tiến độ** để bạn theo dõi các slide đang được tạo.

![Một lượt chạy đang diễn ra](/img/vi/progress.png)

Khi xong, lượt chạy chuyển sang **Kết quả**. Mở thư mục từ đó, bạn sẽ thấy:

```text
TheNhanSu/
└── NhanSu/
    ├── Thiết kế.pptx
    └── Hỗ trợ.pptx
```

## Bước tiếp theo {#next-steps}

Mở một file trình chiếu và so với file dữ liệu: mỗi hàng là một slide. Sau đó thử với file của bạn:

- [File dữ liệu](features/prepare/data-file.md) nói rõ bảng dữ liệu cần trình bày thế nào.
- [File mẫu](features/prepare/template.md) chỉ cách biến một slide có sẵn thành mẫu.
- [Sử dụng](features/index.md) mô tả từng phần của ứng dụng.
