---
title: Log
---

Log cho biết điều gì đã xảy ra và vào lúc nào. Đây là nơi cần xem khi một slide không như ý. Lượt chạy, slide mẫu, file dữ liệu, trang tính và hàng đều có log riêng, ở cả **Tiến độ** lẫn **Kết quả**.

## Các cấp của log {#levels-of-the-log}

| Log của | Chứa gì |
|---|---|
| Lượt chạy | Lúc bắt đầu, tạm dừng, mất mạng, và tổng kết ở cuối |
| Slide mẫu | File mẫu có mở được không, dùng slide nào của file, và tổng kết khi mọi trang tính của mẫu đã xong |
| File dữ liệu | File có mở được hay không |
| Trang tính | Đọc được bao nhiêu hàng, cột và chỗ điền nào không khớp, presentation được lưu lúc nào, vì sao bị lỗi |
| Hàng | Từng bước: đã thử cột nào, tải và thử lại ra sao, cắt theo cách nào, và tổng kết ở cuối |

File mẫu hoặc file dữ liệu không mở được sẽ làm dừng mọi trang tính cần đến nó. Lý do chỉ được ghi một lần, trong log của slide mẫu hoặc file dữ liệu đó.

## Khung log {#log-box}

| Thành phần | Chức năng |
|---|---|
| **Nhấn để mở rộng** | Ban đầu khung chỉ hiện ba dòng cuối. Bấm để đọc hết |
| **Thu gọn** | Thu khung lại |
| Số cảnh báo, số lỗi | Tới dòng tiếp theo thuộc loại đó. <kbd>Shift</kbd>+bấm để đi ngược lại |
| **Sao chép log** | Sao chép mọi dòng. Nút này có khi khung đang mở rộng |
| **Tiếp tục lúc** … | Vạch ngang trong log. Phần phía trên xảy ra trước khi lượt chạy được tiếp tục |

Khi đang chạy, dòng mới tự hiện thêm.

## Cảnh báo {#warnings}

Cảnh báo nghĩa là kết quả khác với những gì bạn đã thiết lập: thiếu chữ, thiếu ảnh, hoặc phải dùng ảnh thay thế. Khi cột đầu trống mà cột thứ hai có chữ, slide vẫn đúng ý bạn nên không có cảnh báo. Log vẫn ghi cả hai bước.

## Các dòng về một hàng {#lines-about-a-row}

Mỗi dòng nói về một bước. `Text` là chỗ điền, `Image` là khung ảnh của file mẫu, kèm tên phía sau. Lý do và số liệu nằm trong ngoặc.

| Dòng | Ý nghĩa |
|---|---|
| Bắt đầu hàng 5 | |
| Text "Họ tên": lấy từ cột "Họ tên" | Chữ lấy từ cột nào |
| Text "SĐT": cột "SĐT" trống | Cột này không có gì ở hàng này |
| Text "SĐT": chuyển sang cột "Di động" | Tới lượt cột tiếp theo |
| Text "SĐT": để trống (mọi cột đều không có chữ: "SĐT", "Di động") | Cảnh báo: không cột nào có chữ |
| Text "Ghi chú": theo khối điều kiện của file mẫu | Ô trống, và file mẫu đã định sẵn nội dung cho trường hợp đó |
| Image "Ảnh": thử lại sau 2 giây (lần 2/5) | Tải không được nên thử lại |
| Image "Ảnh": dùng lại ảnh đã tải | Một hàng trước đó có cùng ảnh |
| Image "Ảnh": không thấy khuôn mặt | Cách cắt này không được, nên tới cách tiếp theo |
| Image "Ảnh": giữ ảnh của file mẫu (…) | Cảnh báo: không cột nào có ảnh dùng được |
| Đã xong hàng 5 (slide 5, 3/4 text, 1/1 image, 1 cảnh báo, 1.8 giây) | Slide đã xong. 3 trong 4 chỗ điền có chữ |

Trên mọi máy, thời gian được ghi theo ngày/tháng/năm kèm múi giờ, và số dùng dấu chấm thập phân.

Số hàng không tính hàng tên cột. Nếu tên cột nằm ở hàng đầu, hàng 1 ở đây là hàng 2 trong Excel.

## Cách chia sẻ log {#log-sharing}

Bấm **Sao chép log**. Log không chứa nội dung ô, kể cả link ảnh. Log có tên file, tên trang tính và tên cột của bạn, nên hãy đọc lại trước khi đăng ở đâu đó.

Ứng dụng có log riêng ở **Cài đặt > [Chẩn đoán](settings.md#diagnostics)**.
