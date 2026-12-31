---
title: Kết quả
sidebar_position: 4
---

Thẻ **Kết quả** giữ lại những lượt chạy đã kết thúc: đã xong, bị lỗi hoặc đã dừng. Ở đây bạn mở file trình chiếu, tìm hiểu vì sao có cảnh báo, chạy tiếp phần bị lỗi, và xóa những gì không cần nữa.

![Thẻ Kết quả](/img/vi/results.png)

## Các phần {#parts}

| Số | Phần | Dùng để |
|---|---|---|
| 1 | [Tìm kiếm và bộ lọc](progress/search.md) | Giống như trong **Tiến độ** |
| 2 | **Chọn** | [Chọn nhiều mục cùng lúc](progress/controls.md#several-at-once) |
| 3 | **Xóa tất cả** | [Xóa các lượt chạy khỏi danh sách](#deletion) |
| 4 | Nhóm theo ngày | Hôm nay, hôm qua, tuần trước… Lượt chạy mới kết thúc đứng đầu |
| 5 | [Cây lượt chạy](progress/tree.md) | Mở từng cấp như trong **Tiến độ**, với cùng các [hàng](progress/rows.md) và [nhật ký](progress/log.md) |
|   | **Tiếp tục tất cả** | [Chạy tiếp những trang tính bị lỗi](#resume). Chỉ có khi có lỗi |

Phần không có số chỉ hiện khi cần đến.

Chấm trên tên thẻ **Kết quả** cho biết có lượt chạy vừa kết thúc mà bạn chưa mở.

## Mở file trình chiếu {#opening-presentations}

1. Mở lượt chạy, slide mẫu và file dữ liệu.
2. Ở trang tính, bấm nút mở file trình chiếu.

Muốn xem tất cả file trong File Explorer hoặc Finder, bấm nút **Mở thư mục** trên dòng của lượt chạy.

Nếu bạn đã chuyển hoặc xóa file, ứng dụng báo *Không thấy file trình chiếu …* khi bạn bấm. Lượt chạy vẫn nằm trong danh sách.

## Chạy tiếp phần bị lỗi {#resume}

1. Bấm vào chữ **Lỗi** để tới trang tính bị lỗi, rồi mở nó.
2. Đọc lý do và cách xử lý trong khung màu đỏ.
3. Sửa nguyên nhân, ví dụ đóng file đang mở trong PowerPoint.
4. Bấm **Tiếp tục**. Lượt chạy trở về **Tiến độ** và làm tiếp từ slide kế tiếp.

Trang tính đã dừng thì không tiếp tục được. Hãy tạo lượt chạy mới, và dùng [**Khoảng**](new/template-slide/data.md#row-selection) nếu chỉ muốn làm phần còn lại.

## Xóa khỏi Kết quả {#deletion}

Bấm **Xóa** trên một dòng, hoặc **Xóa tất cả** ở phía trên. Ứng dụng luôn hỏi lại.

| Bị xóa | Vẫn còn |
|---|---|
| Lượt chạy trong danh sách | Các file trình chiếu đã tạo |
| Nhật ký của nó | File dữ liệu và file mẫu |
| Mật khẩu file dữ liệu được lưu cùng nó | |

- Trang tính bị lỗi mà bị xóa thì không chạy tiếp được nữa.
- Khi trang tính cuối cùng của một lượt chạy bị xóa, cả lượt chạy biến mất.
- Tên của lượt chạy đã xóa dùng lại được.

Lượt chạy nằm trong danh sách cho tới khi bạn xóa. Chúng không tự mất theo thời gian.
