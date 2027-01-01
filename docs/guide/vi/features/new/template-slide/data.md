---
title: 2. Dữ liệu
sidebar_position: 2
---

Ở bước 2, **Dữ liệu**, bạn thêm file dữ liệu, rồi chọn trang tính nào và hàng nào sẽ thành slide. Mỗi trang tính được chọn tạo ra một file trình chiếu, mỗi hàng tạo ra một slide.

Cách trình bày file dữ liệu nằm ở trang [Chuẩn bị file dữ liệu](../../prepare/data-file.md).

![Bước 2 với một file dữ liệu, hai trang tính và phần xem trước](/img/vi/step-2.png)

## Cách dùng {#how-to-use}

1. Bấm **Thêm file dữ liệu** và chọn file, hoặc kéo file vào cửa sổ.
2. Bỏ đánh dấu những trang tính bạn không cần. Lúc đầu mọi trang tính đều được chọn.
3. Nếu chỉ cần một phần của danh sách, chọn **Khoảng** hoặc **Chia phần** ở trang tính đó.
4. Bấm **Xem trước** để chắc rằng đúng hàng và đúng cột.

## Các phần {#parts}

| Số | Phần | Dùng để |
|---|---|---|
| 1 | **Thêm file dữ liệu** | [Thêm một hoặc nhiều file](#workbooks) |
| 2 | **Đường dẫn file dữ liệu** | [Xem hoặc đổi file](#file-of-a-workbook) |
| 3 | **Chọn tất cả** và **Tìm trang tính** | [Chọn nhanh nhiều trang tính](#worksheet-choice) |
| 4 | Ô đánh dấu của trang tính | Lấy hoặc bỏ qua trang tính đó |
| 5 | **Nội dung cần lấy** | [Chọn hàng](#row-selection): **Tất cả**, **Khoảng** hoặc **Chia phần** |
| 6 | **Xem trước** | [Xem các hàng đầu tiên](#preview) sẽ được dùng |

Khi đóng bước này, dòng tiêu đề cho biết đã chọn bao nhiêu trang tính và lấy bao nhiêu hàng, ví dụ *02/03 trang tính · 54 hàng*.

## Thêm file dữ liệu {#workbooks}

Bấm **Thêm file dữ liệu**. Bạn chọn được nhiều file một lúc.

Nếu slide mẫu khác trong lượt chạy đã dùng file dữ liệu nào đó, nút này mở ra danh sách những file ấy để bạn chọn lại cho nhanh. Bấm **Chọn file khác…** ở cuối danh sách để tìm file khác trên máy.

Một file dữ liệu dùng được cho nhiều slide mẫu. Trang tính và hàng được chọn riêng ở từng slide mẫu, còn mật khẩu chỉ phải nhập một lần.

Khi có nhiều file:

- Bấm vào tên file để mở hoặc đóng. Mỗi lúc chỉ mở một file.
- Gõ vào **Tìm file dữ liệu** để thu gọn danh sách.
- Hai file trùng tên có thêm tên thư mục để bạn phân biệt.

Nút thùng rác bỏ file khỏi slide mẫu. File trên máy vẫn còn. Nếu bạn đã chọn trang tính hoặc hàng, ứng dụng hỏi lại trước khi bỏ.

### Đường dẫn file dữ liệu {#file-of-a-workbook}

| Phần | Dùng để |
|---|---|
| Ô đường dẫn | Gõ đường dẫn khác rồi nhấn <kbd>Enter</kbd>. Nhấn <kbd>Esc</kbd> để lấy lại đường dẫn cũ |
| **Mở file** | Mở file bằng Excel, hoặc bằng chương trình mở loại file đó trên máy bạn |
| **Mở thư mục** | Mở thư mục chứa file |
| **Thay đổi** | Chọn file khác thay cho file này |
| **Thử lại** | Đọc lại file. Nút này chỉ có khi không đọc được file |

Khi đổi sang file khác, phần chọn trang tính và hàng sẽ mất. Các cột đã gắn ở bước 3 và 4 vẫn còn.

### File dữ liệu có mật khẩu {#workbook-with-a-password}

Ứng dụng hỏi mật khẩu thay vì hiện các trang tính. Gõ mật khẩu rồi bấm **Mở khóa** hoặc nhấn <kbd>Enter</kbd>. Nút hình con mắt cho bạn thấy chữ vừa gõ. Nếu ứng dụng báo mất kết nối, hãy bấm **Mở khóa** lại: chữ đã gõ vẫn còn.

Nếu bạn đóng ứng dụng trước khi chạy, lần sau phải nhập lại mật khẩu.

:::caution[Mật khẩu được lưu cùng lượt chạy]

Khi lượt chạy bắt đầu, mật khẩu được lưu trong thư mục dữ liệu của ứng dụng, ở dạng đọc được. Ứng dụng cần nó để làm tiếp sau khi khởi động lại. Khi không cần nữa, hãy xóa lượt chạy khỏi [Kết quả](../../results.md).

:::

### Dấu phân cách {#separator}

Phần này chỉ có với file `.csv` và `.tsv`. Dấu phân cách là ký tự ngăn giữa các cột: dấu phẩy, chấm phẩy, tab hoặc gạch đứng (`|`).

Lúc đầu là **Tự động nhận**, và thường không cần đổi. Nếu phần xem trước dồn mọi thứ vào một cột, hãy tự chọn ký tự.

## Chọn trang tính {#worksheet-choice}

Đánh dấu một trang tính để lấy nó, bỏ dấu để bỏ qua. Bên phải là số slide sẽ tạo, hoặc *Bỏ qua*.

- **Chọn tất cả** chọn hoặc bỏ chọn mọi trang tính.
- **Tìm trang tính** thu gọn danh sách theo tên. Khi đang tìm, nút trên đổi thành **Chọn tất cả kết quả tìm** và chỉ áp dụng cho những trang tính đang hiện.

Trang tính bị ẩn trong Excel cũng có trong danh sách và cũng được chọn sẵn. Hãy bỏ dấu nếu bạn không cần.

## Nội dung cần lấy {#row-selection}

| Lựa chọn | Ô nhập | Lấy gì |
|---|---|---|
| **Tất cả** | Không có | Mọi hàng. Đây là lựa chọn ban đầu |
| **Khoảng** | **Từ**, **Đến** | Các hàng từ số này đến số kia |
| **Chia phần** | **Phần số**, **Tổng số phần** | Một trong nhiều phần bằng nhau |

Hàng tên cột không được tính. Hàng 1 là hàng dữ liệu đầu tiên, tức là hàng 2 trong Excel nếu tên cột nằm ở hàng 1.

**Ví dụ với Khoảng.** Danh sách có 54 người. Từ 11 đến 20 lấy 10 người. Từ 50 đến 100 lấy 5 người, vì danh sách dừng ở 54.

**Ví dụ với Chia phần.** Bốn đồng nghiệp chia nhau một danh sách dài. Mỗi người mở cùng file dữ liệu trên máy mình, đặt **Tổng số phần** là 4, rồi đặt **Phần số** là 1, 2, 3 và 4. Không ai làm trùng hàng của ai.

Dòng chữ bên dưới cho biết chính xác những hàng nào được lấy, ví dụ *Sử dụng nội dung từ 11 đến 20 (tổng: 54).*

## Xem trước {#preview}

Bấm **Xem trước** ở một trang tính để xem 20 hàng đầu tiên trong số những hàng được dùng. Các cột đã gắn ở bước 3 hoặc bước 4 được tô nổi. Ô dài bị cắt bớt; rê chuột vào ô để đọc hết.

Bảng tự đổi theo khi bạn sửa phần chọn hàng, hoặc khi file được đọc lại.

## Khi bạn sửa file dữ liệu trong Excel {#changed-files}

Lưu file trong Excel rồi quay lại SlideFiller. Ứng dụng tự đọc lại file và báo *Đã đọc lại 1 file dữ liệu vừa được sửa*. Lựa chọn của bạn được giữ theo tên trang tính.

- Trang tính mới chỉ được chọn sẵn nếu trước đó mọi trang tính đều được chọn.
- Trang tính bị đổi tên được coi là trang tính mới, nên phần chọn hàng của nó trở về **Tất cả**.
- File đang báo lỗi không tự đọc lại. Bấm **Thử lại**.

## Thông báo {#notices-about-a-worksheet}

| Thông báo | Ý nghĩa và cách xử lý |
|---|---|
| Không có dữ liệu để tiếp tục | Chưa có file, chưa chọn trang tính nào, hoặc không trang tính nào có hàng. Phải sửa thì mới chạy được |
| Bộ lọc chưa hợp lệ | Ô số bị trống, số đầu lớn hơn số sau, hoặc **Phần số** lớn hơn **Tổng số phần**. Phải sửa thì mới chạy được |
| Dữ liệu trang tính này không được sử dụng ở Bước 3 hoặc Bước 4 | Có chỗ điền hoặc khung ảnh mà trang tính này không có cột nào để điền vào, trong khi trang tính khác thì có. Gắn thêm cột của trang tính này vào [cùng ô](column-box.md#several-columns), hoặc bỏ dấu trang tính |
| Chỉ đọc được một cột | Chọn [dấu phân cách](#separator) khác |
| Hàng đầu tiên có vẻ không phải hàng tên cột | Từ một nửa số cột trở lên không có tên. Thường là do có dòng tiêu đề phía trên hàng tên cột. Xóa dòng đó trong Excel |
| Có nhiều cột cùng tên … | Chỉ cột đầu tiên được dùng. Đổi tên các cột còn lại nếu bạn cần chúng |
| Không có nội dung trong phạm vi này | Khoảng bạn chọn nằm sau hàng cuối cùng. Không có file nào được tạo từ trang tính này |
| Trang tính này không có nội dung | Trang tính trống. Không có file nào được tạo từ nó |
| File không tồn tại hoặc không thể truy cập được | Đưa file về chỗ cũ, hoặc bấm **Thay đổi** để chọn file ở chỗ mới |
| File đang bị chương trình khác khóa | Đóng file ở chương trình kia rồi bấm **Thử lại** |
| Không đọc được file này | File bị hỏng hoặc không đúng loại. Mở bằng Excel rồi lưu lại thành `.xlsx` |
