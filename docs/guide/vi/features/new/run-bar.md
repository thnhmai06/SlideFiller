---
title: Thanh chạy
sidebar_position: 4
---

**Thanh chạy** nằm ở cuối cửa sổ. Nó cho biết lượt chạy sẽ tạo ra bao nhiêu file, còn gì cần sửa, và có nút để bắt đầu.

![Thanh chạy khi còn vấn đề](/img/vi/run-problem.png)

![Thanh chạy khi đã sẵn sàng](/img/vi/run-ready.png)

## Các phần {#parts}

| Số | Phần | Dùng để |
|---|---|---|
| 1 | Tổng số | Số slide mẫu, số file trình chiếu và số slide sẽ được tạo |
| 2 | Số cảnh báo | [Tới từng chỗ nên xem lại](#warnings-and-problems) |
| 3 | Số vấn đề | [Tới từng chỗ phải sửa](#warnings-and-problems) |
| 4 | **Chạy** | [Bắt đầu lượt chạy](#run-button) |

## Tới chỗ có cảnh báo hoặc vấn đề {#warnings-and-problems}

Bấm vào con số để tới chỗ đầu tiên. Ứng dụng tự mở đúng slide mẫu và đúng bước. Bấm tiếp để tới chỗ sau, giữ <kbd>Shift</kbd> khi bấm để quay lại chỗ trước.

- **Vấn đề** phải sửa xong thì mới chạy được.
- **Cảnh báo** không ngăn bạn chạy, nhưng kết quả có thể không như ý.

## Bắt đầu chạy {#run-button}

Bấm **Chạy** hoặc nhấn <kbd>Ctrl</kbd>+<kbd>Enter</kbd> (<kbd>Cmd</kbd>+<kbd>Enter</kbd> trên macOS).

1. Ứng dụng đọc lại và kiểm tra các file lần cuối. Trong lúc đó bạn chỉ xem được, không sửa được.
2. Nếu ở vị trí lưu đã có file trùng tên, ứng dụng hỏi [có ghi đè không](#overwrite).
3. Lượt chạy bắt đầu, và ứng dụng chuyển sang [Tiến độ](../progress/index.md).
4. Thẻ **Tạo mới** được làm trống. Bạn chuẩn bị lượt tiếp theo được ngay, không cần chờ lượt này xong.

### Khi nút Chạy bị mờ {#run-disabled}

- Còn vấn đề chưa sửa.
- Ứng dụng đang đọc file.
- Chưa có file trình chiếu nào để tạo.

### Khi bấm Chạy mà không bắt đầu {#run-stops}

Có gì đó đã thay đổi từ lần kiểm tra trước, ví dụ một file vừa bị xóa. Số vấn đề trên thanh chạy cho biết điều đó; bấm vào số để tới chỗ cần sửa. Nếu có ô nhập sai, ứng dụng đưa bạn tới ô đó.

Nếu có lỗi khi gửi lượt chạy, một thông báo màu đỏ hiện dưới danh sách slide mẫu. Thiết lập vẫn còn, nên bạn thử lại được.

## Ghi đè file cũ {#overwrite}

Câu hỏi *Ghi đè … file trình chiếu đã có?* hiện ra khi vị trí lưu đã có file cùng tên.

- **Ghi đè**: file cũ mất ngay khi những slide đầu tiên của file mới được lưu. Không lấy lại được.
- **Hủy**: không có gì xảy ra. Chọn [vị trí lưu](run-info.md#save-folder) khác nếu muốn giữ file cũ.
