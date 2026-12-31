---
title: Giao diện
sidebar_position: 4
---

Trang này nói về những thứ có ở mọi nơi trong ứng dụng: thanh trên cùng, cách đóng cửa sổ, thông báo và phím tắt. Từng thẻ có trang riêng trong [Chức năng](features/index.md).

![Cửa sổ chính của SlideFiller](/img/vi/interface.png)

## Các phần {#parts}

| Số | Phần | Dùng để |
|---|---|---|
| 1 | [**Tạo mới**](features/new/index.md) | Thiết lập một lượt chạy |
| 2 | [**Tiến độ**](features/progress/index.md) | Theo dõi lượt chạy chưa xong. Con số là số lượt chạy đó |
| 3 | [**Kết quả**](features/results.md) | Xem lại lượt chạy đã kết thúc. Có chấm khi có kết quả mới |
| 4 | Nút màu giao diện | Đổi lần lượt **Sáng**, **Tối**, **Hệ thống**. **Hệ thống** theo cài đặt của máy bạn |
| 5 | Nút tài liệu | Mở tài liệu này trong trình duyệt |
| 6 | Nút giới thiệu | Mở [Giới thiệu](features/about.md). Có chấm khi có bản cập nhật |
| 7 | Nút cài đặt | Mở [Cài đặt](features/settings.md) |

## Khi mở ứng dụng {#opening}

Ứng dụng mở ở **Tiến độ** nếu còn lượt chạy chưa xong, và ở **Tạo mới** nếu không. Bấm chuột hoặc nhấn phím bất kỳ để bỏ qua màn hình mở đầu.

Mở SlideFiller lần nữa khi nó đang chạy thì cửa sổ cũ hiện ra. Ứng dụng không chạy hai bản cùng lúc.

Nếu bạn thấy *SlideFiller không lưu được ở vị trí hiện tại*, hãy xem [phần này](troubleshooting.md#cannot-save-here).

## Đóng cửa sổ và thoát {#closing}

Ban đầu, đóng cửa sổ là thoát ứng dụng. Lượt chạy đang làm được tạm dừng, các slide đã xong được lưu. Lần sau mở lại, bạn bấm **Tiếp tục** trong **Tiến độ**.

Muốn lượt chạy vẫn tiếp tục khi đã đóng cửa sổ, bật **Đóng xuống khay** trong [Cài đặt](features/settings.md#appearance). Trên macOS, mục này là **Đóng xuống Dock**.

| Muốn | Windows, Linux | macOS |
|---|---|---|
| Mở lại cửa sổ | Bấm vào biểu tượng ở khay hệ thống, hoặc chọn **Hiện cửa sổ** trong menu của nó | Bấm vào biểu tượng trên Dock |
| Thoát hẳn | Chọn **Thoát** trong menu ở khay | Nhấn <kbd>Cmd</kbd>+<kbd>Q</kbd> |

**Khay hệ thống** là hàng biểu tượng nhỏ cạnh đồng hồ. Menu ở đó còn có các mục để tới thẳng từng thẻ, **Cài đặt** và **Giới thiệu**.

## Tiến độ khi cửa sổ đang ẩn {#title}

Khi đang chạy, tiêu đề cửa sổ cho biết số slide đã làm, ví dụ *120/540 (22%) - SlideFiller*. Biểu tượng trên thanh tác vụ hoặc Dock cũng có thanh tiến độ.

## Thông báo {#notifications}

Ứng dụng chỉ gửi thông báo khi bạn đang ở cửa sổ khác:

- Một lượt chạy đã hoàn thành, hoặc kết thúc có lỗi.
- Trang tính đầu tiên của một lượt chạy bị lỗi. Các trang tính khác vẫn chạy tiếp.
- Có phiên bản mới.
- Ứng dụng vẫn chạy ở khay hoặc Dock sau khi bạn đóng cửa sổ. Thông báo này chỉ hiện ở lần đóng đầu tiên.

Bấm vào thông báo để tới đúng lượt chạy hoặc trang tính. Nếu không thấy thông báo, hãy kiểm tra xem hệ điều hành có cho phép SlideFiller gửi không.

## Hộp thoại {#dialogs}

Đóng một hộp thoại bằng nút ×, phím <kbd>Esc</kbd>, hoặc bấm vào vùng tối bên ngoài. Với câu hỏi xác nhận, cả ba cách đều có nghĩa là *không*.

## Phím tắt {#keyboard-shortcuts}

Trên macOS, dùng <kbd>Cmd</kbd> thay cho <kbd>Ctrl</kbd>, và <kbd>Option</kbd> thay cho <kbd>Alt</kbd>.

| Phím | Việc | Ở đâu |
|---|---|---|
| <kbd>Ctrl</kbd>+<kbd>1</kbd>, <kbd>2</kbd>, <kbd>3</kbd> | Mở **Tạo mới**, **Tiến độ**, **Kết quả** | Mọi nơi |
| <kbd>Ctrl</kbd>+<kbd>,</kbd> | Mở **Cài đặt** | Mọi nơi |
| <kbd>Esc</kbd> | Đóng hộp thoại, xóa ô tìm kiếm, thoát chế độ chọn | Mọi nơi |
| <kbd>Ctrl</kbd>+<kbd>Enter</kbd> | [Bắt đầu chạy](features/new/run-bar.md#run-button) | Tạo mới |
| <kbd>Alt</kbd>+<kbd>↑</kbd>, <kbd>↓</kbd> | Dời một [cách cắt](features/new/template-slide/pictures/crops/index.md#changes) | Tạo mới |
| <kbd>Alt</kbd>+<kbd>↑</kbd>, <kbd>↓</kbd> | Dời một dòng trong [hàng đợi](features/progress/controls.md#order-and-priority) | Tiến độ |
| <kbd>Ctrl</kbd>+<kbd>A</kbd> | [Chọn mọi thứ đang hiện](features/progress/controls.md#several-at-once) | Tiến độ, Kết quả |
| <kbd>Shift</kbd>+bấm vào số cảnh báo, lỗi, vấn đề | Quay lại chỗ trước | Mọi nơi |

Ô chọn cột và cửa sổ Xem trước có phím tắt riêng: xem [Ô chọn cột](features/new/template-slide/column-box.md#shortcuts) và [Cửa sổ Xem trước](features/new/template-slide/template/preview.md#shortcuts).
