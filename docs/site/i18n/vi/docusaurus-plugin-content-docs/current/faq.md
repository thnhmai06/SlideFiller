---
title: Câu hỏi thường gặp
---

## Có cần PowerPoint hay Excel không? {#do-i-need-powerpoint-or-excel}

Không. Bạn cần một chương trình sửa được file `.pptx` để làm mẫu, và đó có thể là chương trình khác PowerPoint.

## File của tôi có bị tải lên mạng không? {#are-my-files-uploaded}

Không. Mọi việc diễn ra trên máy bạn. SlideFiller chỉ kết nối tới địa chỉ của các ảnh trong workbook và tới GitHub để cập nhật.

## Tạo được bao nhiêu slide? {#how-many-slides-can-i-make}

Một lượt chạy vài chục nghìn slide vẫn chạy được. Bản thân PowerPoint chậm đi khi file quá lớn, nên hãy cân nhắc chia dữ liệu ra nhiều worksheet.

## Một hàng có tạo được nhiều slide không? {#can-one-row-make-several-slides}

Trong cùng một presentation thì không, vì mỗi hàng tạo một slide. Nếu cần hai slide khác nhau cho mỗi hàng, hãy thêm cả hai slide mẫu vào lượt chạy và chọn cùng một workbook. Mỗi slide mẫu cho ra một presentation. Dùng **Chép sang…** để khỏi thiết lập hai lần.

## Có gộp nhiều worksheet vào một presentation được không? {#can-several-worksheets-go-into-one-presentation}

Không, mỗi worksheet thành một file riêng. Hãy gom các hàng vào một worksheet, hoặc gộp file trong PowerPoint.

## Vì sao `{{{Họ tên}}}` vẫn còn trên slide? {#why-does-name-still-appear-on-my-slides}

Dấu ngoặc trong hộp văn bản đó không khớp nhau, hoặc placeholder nằm trong ghi chú mà **Thay cả trong ghi chú** đang tắt. Xem [Văn bản không được thay](prepare-template.md#unreplaced-text).

## Vì sao hình xem trước khác với PowerPoint? {#why-does-a-preview-look-different-from-powerpoint}

Ứng dụng tự vẽ hình xem trước, không cần PowerPoint, nên chỗ xuống dòng, chữ được thu nhỏ và một số ảnh (EMF, WMF) có thể trông khác. Font máy bạn không có sẽ được thay bằng font khác. Mở presentation để thấy đúng hình thật.

## Vì sao ảnh bị cắt sai chỗ? {#why-was-the-wrong-part-of-a-photo-cut-off}

Đổi [cách cắt](pictures.md#crops) của ảnh đó. Log của hàng cho biết khi nào không tìm thấy khuôn mặt.

## Ứng dụng lưu dữ liệu ở đâu? {#where-does-the-app-keep-its-data}

Trong một thư mục bên cạnh ứng dụng. **Cài đặt > Chẩn đoán** hiện và mở được thư mục này. Xem thêm [phần nói về thư mục dữ liệu](install.md#data).

## Cách báo lỗi {#bug-reports}

Mở **Giới thiệu** và bấm **Báo lỗi**. Viết bạn đã làm gì, mong đợi điều gì và điều gì đã xảy ra. [Log đã xuất](settings.md#diagnostics) sẽ giúp nhiều, và một mẫu cùng workbook nhỏ tái hiện được lỗi cũng vậy. Nếu lỗi về giao diện, hãy thêm ảnh chụp màn hình. Báo lỗi được công khai, nên hãy bỏ dữ liệu cá nhân trước.
