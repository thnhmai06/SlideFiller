---
title: 4. Thay thế Hình ảnh
sidebar_position: 4
---

Ở bước 4, **Thay thế Hình ảnh**, bạn chỉ cho SlideFiller biết ảnh nào trên slide mẫu cần thay, và lấy ảnh mới từ cột nào. Khi chạy, mỗi hàng dữ liệu cho ra một slide với ảnh của hàng đó.

Ví dụ: slide thẻ nhân viên có một ảnh tròn, file dữ liệu có cột *Ảnh* chứa link ảnh của từng người. Bạn gắn cột *Ảnh* vào ảnh tròn, và mỗi người có một thẻ với ảnh của mình.

![Bước 4 với khung ảnh đã chọn, nguồn ảnh và cách cắt](/img/vi/step-4.png)

## Cách dùng {#how-to-use}

1. Bấm vào ảnh cần thay trên slide. Phần thiết lập của ảnh đó hiện ra bên dưới.
2. Ở **Cột chứa ảnh**, bấm vào tên cột có link hoặc đường dẫn ảnh, ví dụ **+ Ảnh**.
3. Nếu muốn, chọn một **Ảnh thay thế** cho những hàng không có ảnh.
4. Xem lại **Cách cắt**. Thiết lập có sẵn hợp với phần lớn ảnh chân dung, nên bạn thường không cần đổi gì.
5. Làm lại các bước trên với những ảnh khác, nếu slide có nhiều ảnh.

Ảnh nào bạn không thiết lập thì giữ nguyên như trên mẫu.

## Các phần của bước này {#parts}

| Số | Phần | Dùng để |
|---|---|---|
| 1 | Hình slide mẫu | Bấm để [chọn khung ảnh](picture-shape.md) |
| 2 | **Khung ảnh** | Danh sách tên các khung ảnh trên slide, cũng bấm chọn được |
| 3 | **Nguồn ảnh** | Cho biết [ảnh lấy từ đâu](source.md): cột nào, và dùng ảnh nào khi không có |
| 4 | **Cách cắt** | Cho biết [giữ lại phần nào của ảnh](crops/index.md) khi ảnh không vừa khung |
|   | **Mẹo nhập** | Mở bảng tóm tắt cách dùng [ô chọn cột](../column-box.md) |

Khi bạn đóng bước này, dòng tiêu đề cho biết bao nhiêu khung ảnh đã được thiết lập, ví dụ *01 khung ảnh*.

## Trường hợp đặc biệt {#special-cases}

- **Chưa có mẫu.** Bước này ghi *Chọn mẫu ở bước 1 để chọn khung ảnh*. Quay lại [bước 1](../template/index.md) để chọn file mẫu và slide.
- **Slide không có khung ảnh nào.** Bước này ghi *Slide này không có khung ảnh*. Mở file mẫu trong PowerPoint, chèn một ảnh vào chỗ cần ảnh rồi lưu lại. Xem [Chuẩn bị file mẫu](../../../prepare/template.md#pictures).
- **Bạn sửa file mẫu và khung ảnh không còn nữa.** Thiết lập của khung đó được giữ lại để bạn chuyển sang khung khác. Xem [Quy tắc bị mất](../lost-rules.md).

## Chất lượng ảnh {#quality}

SlideFiller chỉ cắt ảnh, không thu nhỏ và không làm giảm chất lượng. Vì vậy một file trình chiếu có nhiều ảnh lớn có thể rất nặng.

Thông tin máy ảnh, thời gian và địa điểm chụp không được chép vào slide.

:::caution[Phần bị cắt có thể vẫn còn trong file]

Với phần lớn ảnh JPEG và PNG, SlideFiller cắt giống như PowerPoint: phần bị cắt chỉ được ẩn đi. Trong PowerPoint, bạn bấm **Crop** là thấy lại phần đó, hoặc dời ảnh cho vừa ý.

Nếu không muốn người nhận thấy phần bị cắt, hãy bấm vào ảnh trong PowerPoint, chọn **Compress Pictures**, đánh dấu **Delete cropped areas of pictures**, rồi mới gửi file.

:::

## Sự cố liên quan {#related-problems}

- [Slide giữ ảnh của file mẫu, hoặc dùng ảnh thay thế](../../../../troubleshooting.md#picture-missing)
- [Không truy cập được, hoặc lỗi 404](../../../../troubleshooting.md#picture-linkunreachable)
- [Không phải là ảnh](../../../../troubleshooting.md#picture-notapicture)
- [Không cắt được ảnh](../../../../troubleshooting.md#picture-cropfailed)
