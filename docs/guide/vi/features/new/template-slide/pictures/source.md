---
title: Nguồn ảnh
sidebar_position: 2
---

**Nguồn ảnh** cho SlideFiller biết ảnh của mỗi hàng nằm ở đâu. Phần này hiện ra khi bạn đã [chọn một khung ảnh](picture-shape.md).

## Cách dùng {#how-to-use}

1. Bấm vào tên cột chứa ảnh ở bên dưới ô **Cột chứa ảnh**, ví dụ **+ Ảnh**.
2. Nếu có hàng không có ảnh, bấm **Chọn** ở **Ảnh thay thế** và chọn một ảnh trên máy, ví dụ hình bóng người màu xám.

Chỉ cần một trong hai là đủ. Chọn ảnh thay thế mà không gắn cột nào thì mọi slide đều dùng ảnh đó.

## Các phần {#parts}

| Phần | Dùng để |
|---|---|
| **Cột chứa ảnh** | Chọn những cột có link hoặc đường dẫn ảnh. Xem [Ô chọn cột](../column-box.md) |
| **Ảnh thay thế** | Ảnh dùng cho những hàng không lấy được ảnh nào. Gõ đường dẫn đầy đủ hoặc bấm **Chọn** |
| Nút thùng rác cạnh ảnh thay thế | Bỏ ảnh thay thế |
| **Xóa tất cả** | Xóa các cột và ảnh thay thế của khung này. Cách cắt được giữ lại |

## Cột chứa ảnh {#columns}

Thường thì một cột là đủ. Nếu gắn nhiều cột, SlideFiller thử lần lượt theo số thứ tự và dùng ảnh đầu tiên lấy được.

Ví dụ: bạn gắn *Ảnh mới* rồi đến *Ảnh cũ*. Với mỗi người, SlideFiller lấy *Ảnh mới*. Nếu ô đó trống, link bị hỏng hoặc link không phải là ảnh, SlideFiller lấy *Ảnh cũ*.

Ô phải chứa link hoặc đường dẫn, không phải ảnh chèn vào ô. Xem [Ô chứa ảnh](../../../prepare/data-file.md#picture-cells).

### Các cột được gợi ý {#suggestions}

Những cột có vẻ chứa ảnh được xếp lên đầu, để bạn khỏi phải tìm:

1. Cột trùng tên với khung ảnh.
2. Cột có tên chứa một trong các từ: *ảnh, hình, chân dung, chữ ký, biểu tượng, liên kết, đường dẫn*, hoặc tiếng Anh *photo, picture, image, img, pic, avatar, portrait, headshot, logo, icon, thumbnail, signature, link, url*.
3. Các cột còn lại.

Từ đó phải đứng riêng và có đủ dấu: *Ảnh nhân viên* được tính, còn *anh the* thì không. Đây chỉ là thứ tự gợi ý. Bạn chọn được mọi cột.

## Ảnh thay thế {#fallback}

Ảnh thay thế được dùng khi không cột nào cho ra ảnh: ô trống, link hỏng, ảnh quá lớn, hoặc không cách cắt nào dùng được. Ảnh này cũng được cắt theo [Cách cắt](crops/index.md) của khung.

| Khi hàng không có ảnh dùng được | Trên slide |
|---|---|
| Đã chọn ảnh thay thế | Ảnh thay thế |
| Chưa chọn | Ảnh có sẵn trên mẫu, không bị cắt |

Cả hai trường hợp đều có một [cảnh báo](../../../../troubleshooting.md#picture-missing) trong log của hàng, kể cả khi ô vốn để trống. Nhờ vậy bạn biết những ai còn thiếu ảnh.

Ảnh thay thế luôn là file trên máy bạn, và không cần bật **Cho phép đường dẫn ảnh trên máy**.

## Loại ảnh dùng được {#formats}

JPEG, PNG, WebP, TIFF, AVIF, BMP và HEIC (ảnh chụp bằng iPhone). SlideFiller xem nội dung file chứ không xem phần mở rộng, nên file bị đặt sai đuôi vẫn dùng được.

Riêng ô **Ảnh thay thế** thì xét theo phần mở rộng, và nhận `.png`, `.jpg`, `.jpeg`, `.bmp`, `.webp`, `.tif`, `.tiff`, `.heic` và `.heif`.

Ảnh động (GIF, WebP động) không dùng được. Hãy lưu lại thành PNG hoặc JPEG.

Ảnh tải về không được lớn hơn 50 MB. Bạn đổi được số này trong [Cài đặt](../../../../settings.md#downloads).

## Tải ảnh từ mạng {#downloads}

- **Một link dùng nhiều lần chỉ tải một lần** trong mỗi lượt chạy.
- **Link lỗi được thử lại** vài lần trước khi bị bỏ qua. Số lần nằm trong [Cài đặt](../../../../settings.md#retries). Link trả lời 404 (không có) hoặc 403 (không được xem) thì không thử lại, vì thử nữa cũng vậy.
- **Mất mạng giữa chừng** thì SlideFiller lưu các slide đã làm, chờ, rồi tự làm tiếp khi có mạng. Bạn không cần làm gì.

## Thông báo ở phần này {#messages}

| Thông báo | Cách xử lý |
|---|---|
| Không có trang tính nào đã chọn chứa cột đã gắn | Kiểm tra tên cột, hoặc chọn đúng trang tính ở [bước 2](../data.md) |
| Không tìm thấy ảnh thay thế của … | File đã bị di chuyển, đổi tên hoặc xóa. Bấm **Chọn** và chọn lại |
| Cột này đã được thêm | Cột bạn gõ đã có trong ô |
