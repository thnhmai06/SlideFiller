---
title: Câu hỏi thường gặp
sidebar_position: 8
---

## Có cần PowerPoint hay Excel không? {#do-i-need-powerpoint-or-excel}

SlideFiller không cần Microsoft Office để chạy. Bạn cần một chương trình để làm file mẫu `.pptx`, và đó có thể là PowerPoint, LibreOffice hoặc Google Trang trình bày.

## File của tôi có bị tải lên mạng không? {#are-my-files-uploaded}

Không. Mọi việc diễn ra trên máy bạn. SlideFiller chỉ lên mạng để tải ảnh từ các link trong file dữ liệu, để tìm phiên bản mới trên GitHub, và để hiện ảnh của các tác giả trong **Giới thiệu**.

## Tạo được bao nhiêu slide? {#how-many-slides-can-i-make}

Một lượt chạy vài chục nghìn slide vẫn làm được. PowerPoint thì chậm đi khi mở file quá lớn, nên hãy chia dữ liệu ra nhiều trang tính để có nhiều file nhỏ hơn.

## Một hàng có tạo được nhiều slide không? {#can-one-row-make-several-slides}

Trong cùng một file trình chiếu thì không: mỗi hàng là một slide.

Nếu mỗi người cần hai slide khác nhau, hãy thêm hai slide mẫu vào lượt chạy và dùng cùng một file dữ liệu. Bạn nhận được hai file trình chiếu. Dùng [**Chép sang…**](features/new/template-slides.md#copy) để khỏi thiết lập hai lần.

## Có gộp nhiều trang tính vào một file trình chiếu được không? {#can-several-worksheets-go-into-one-presentation}

Không. Hãy gom các hàng vào một trang tính trước khi chạy, hoặc gộp các file trong PowerPoint sau khi chạy.

## Vì sao `{{{Họ tên}}}` vẫn còn trên slide? {#why-does-name-still-appear-on-my-slides}

Thường là do dấu ngoặc không khớp, hoặc chỗ điền nằm trong ghi chú. Xem [Khi dấu ngoặc vẫn còn trên slide](features/prepare/template.md#unreplaced-text).

## Vì sao hình xem trước khác với PowerPoint? {#why-does-a-preview-look-different-from-powerpoint}

SlideFiller tự vẽ hình, không dùng PowerPoint. Font mà máy bạn không có được thay bằng [font khác](features/settings.md#fallback-font), và một số thứ như SmartArt có thể không hiện. File trình chiếu được tạo không bị ảnh hưởng.

## Vì sao ảnh bị cắt sai chỗ? {#why-was-the-wrong-part-of-a-photo-cut-off}

Đổi [cách cắt](features/new/template-slide/pictures/crops/index.md) của khung ảnh đó. [Nhật ký của hàng](features/progress/log.md#lines-about-a-row) cho biết có tìm thấy khuôn mặt hay không.

## Có dừng giữa chừng rồi làm tiếp hôm sau được không? {#can-i-continue-tomorrow}

Được. Bấm **Tạm dừng**, hoặc chỉ cần đóng ứng dụng. Hôm sau mở lại và bấm **Tiếp tục** trong [Tiến độ](features/progress/controls.md). Đừng chuyển file dữ liệu và file mẫu đi chỗ khác trong lúc đó.

## Ứng dụng lưu dữ liệu ở đâu? {#where-does-the-app-keep-its-data}

Trong một thư mục bên cạnh ứng dụng. Xem [Nơi lưu dữ liệu](install.md#data). Bạn mở được thư mục này từ **Cài đặt > Chẩn đoán**.

## Cách báo lỗi {#bug-reports}

1. Mở **Cài đặt > Chẩn đoán** và bấm [**Xuất log**](features/settings.md#diagnostics).
2. Mở **Giới thiệu** và bấm **Báo lỗi**. Bạn cần có tài khoản GitHub.
3. Viết bạn đã làm gì, mong đợi điều gì, và điều gì đã xảy ra.
4. Đính kèm file log. Nếu được, đính kèm thêm một file mẫu và file dữ liệu nhỏ gây ra lỗi.

Báo lỗi được công khai, nên hãy bỏ dữ liệu cá nhân ra khỏi các file trước.
