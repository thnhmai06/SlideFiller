---
title: Kết quả
---

Bước 5, **Kết quả**, liệt kê các file mà slide mẫu này sẽ cho ra. Ở đây không có gì để thiết lập; bạn xem lại trước khi chạy.

![Bước 5 với hai presentation](/img/vi/step-5.png)

## Dòng của một presentation {#line-of-a-presentation}

| Thành phần | Ý nghĩa |
|---|---|
| Biểu tượng | **Ổn**, **Cảnh báo** hoặc **Vấn đề** |
| Đường dẫn | Nơi file sẽ được lưu |
| **Từ trang tính** | Trang tính tạo ra file này. Bấm vào tên để xem nó ở bước 2 |
| Số slide | Mỗi hàng được lấy là một slide |
| Dòng chữ bên dưới | Điều chưa ổn và cách xử lý |

Trang tính không cho ra hàng nào thì không có trong danh sách.

## Cảnh báo và vấn đề {#list-of-files-and-checks}

SlideFiller kiểm tra file ngay khi bạn thiết lập.

- **Vấn đề** phải sửa xong mới chạy được.
- **Cảnh báo** không ngăn bạn chạy, nhưng kết quả có thể không như ý.

Ở bước này có thể gặp:

| Nội dung | Loại | Cách xử lý |
|---|---|---|
| Cần ít nhất 1 thiết lập Thay thế để tiếp tục | Vấn đề | Gắn một cột ở bước 3 hoặc 4 |
| Không thấy file dữ liệu | Vấn đề | Đưa file về chỗ cũ, hoặc bỏ file dữ liệu ở bước 2 |
| Không thấy file mẫu | Vấn đề | Đưa file về chỗ cũ, hoặc chọn mẫu khác ở bước 1 |
| File sẽ tạo trùng với file đầu vào | Vấn đề | Đổi vị trí lưu |
| Một lượt chạy đang chạy cũng ghi vào file này | Vấn đề | Chờ lượt chạy đó xong hoặc đổi vị trí lưu. Bấm vào liên kết để tới lượt chạy đó |
| Đường dẫn dài hơn 259 ký tự | Cảnh báo | PowerPoint trên Windows có thể không mở được file. Chọn vị trí lưu ngắn hơn |
| Đã có file này trong thư mục | Cảnh báo | Lượt chạy sẽ [thay thế nó](start.md#existing-files) |

[Lỗi và cảnh báo](errors.md) giải thích từng loại.
