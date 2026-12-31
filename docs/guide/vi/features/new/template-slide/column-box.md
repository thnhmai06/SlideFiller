---
title: Ô chọn cột
sidebar_position: 6
---

**Ô chọn cột** là nơi bạn cho biết chữ hoặc ảnh được lấy từ cột nào của file dữ liệu. Mỗi chỗ điền ở [bước 3](texts.md) và mỗi khung ảnh ở [bước 4](pictures/source.md) có một ô như vậy.

![Ô chọn cột với hai cột đã chọn và các cột gợi ý bên dưới](/img/vi/column-box.png)

## Cách dùng {#how-to-use}

Cách nhanh nhất là bấm vào tên cột ở bên dưới ô, ví dụ **+ Họ tên**. Cột được thêm vào ô.

Nếu cột bạn cần không có ở đó:

1. Bấm vào ô. Danh sách mọi cột hiện ra.
2. Gõ vài chữ của tên cột. Không cần gõ dấu.
3. Bấm vào cột trong danh sách, hoặc nhấn <kbd>Enter</kbd> để lấy cột đang được tô sáng.

<video src="/SlideFiller/docs/vi/img/vi/columns.mp4" controls muted loop playsinline preload="metadata" aria-label="Thêm một cột, thêm cột dự phòng, kéo để đổi thứ tự rồi bỏ một cột"></video>

## Các phần {#parts}

| Số | Phần | Dùng để |
|---|---|---|
| 1 | Cột đã chọn | Con số là thứ tự ưu tiên. Bấm vào tên để đổi sang cột khác, bấm vào số để bỏ |
| 2 | Chỗ gõ | Gõ để tìm cột |
| 3 | Các cột gợi ý | Tối đa tám cột chưa dùng. Bấm để thêm |

Danh sách gồm cột của mọi trang tính bạn đã chọn ở [bước 2](data.md). Cột trùng tên với chỗ điền hoặc khung ảnh được xếp lên đầu.

## Nhiều cột trong một ô {#several-columns}

Thêm cột thứ hai khi bạn muốn có phương án dự phòng. Với mỗi hàng, SlideFiller xét lần lượt theo số thứ tự và dùng cột đầu tiên có nội dung dùng được. Các cột không được ghép lại với nhau.

Ví dụ, chỗ điền *Tên gọi* có hai cột: **1. Biệt danh**, **2. Họ tên**.

| Biệt danh | Họ tên | Trên slide |
|---|---|---|
| Hà | Nguyễn Thu Hà | Hà |
| *(trống)* | Trần Minh Đức | Trần Minh Đức |

Muốn ghép hai cột, ví dụ *Họ* và *Tên*, hãy đặt hai chỗ điền cạnh nhau trên slide: `{{{Họ}}} {{{Tên}}}`.

Nhiều cột cũng tiện khi các trang tính đặt tên khác nhau. Trang tính này có cột *SĐT*, trang tính kia có cột *Điện thoại*: thêm cả hai thì trang tính nào cũng điền được.

## Đổi thứ tự, đổi cột, bỏ cột {#changes}

| Muốn | Dùng chuột | Dùng bàn phím |
|---|---|---|
| Đổi thứ tự | Kéo cột sang chỗ mới | Chọn cột bằng <kbd>←</kbd> <kbd>→</kbd>, rồi <kbd>Alt</kbd>+<kbd>←</kbd> hoặc <kbd>Alt</kbd>+<kbd>→</kbd> |
| Đổi sang cột khác | Bấm vào tên cột rồi gõ | Chọn cột rồi nhấn <kbd>Enter</kbd> |
| Bỏ một cột | Bấm vào số của cột | Chọn cột rồi nhấn <kbd>Delete</kbd> |
| Bỏ nhiều cột | Kéo từ chỗ trống để chọn, rồi nhấn <kbd>Delete</kbd> | Giữ <kbd>Shift</kbd> khi nhấn mũi tên, rồi nhấn <kbd>Delete</kbd> |

## Phím tắt {#shortcuts}

Trên macOS, dùng <kbd>Cmd</kbd> thay cho <kbd>Ctrl</kbd>, trừ <kbd>Ctrl</kbd>+<kbd>Space</kbd>.

| Phím | Tác dụng |
|---|---|
| <kbd>Enter</kbd> hoặc <kbd>,</kbd> | Lấy cột đang được tô sáng trong danh sách |
| <kbd>Tab</kbd> | Lấy cột đang được tô sáng, nếu bạn đã gõ gì đó. Nếu chưa, sang ô tiếp theo |
| <kbd>↑</kbd> <kbd>↓</kbd> | Di chuyển trong danh sách |
| <kbd>Ctrl</kbd>+<kbd>Space</kbd> | Mở danh sách |
| <kbd>Esc</kbd> | Đóng danh sách, bỏ chọn, hoặc giữ tên cũ khi đang đổi cột |
| <kbd>←</kbd> <kbd>→</kbd> | Chọn cột bên cạnh |
| <kbd>Ctrl</kbd>+<kbd>←</kbd> <kbd>→</kbd> | Nhảy qua cả một cột |
| <kbd>Home</kbd> <kbd>End</kbd> | Về đầu hoặc cuối ô |
| <kbd>Ctrl</kbd>+<kbd>A</kbd> | Chọn tất cả các cột trong ô |
| <kbd>Backspace</kbd> | Chọn cột phía trước, nhấn lần nữa để bỏ |
| <kbd>Ctrl</kbd>+<kbd>Backspace</kbd> | Bỏ ngay cột phía trước |

Nút **Mẹo nhập** ở bước 3 và bước 4 mở bản tóm tắt các cách này ngay trong ứng dụng.

## Trường hợp đặc biệt {#special-cases}

- Tên cột bạn gõ phải có thật trong một trang tính đã chọn. Ứng dụng không nhận tên khác.
- Gõ đủ tên cột rồi bấm ra ngoài thì cột cũng được thêm.
- Chữ hoa và chữ thường của tên cột được coi như nhau.
- Khi mọi cột đã nằm trong ô, bạn không gõ thêm được nữa.

## Thông báo {#messages}

| Thông báo | Cách xử lý |
|---|---|
| Cột này đã được thêm | Mỗi cột chỉ thêm được một lần vào một ô |
| Không có trang tính nào đã chọn chứa cột này | Kiểm tra lại tên cột, hoặc chọn thêm trang tính ở [bước 2](data.md). Nếu cột đã nằm trong ô thì có thể nó vừa bị đổi tên trong file dữ liệu |
