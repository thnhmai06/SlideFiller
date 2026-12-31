---
title: 3. Thay thế Văn bản
sidebar_position: 3
---

Ở bước 3, **Thay thế Văn bản**, bạn cho biết mỗi [chỗ điền](../../prepare/template.md#text-placeholders) trên slide lấy chữ từ cột nào. Khi chạy, chỗ điền trên mỗi slide được thay bằng nội dung của hàng tương ứng.

Ví dụ: chỗ điền `{{{Họ tên}}}` lấy cột *Họ tên*. Slide của hàng đầu tiên hiện *Nguyễn Thu Hà*, slide tiếp theo hiện *Trần Minh Đức*.

![Bước 3 với cột của từng chỗ điền](/img/vi/step-3.png)

## Cách dùng {#how-to-use}

1. Tìm tên chỗ điền trong danh sách.
2. Bấm vào cột cần điền ở bên dưới ô, ví dụ **+ Họ tên**. Cột trùng tên với chỗ điền luôn đứng đầu.
3. Làm lại với các chỗ điền khác.

SlideFiller không tự gắn cột thay bạn, kể cả khi tên giống hệt nhau.

## Các phần {#parts}

| Số | Phần | Dùng để |
|---|---|---|
| 1 | Tên chỗ điền | Tên nằm giữa các dấu ngoặc trên slide mẫu |
| 2 | [Ô chọn cột](column-box.md) | Chọn một hoặc nhiều cột |
| 3 | **Tìm chỗ điền** | Thu gọn danh sách theo tên |
| 4 | **Mẹo nhập** | Mở bảng tóm tắt cách dùng ô chọn cột |

Slide có ghi chú chứa chỗ điền còn có thêm ô đánh dấu [**Thay cả trong ghi chú**](#notes).

Khi đóng bước này, dòng tiêu đề cho biết bao nhiêu chỗ điền đã có cột.

## Nội dung được điền như thế nào {#how-text-is-filled}

- Chữ có font, cỡ và màu của chữ đầu tiên trong tên chỗ điền.
- Số và ngày được điền theo định dạng của ô trong Excel. Xem [Ô văn bản](../../prepare/data-file.md#text-cells).
- Ô có nhiều dòng thì trên slide cũng xuống dòng.
- Khoảng trắng ở đầu và cuối ô bị bỏ.

**Khi ô trống**, SlideFiller thử cột tiếp theo trong ô chọn cột. Nếu không cột nào có chữ, chỗ điền biến mất. Dòng nào chỉ có chỗ điền đó thì cả dòng bị bỏ, các dòng dưới dồn lên, nên slide không có khoảng trống thừa.

Ví dụ: slide có ba dòng *Chức vụ*, *Điện thoại*, *Email*. Người không có số điện thoại chỉ còn hai dòng, *Email* nằm ngay dưới *Chức vụ*.

Ô có lỗi của Excel như `#N/A` được coi là trống.

## Thay cả trong ghi chú {#notes}

Ghi chú là phần chữ dành cho người thuyết trình, ở bên dưới slide trong PowerPoint. Ô đánh dấu này chỉ có khi ghi chú của slide mẫu chứa chỗ điền.

- **Không đánh dấu** (ban đầu): ghi chú được chép nguyên văn, còn cả dấu ngoặc.
- **Đánh dấu**: chỗ điền trong ghi chú cũng được thay. Những tên chỉ có trong ghi chú hiện ở nhóm **Trong ghi chú**.

## Trường hợp đặc biệt {#special-cases}

- **Chưa có mẫu.** Bước này ghi *Chọn mẫu ở bước 1 để thấy các chỗ điền*.
- **Slide không có chỗ điền.** Bước này ghi *Slide này không có chỗ điền*. Nếu bạn nghĩ là có, hãy xem [cách viết chỗ điền](../../prepare/template.md#text-placeholders).
- **Chỗ điền nằm trong bố cục (layout) hoặc slide master** không có trong danh sách và không được thay. Hãy chuyển nó ra chính slide đó.
- **Bạn đổi tên chỗ điền trong PowerPoint.** Xem [Quy tắc bị mất](lost-rules.md).

## Thông báo {#messages}

Các thông báo này là cảnh báo, không ngăn bạn chạy.

| Thông báo | Ý nghĩa và cách xử lý |
|---|---|
| Chưa gắn cột vào chỗ điền | Chỗ điền giữ nguyên trên mọi slide. Gắn một cột, hoặc xóa chỗ điền khỏi file mẫu |
| Không có trang tính nào đã chọn chứa cột đã gắn, chữ sẽ để trống | Cột bị đổi tên, hoặc trang tính có cột đó không được chọn ở [bước 2](data.md) |
| Slide mẫu không còn chỗ điền này, giá trị của cột sẽ không hiện ở đâu | Tên trên slide đã đổi. Xem [Quy tắc bị mất](lost-rules.md) |

## Sự cố liên quan {#related-problems}

- [Chữ bị để trống](../../../troubleshooting.md#texts-missing)
- [Chỗ điền giữ nguyên trên mọi slide](../../../troubleshooting.md#placeholder-unbound)
- [Dấu ngoặc vẫn còn trên slide đã tạo](../../prepare/template.md#unreplaced-text)
