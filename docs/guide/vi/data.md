---
title: Dữ liệu
---

Ở bước 2, **Dữ liệu**, bạn chọn file dữ liệu cho slide mẫu, rồi chọn trang tính nào và hàng nào thành slide. Cách trình bày file dữ liệu nằm ở [Chuẩn bị File dữ liệu](prepare-workbook.md).

![Bước 2 với một file dữ liệu, hai trang tính của nó và phần xem trước các hàng](/img/vi/step-2.png)

Khi đóng bước này, dòng của nó cho biết đã chọn bao nhiêu trang tính và lấy được bao nhiêu hàng.

## Các file dữ liệu {#workbooks}

Bấm **Thêm file dữ liệu** rồi chọn một hoặc nhiều file, hoặc kéo file vào cửa sổ. Nếu các slide mẫu khác của lượt chạy đã có file dữ liệu, nút này mở ra danh sách các file dữ liệu đó, kèm thư mục chứa file. File dữ liệu mà slide mẫu này đã có thì không có trong danh sách. Mục **Chọn file khác…** ở cuối danh sách mở hộp thoại chọn file.

Một file dữ liệu dùng được cho nhiều slide mẫu. Ứng dụng chỉ đọc nó một lần, và bạn cũng chỉ nhập mật khẩu một lần. Trang tính và hàng thì chọn riêng ở từng slide mẫu.

**Tìm file dữ liệu** thu gọn danh sách, và danh sách dài thì cuộn được. Bấm vào một file dữ liệu để mở hoặc đóng nó; mỗi lúc chỉ mở một file dữ liệu. Nút thùng rác bỏ file dữ liệu khỏi slide mẫu. File trên máy vẫn còn.

### Đường dẫn của file dữ liệu {#file-of-a-workbook}

File dữ liệu đang mở bắt đầu bằng **Đường dẫn file dữ liệu**. Bạn có thể gõ đường dẫn khác; <kbd>Enter</kbd> để áp dụng, <kbd>Esc</kbd> để lấy lại đường dẫn cũ.

- **Mở file** mở file dữ liệu bằng Excel, hoặc chương trình mở loại file đó trên máy bạn.
- **Mở thư mục** cho thấy file nằm ở đâu.
- **Thay đổi** chọn file khác. Phần chọn trang tính và hàng của file dữ liệu sẽ mất, nên ứng dụng hỏi lại trước nếu bạn đã chỉnh. Thiết lập thay thế vẫn còn.
- **Thử lại** hiện ra khi không đọc được file, ví dụ vì chương trình khác đang khóa nó.

### File dữ liệu có mật khẩu {#workbook-with-a-password}

Ô nhập mật khẩu hiện ra thay cho các trang tính. Nút hình con mắt cho thấy những gì bạn gõ. Bấm **Mở khóa** để đọc file.

Nếu đóng ứng dụng trước khi chạy, bạn phải nhập lại mật khẩu.

Khi lượt chạy đã bắt đầu, mật khẩu được lưu cùng nó trong thư mục dữ liệu của ứng dụng, ở dạng đọc được. Ứng dụng cần mật khẩu để tiếp tục lượt chạy sau khi khởi động lại. Khi không cần nữa, hãy xóa lượt chạy khỏi **Kết quả**.

## Dấu phân cách {#separator}

Chỉ có với file `.csv` và `.tsv`. Đây là ký tự ngăn giữa các cột: dấu phẩy, chấm phẩy, tab hoặc gạch đứng (`|`). **Tự động nhận** hầu như luôn đúng. Nếu phần xem trước dồn tất cả vào một cột, hãy tự chọn ký tự.

## Chọn trang tính {#worksheet-choice}

- **Ô đánh dấu** của một trang tính đưa nó vào lượt chạy. Khi mới thêm file dữ liệu, mọi trang tính đều được chọn. Mỗi trang tính được chọn tạo ra một presentation.
- **Chọn tất cả** chọn hoặc bỏ chọn toàn bộ. Khi đang tìm, nút này thành **Chọn tất cả kết quả tìm** và chỉ áp dụng cho những trang tính đang hiện.
- **Tìm trang tính** thu gọn danh sách. Những gì bạn đã chọn ngoài kết quả tìm vẫn giữ nguyên.

Dòng của mỗi trang tính cho biết số hàng, nội dung cần lấy và kết quả: số slide, **Bỏ qua**, hoặc **Bộ lọc chưa hợp lệ**.

## Nội dung cần lấy {#row-selection}

| Lựa chọn | Ô nhập | Lấy gì |
|---|---|---|
| **Tất cả** | | Mọi hàng |
| **Khoảng** | **Từ**, **Đến** | Từ hàng này đến hàng kia, ví dụ 11 đến 20 |
| **Chia phần** | **Phần số**, **Tổng số phần** | Một trong nhiều phần bằng nhau, ví dụ phần 2 trên 4 |

Hàng tên cột không được tính, nên hàng 1 là hàng dữ liệu đầu tiên. **Đến** có thể lớn hơn số hàng; khi đó lượt chạy dừng ở hàng cuối cùng.

*Chia phần* tiện khi muốn chia danh sách dài cho nhiều máy: mỗi máy lấy một phần của cùng file dữ liệu.

## Xem trước {#preview}

**Xem trước** mở một bảng bên dưới trang tính. Phía trên bảng ghi những hàng được dùng, ví dụ *Sử dụng nội dung từ 11 đến 20 (tổng: 54)*. Bảng hiện 20 hàng đầu tiên trong số đó, kèm số thứ tự. Những cột bạn dùng ở bước 3 hoặc 4 được đánh dấu.

## Thông báo về trang tính {#notices-about-a-worksheet}

| Thông báo | Cách xử lý |
|---|---|
| Dữ liệu trang tính này không được sử dụng ở Bước 3 hoặc Bước 4 | Chưa cột nào của nó được gắn vào đâu. Gắn một cột, hoặc bỏ trang tính ra |
| Chỉ đọc được một cột | Chọn **Dấu phân cách** khác |
| Hàng đầu tiên có vẻ không phải hàng tên cột | Phần lớn cột không có tên. Bỏ tiêu đề phía trên hàng tên cột |
| Có nhiều cột cùng tên … | Chỉ cột đầu tiên được dùng. Đổi tên các cột kia nếu bạn cần chúng |
| Không có nội dung trong phạm vi này | Khoảng bắt đầu sau hàng cuối cùng nên không tạo file |
| Trang tính này không có nội dung | Không tạo file cho trang tính này |
