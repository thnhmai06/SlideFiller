---
title: Bảng dòng dữ liệu
sidebar_position: 4
---

Mở một trang tính để thấy các hàng của nó. Mỗi hàng dữ liệu là một slide, nên bảng này cho biết từng slide đang ở đâu và có gì không ổn.

![Các hàng của một trang tính](/img/vi/rows.png)

## Các phần {#parts}

| Số | Phần | Cho biết hoặc dùng để |
|---|---|---|
| 1 | Số slide | Vị trí trong file trình chiếu |
| 2 | **Hàng …** | Hàng trong file dữ liệu. Bấm để mở nhật ký của hàng |
| 3 | Trạng thái | [Hàng đang ở bước nào](#stages) |
|   | Số cảnh báo | Có chỗ không đúng như thiết lập |
|   | **Đến hàng** | [Tới nhanh một hàng](#go-to-row) |

Phần không có số chỉ hiện khi cần đến.

Số hàng không tính hàng tên cột. Nếu tên cột nằm ở hàng 1 trong Excel thì *Hàng 1* ở đây là hàng 2 trong Excel.

Bảng chỉ có những hàng đã thành slide và những hàng đang được làm. Hàng chưa tới lượt không hiện.

## Trạng thái của hàng {#stages}

| Trạng thái | Ý nghĩa |
|---|---|
| **Đang chờ** | Sắp được làm |
| **Đang xử lý** | Đang chép slide và điền chữ |
| **Đang tải ảnh** | Đang tải ảnh từ mạng |
| **Đang chờ mạng** | Máy mất mạng. Việc tự tiếp tục khi có mạng lại |
| **Đang cắt ảnh** | Đang cắt ảnh cho vừa khung |
| **Đang lưu** | Slide đã xong, đang được ghi vào file |
| **Xong** | Slide đã nằm trong file trình chiếu |
| **Lỗi** | Có lỗi ở hàng này. Mở hàng để đọc lý do |

Nhiều hàng được làm cùng lúc, nên bạn có thể thấy vài hàng đang làm một lượt.

## Đến hàng {#go-to-row}

Ô này có khi trang tính có hơn 10 hàng. Gõ số hàng, bảng tự cuộn tới đó. Bên cạnh ô là khoảng số gõ được.

| Thông báo | Ý nghĩa |
|---|---|
| Hàng … chưa được tạo | Hàng này chưa tới lượt |
| Chỉ có hàng … đến … | Số nằm ngoài những hàng bạn đã chọn khi thiết lập |

Khi đang chạy, bảng tự cuộn theo hàng mới nhất. Cuộn lên để xem hàng cũ thì bảng đứng yên; cuộn xuống cuối để theo dõi tiếp.
