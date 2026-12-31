---
title: Thay thế Văn bản
---

Ở bước 3, **Thay thế Văn bản**, bạn cho biết cột nào điền vào chỗ điền nào của slide.

![Bước 3 với cột của từng chỗ điền](/img/vi/step-3.png)

Bước này cần có mẫu. Khi đóng, dòng của nó cho biết bao nhiêu chỗ điền đã có cột.

## Ghi chú {#notes}

**Thay cả trong ghi chú** hiện ra khi ghi chú của slide có chỗ điền. Khi bật, các chỗ điền đó cũng được điền. Khi tắt, ghi chú được chép nguyên văn. Chỗ điền chỉ có trong ghi chú nằm ở mục **Trong ghi chú**.

## Danh sách chỗ điền {#list-of-placeholders}

Mỗi dòng có tên chỗ điền ở bên trái và ô chứa các cột của nó ở bên phải. Chỗ điền dùng ở nhiều chỗ chỉ có một dòng. **Tìm chỗ điền** thu gọn danh sách, và danh sách dài thì cuộn được.

## Cột của chỗ điền {#columns-of-a-placeholder}

Có hai cách thêm cột:

- Bấm vào tên cột bên dưới ô, ví dụ **+ Họ tên**.
- Gõ vào ô. Ứng dụng gợi ý những cột khớp; nhấn <kbd>Enter</kbd> để thêm.

Thường thì một cột là đủ. Nếu gắn nhiều cột, cột đầu tiên có nội dung sẽ được dùng, và các con số trong ô cho biết thứ tự. Ví dụ đặt *Biệt danh* trước *Họ tên*: ai có biệt danh thì hiện biệt danh, còn lại hiện họ tên.

| Thao tác trong ô | Chuột | Phím |
|---|---|---|
| Đổi thứ tự | Kéo cột | <kbd>Alt</kbd>+<kbd>←</kbd>, <kbd>→</kbd> |
| Bỏ một cột | Rê chuột vào cột rồi bấm × | <kbd>Delete</kbd> |
| Sửa tên cột | Bấm vào cột | <kbd>Enter</kbd> |
| Chọn nhiều cột | Kéo từ chỗ trống | <kbd>Shift</kbd>+<kbd>←</kbd>, <kbd>→</kbd> |
| Chọn tất cả | | <kbd>Ctrl</kbd>+<kbd>A</kbd> |

**Mẹo nhập** phía trên danh sách liệt kê đầy đủ.

## Nội dung trên slide {#text-on-the-slide}

| Trường hợp | Trên slide |
|---|---|
| Có cột chứa nội dung | Hiện nội dung đó |
| Mọi cột đã gắn đều trống ở hàng này | Để trống. Hàng này có một [cảnh báo](errors.md#texts-missing), trừ khi tên đó chỉ dùng trong [khối](prepare-template.md#placeholder-syntax) và slide không bị thiếu chỗ nào |
| Chưa gắn cột nào | Để trống, kèm một [cảnh báo](errors.md#placeholder-unbound) cho file đó |

Điều kiện, danh sách và trường của giá trị JSON được viết ngay trong mẫu. Xem [Cú pháp chỗ điền](prepare-template.md#placeholder-syntax).

## Thông báo về chỗ điền {#notices-about-a-placeholder}

| Thông báo | Cách xử lý |
|---|---|
| Chưa gắn cột vào chỗ điền | Thêm một cột, hoặc cứ để vậy nếu muốn chỗ đó trống |
| Không có trang tính nào đã chọn chứa cột đã gắn | Kiểm tra tên cột, hoặc chọn đúng trang tính ở bước 2. Nếu không, chữ sẽ để trống |
| Slide mẫu không còn chỗ điền này | Chỗ điền đã bị đổi tên hoặc xóa trong PowerPoint. Chọn cái mới ở **Chuyển sang chỗ điền khác…**, hoặc bấm **Bỏ quy tắc** |
