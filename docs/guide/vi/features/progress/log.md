---
title: Nhật ký
sidebar_position: 5
---

**Nhật ký** (khung có tên **Log** trong ứng dụng) ghi lại điều gì đã xảy ra và vào lúc nào. Hãy xem ở đây khi một slide không như ý. Khung này có ở mọi cấp của cây lượt chạy, trong cả **Tiến độ** và **Kết quả**.

## Nên đọc nhật ký nào {#levels-of-the-log}

| Bạn muốn biết | Đọc nhật ký của |
|---|---|
| Vì sao slide này thiếu ảnh hoặc thiếu chữ | [Hàng](rows.md) đó |
| Vì sao trang tính bị lỗi, cột nào không khớp | Trang tính |
| Vì sao không mở được file dữ liệu | File dữ liệu |
| Vì sao không mở được file mẫu | Slide mẫu |
| Lượt chạy bắt đầu, tạm dừng, mất mạng lúc nào, và tổng kết | Lượt chạy |

File mẫu hoặc file dữ liệu không mở được làm dừng mọi trang tính cần đến nó. Lý do chỉ được ghi một lần, ở nhật ký của chính file đó.

## Các phần {#log-box}

![Khung nhật ký đang mở rộng](/img/vi/log.png)

| Số | Phần | Dùng để |
|---|---|---|
| 1 | **Sao chép log** | Sao chép mọi dòng. Nút này chỉ có khi khung đang mở rộng |
| 2 | **Thu gọn** | Thu khung về ba dòng cuối. Bấm vào khung để mở rộng lại. Nhật ký của một hàng không có nút này: bấm lại vào hàng để đóng |
| 3 | Các dòng | Giờ, rồi nội dung. Khi đang chạy, dòng mới tự hiện thêm |
|   | Số cảnh báo, số lỗi | Bấm để tới dòng tiếp theo thuộc loại đó. Giữ <kbd>Shift</kbd> khi bấm để quay lại |

Phần không có số chỉ hiện khi cần đến.

Vạch ngang **Tiếp tục lúc …** ngăn cách những lần chạy. Sau khi bạn tiếp tục một trang tính bị lỗi, các dòng của lần trước mờ đi và không được đếm nữa.

## Cảnh báo có nghĩa gì {#warnings}

Cảnh báo nghĩa là slide khác với những gì bạn đã thiết lập: thiếu chữ, thiếu ảnh, hoặc phải dùng ảnh thay thế.

Khi cột đầu trống mà cột thứ hai có chữ, slide vẫn đúng ý bạn nên không có cảnh báo. Nhật ký vẫn ghi cả hai bước.

## Các dòng về một hàng {#lines-about-a-row}

Mỗi dòng nói về một việc. `Text` là một chỗ điền, `Image` là một khung ảnh, phía sau là tên của nó. Lý do nằm trong ngoặc.

