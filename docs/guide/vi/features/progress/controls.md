---
title: Điều khiển
sidebar_position: 3
---

Bạn tạm dừng, tiếp tục, dừng và đổi thứ tự được ở mọi cấp: cả lượt chạy, một slide mẫu, một file dữ liệu hoặc một trang tính.

## Tạm dừng, tiếp tục và dừng {#pause-resume-and-stop}

| Nút | Điều xảy ra | Có hỏi lại không |
|---|---|---|
| **Tạm dừng** | Lưu các slide đã xong và đóng file. Tiếp tục lúc nào cũng được | Không |
| **Tiếp tục** | Làm tiếp sau slide cuối cùng đã lưu. Dùng được cả với trang tính bị lỗi | Không |
| **Dừng** | Lưu các slide đã xong rồi kết thúc hẳn. Không tiếp tục được nữa | Có |

Nút trên một dòng áp dụng cho mọi thứ bên trong dòng đó, kể cả trang tính đang bị ẩn vì tìm kiếm. Các nút ở phía trên, như **Tạm dừng tất cả** và **Dừng tất cả**, áp dụng cho mọi lượt chạy.

**Tạm dừng** và **Tiếp tục** dùng chung một chỗ. Chừng nào bên trong còn thứ tạm dừng được thì bạn thấy **Tạm dừng**. **Tiếp tục** hiện ra khi ở đó không còn gì đang chạy hoặc đang chờ.

Slide đang làm dở lúc bạn tạm dừng sẽ bị bỏ, và được làm lại từ đầu khi tiếp tục.

Vì vậy, khi một trang tính đang tạm dừng hoặc bị lỗi mà các trang tính khác đang chạy, dòng của lượt chạy và phía trên chỉ có **Tạm dừng**. Hãy bấm **Tiếp tục** ngay ở trang tính đó, hoặc [chọn nó](#several-at-once) rồi bấm **Tiếp tục (n)**.

Muốn bỏ hẳn một lượt chạy, hãy dừng nó, rồi [xóa trong Kết quả](../results.md#deletion). Lượt chạy kết thúc trong lúc bạn đang mở nó thì tạm ở lại **Tiến độ**, và khi đó các dòng của nó cũng có nút xóa.

## Thứ tự ưu tiên {#order-and-priority}

Danh sách là một hàng đợi: dòng ở trên được làm trước. Ban đầu, năm trang tính được làm cùng lúc. Bạn đổi được số này trong [Cài đặt](../settings.md#performance).

| Muốn | Làm |
|---|---|
| Dời một dòng | Kéo tay nắm ⠿. Nhấn <kbd>Esc</kbd> khi đang kéo để bỏ |
| Dời bằng bàn phím | Bấm vào tên rồi nhấn <kbd>Alt</kbd>+<kbd>↑</kbd> hoặc <kbd>Alt</kbd>+<kbd>↓</kbd> |
| Đưa lượt chạy lên đầu | Rê chuột vào phần bên trái của dòng rồi bấm **Lên trên cùng** |
| Đưa lượt chạy xuống cuối | Rê chuột vào phần bên phải của dòng rồi bấm **Xuống dưới cùng** |

Mỗi dòng chỉ dời được trong cấp của nó: trang tính trong file dữ liệu, file dữ liệu trong slide mẫu, slide mẫu trong lượt chạy.

Bạn đổi được thứ tự cả khi đang chạy. Nếu có trang tính khác được ưu tiên hơn, trang tính phải nhường chỗ lưu các slide đã xong, trở về *Đang chờ*, rồi tự làm tiếp khi tới lượt.

Ví dụ: bạn đang chạy 500 giấy mời thì sếp cần gấp 10 thẻ nhân viên. Tạo lượt chạy cho 10 thẻ, rồi bấm **Lên trên cùng** ở lượt chạy đó.

## Chọn nhiều mục cùng lúc {#several-at-once}

1. Bấm **Chọn** ở phía trên, hoặc nhấn <kbd>Ctrl</kbd>+<kbd>A</kbd> để chọn luôn mọi thứ đang hiện.
2. Đánh dấu các dòng. Đánh dấu một dòng là chọn cả những gì bên trong nó.
3. Bấm **Tạm dừng (n)**, **Tiếp tục (n)** hoặc **Dừng (n)**. Con số là số trang tính thực hiện được thao tác đó.
4. Bấm × hoặc nhấn <kbd>Esc</kbd> để thoát.

![Các nút khi đang chọn](/img/vi/progress-choose.png)

:::caution[Chưa đánh dấu gì thì nút vẫn áp dụng cho tất cả]

Khi bạn đã bấm **Chọn** nhưng chưa đánh dấu dòng nào, các nút vẫn là **Tạm dừng tất cả** và **Dừng tất cả**. Hãy đọc chữ trên nút trước khi bấm.

:::

Dòng đã đánh dấu rồi bị ẩn đi vì tìm kiếm vẫn được chọn.

## Sửa file trong lúc tạm dừng {#file-changes-during-a-pause}

Khi tạm dừng, bạn mở và sửa được các file của lượt chạy. Khi tiếp tục:

- Nội dung mới của file dữ liệu được dùng từ slide kế tiếp. Slide đã tạo không đổi.
- Những gì bạn sửa trong file trình chiếu vẫn còn.
- Nếu bạn đã xóa file trình chiếu, nó được làm lại từ slide đầu tiên.
- Nếu bạn đã sửa file mẫu, trang tính có thể báo [lỗi](../../troubleshooting.md#template-changed). Hãy khôi phục file cũ, hoặc tạo lượt chạy mới.

:::caution[Đừng thêm hay xóa hàng phía trên chỗ đang làm]

SlideFiller làm tiếp theo vị trí: xong 9 slide thì lấy hàng 10. Nếu bạn chèn một hàng ở phía trên, có một hàng sẽ xuất hiện hai lần. Nếu xóa một hàng, có một hàng sẽ bị sót. Hãy thêm hàng mới ở cuối.

:::

## Khi mất mạng {#network}

Nếu máy mất mạng khi đang tải ảnh, trang tính lưu các slide đã xong rồi chờ. Trạng thái của hàng là *Đang chờ mạng*. Có mạng lại thì việc tự tiếp tục.

## Khi ứng dụng bị tắt đột ngột {#crashes-and-power-cuts}

Mở lại SlideFiller. Lượt chạy vẫn ở **Tiến độ** và đang tạm dừng. Bấm **Tiếp tục** để làm tiếp.

- **Chỉ ứng dụng bị tắt**: không mất slide nào đã làm xong.
- **Mất điện hoặc máy bị treo**: có thể mất các slide làm sau lần lưu cuối, nhiều nhất khoảng năm phút. Những slide đó được làm lại.
