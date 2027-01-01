---
title: Cây lượt chạy
sidebar_position: 2
---

Các lượt chạy được xếp thành nhiều cấp. Bấm vào một dòng để mở hoặc đóng nó.

| Cấp | Là gì | Bên trong có |
|---|---|---|
| Lượt chạy | Một lần bạn bấm **Chạy** | Nhật ký, các slide mẫu |
| Slide mẫu | Một slide của file mẫu | Nhật ký, các file dữ liệu |
| File dữ liệu | Một file Excel hoặc CSV | Nhật ký, các trang tính |
| Trang tính | Một file trình chiếu được tạo ra | Nhật ký, [các hàng](rows.md) |

Ở mỗi cấp, mỗi lúc chỉ mở một dòng.

## Các phần của một dòng {#parts}

![Một dòng lượt chạy](/img/vi/run-row.png)

| Số | Phần | Cho biết hoặc dùng để |
|---|---|---|
| 1 | Tay nắm ⠿ | Kéo để [đổi thứ tự](controls.md#order-and-priority) |
| 2 | Tên | Bấm để mở. Rê chuột để thấy đường dẫn, giờ tạo và vị trí lưu |
| 3 | Nút mở thư mục, mở file | [Mở file và thư mục](#files) |
| 4 | Trạng thái | [Đang chạy, đang chờ…](#status) |
| 5 | Số slide và thanh tiến độ | Đã làm bao nhiêu trên tổng số. Dấu `?` nghĩa là chưa đếm xong số hàng |
| 6 | Các nút điều khiển | [Tạm dừng, tiếp tục, dừng](controls.md) |
|   | Số cảnh báo | [Tới từng cảnh báo](#warnings) |

Phần không có số chỉ hiện khi cần đến.

Lượt chạy mới tạo hoặc vừa xong có một chấm cạnh tên, và chấm mất khi bạn mở nó ra.

## Trạng thái {#status}

| Trạng thái | Ý nghĩa |
|---|---|
| **Đang chạy** | Đang tạo slide |
| **Đang chờ** | Chờ tới lượt. Trang tính tự chạy, bạn không cần làm gì |
| **Tạm dừng** | Chờ bạn bấm **Tiếp tục** |
| **Xong** | Đã tạo đủ slide |
| **Lỗi** | Bị dừng vì một sự cố. Sửa xong thì bấm **Tiếp tục** được |
| **Đã dừng** | Bạn đã dừng. Không tiếp tục được nữa |

Trạng thái của lượt chạy, slide mẫu và file dữ liệu được tính từ các trang tính bên trong: còn một trang tính đang chạy thì cả lượt chạy là *Đang chạy*.

Trong lúc ứng dụng thực hiện lệnh của bạn, trạng thái là *Đang tạm dừng…*, *Đang dừng…* hoặc *Đang xóa…*.

### Khi có lỗi {#errors}

Một trang tính bị lỗi không làm dừng các trang tính khác. Bấm vào chữ **Lỗi**, hoặc dấu đỏ cạnh trạng thái, để tới trang tính đó. Bấm vào trang tính để mở; khung màu đỏ bên trong cho biết lý do và cách xử lý.

Sửa xong nguyên nhân, bấm **Tiếp tục** ở trang tính. Các slide đã tạo vẫn còn, và việc chạy tiếp từ slide kế tiếp.

## Cảnh báo {#warnings}

Cảnh báo cho biết có slide không được đúng như bạn thiết lập, ví dụ thiếu ảnh. Lượt chạy vẫn tiếp tục.

Bấm vào con số để tới cảnh báo đầu tiên. Ứng dụng tự mở các cấp và hàng liên quan. Bấm tiếp để tới chỗ sau, giữ <kbd>Shift</kbd> khi bấm để quay lại.

## Mở file và thư mục {#files}

| Nút ở | Mở gì | Khi nào có |
|---|---|---|
| Lượt chạy | Vị trí lưu | Khi lượt chạy đã kết thúc |
| Slide mẫu | File mẫu, và thư mục chứa các file trình chiếu tạo từ nó | File mẫu luôn mở được. Thư mục có khi mọi trang tính bên trong đã kết thúc |
| File dữ liệu | Thư mục chứa các file trình chiếu tạo từ nó | Khi mọi trang tính bên trong đã kết thúc |
| Trang tính | File trình chiếu | Khi trang tính không đang chạy hay đang chờ, và đã có ít nhất một slide |
| Trang tính | Thư mục chứa file trình chiếu | Khi trang tính đã kết thúc |

Muốn xem thử kết quả giữa chừng, hãy tạm dừng trang tính rồi mở file trình chiếu. Nhớ đóng file trước khi tiếp tục.

Nếu thư mục hoặc file không còn ở chỗ cũ, ứng dụng ghi rõ dưới dòng đó. Với thư mục, ứng dụng mở thư mục gần nhất còn tồn tại.