| Dòng | Ý nghĩa |
|---|---|
| Bắt đầu hàng 5 | |
| Text "Họ tên": lấy từ cột "Họ tên" | Chữ lấy từ cột này |
| Text "SĐT": cột "SĐT" trống | Ô của cột này không có gì |
| Text "SĐT": cột "SĐT" bị lỗi #N/A | Ô có lỗi của Excel. Ô này được coi như trống |
| Text "SĐT": chuyển sang cột "Di động" | Thử cột tiếp theo |
| Text "SĐT": để trống (mọi cột đều không có chữ: …) | Cảnh báo: không cột nào có chữ |
| Text "Ghi chú": theo khối điều kiện của file mẫu | Ô trống, và mẫu chỉ dùng ô này trong [đoạn hiện hoặc ẩn tùy theo ô](../prepare/template.md#conditional-text) |
| Image "Ảnh": đang tải từ cột "Ảnh" | |
| Image "Ảnh": đã tải xong (0.8 MB, 1.2 giây) | |
| Image "Ảnh": máy chủ báo lỗi 404 | Ảnh không có ở địa chỉ đó |
| Image "Ảnh": thử lại sau 2 giây (lần 2/5) | Tải không được nên thử lại |
| Image "Ảnh": không tải được từ cột "Ảnh" (…) | Ứng dụng thôi không thử link này nữa. Lý do nằm trong ngoặc, xem [Ảnh](../../troubleshooting.md#pictures) |
| Image "Ảnh": không dùng được cột "Ảnh" (…) | Thứ mà ô dẫn tới không dùng được, ví dụ vì đó không phải là ảnh |
| Image "Ảnh": đang chờ có mạng | Ảnh sẽ được tải khi có mạng lại |
| Image "Ảnh": đã tải trước từ cột "Ảnh" (55.9 KB, 0.6 giây) | Ảnh được tải trong lúc đang làm các hàng trước |
| Image "Ảnh": không tải được từ cột "Ảnh" (lỗi 404, đã thử khi tải trước) | Như trên, nhưng link bị lỗi |
| Image "Ảnh": dùng lại ảnh đã tải | Một hàng khác, hoặc lần chạy trước, có cùng link |
| Image "Ảnh": đã cắt … | Cách cắt đã dùng. Không có dòng này nếu ảnh đã vừa khung |
| Image "Ảnh": không thấy khuôn mặt | Cách cắt này không được, nên chuyển sang cách tiếp theo |
| Image "Ảnh": chuyển sang cắt … | Thử cách cắt tiếp theo |
| Image "Ảnh": không cắt được … (nhận diện khuôn mặt bị lỗi) | Nhận diện khuôn mặt không dùng được, nên chuyển sang cách cắt tiếp theo |
| Image "Ảnh": không cắt được … (ứng dụng gặp lỗi) | Lỗi của SlideFiller. Hãy [báo lỗi](../../faq.md#bug-reports) |
| Image "Ảnh": dùng ảnh thay thế (…) | Cảnh báo: không cột nào có ảnh dùng được |
| Image "Ảnh": giữ ảnh của file mẫu (…) | Cảnh báo: không cột nào có ảnh dùng được, và không có ảnh thay thế |
| Đã xong hàng 5 (slide 5, 3/4 text, 1/1 image, 1 cảnh báo, 1.8 giây) | Slide đã xong. 3 trong 4 chỗ điền có chữ |

## Các dòng về một trang tính {#lines-about-a-worksheet}

| Dòng | Ý nghĩa |
|---|---|
| Đang chờ tới lượt | Các trang tính khác đang được làm |
| Đã đọc 54 hàng | |
| Số hàng đổi từ 54 thành 60 | Sau khi tiếp tục: file dữ liệu đã được thêm hoặc bớt hàng |
| Text "Tên": dùng cột "Họ tên" (trang tính không có cột "Họ và tên") | Một cột đã gắn khác thay cho cột bị thiếu |
| Không dùng được nhận diện khuôn mặt (không mở được file model), các ảnh sẽ dùng kiểu cắt tiếp theo | Cảnh báo, một lần cho mỗi trang tính. Hãy [báo lỗi](../../faq.md#bug-reports) |
| Thay file cũ "Thiết kế.pptx" | File cũ ở vị trí lưu đã bị ghi đè |
| Đã lưu 20/54 slide | Lưu định kỳ. Những slide này không mất nếu máy tắt |
| Đã có 20 slide, Làm tiếp từ slide 21 | Sau khi tiếp tục |
| Không thấy các slide đã làm, Làm lại từ slide 1 | File trình chiếu đã bị xóa hoặc chuyển đi trong lúc tạm dừng |
| Đã lưu "Thiết kế.pptx" (54 slide) | File trình chiếu đã hoàn tất |

## Gửi nhật ký cho người khác {#log-sharing}

Bấm **Sao chép log** rồi dán vào nơi cần gửi. Nhật ký không chứa nội dung ô, kể cả link ảnh. Nhật ký có tên file, tên trang tính và tên cột của bạn, nên hãy đọc lại trước khi đăng ở nơi công khai.

Muốn gửi mọi nhật ký trong một file, dùng **Xuất log** trong [Cài đặt > Chẩn đoán](../settings.md#diagnostics).
