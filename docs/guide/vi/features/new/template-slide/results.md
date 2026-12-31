---
title: 5. Kết quả
sidebar_position: 5
---

Bước 5, **Kết quả**, liệt kê những file trình chiếu sắp được tạo từ slide mẫu này. Đây là chỗ để kiểm tra lần cuối trước khi bấm **Chạy**. Chưa có file nào được tạo ở bước này.

![Bước 5 với hai file trình chiếu sẽ được tạo](/img/vi/step-5.png)

## Các phần {#parts}

| Số | Phần | Cho biết |
|---|---|---|
| 1 | Dấu ở đầu dòng | Ổn, có cảnh báo, hoặc có vấn đề |
| 2 | Đường dẫn | File sẽ được lưu ở đâu |
| 3 | **Từ trang tính …** | Trang tính dùng để tạo file. Bấm vào để tới trang tính đó ở bước 2 |
| 4 | Số slide | Số slide file đó sẽ có |

Nếu có từ hai file dữ liệu trở lên, các dòng được xếp theo từng file.

## File được lưu ở đâu {#where-files-go}

Trong [vị trí lưu](../run-info.md#save-folder), SlideFiller tạo một thư mục cho mỗi file mẫu, bên trong là một thư mục cho mỗi file dữ liệu. Mỗi trang tính là một file trình chiếu mang tên trang tính.

Ví dụ với `TheNhanSu.pptx` và `NhanSu.xlsx` có hai trang tính:

```text
Vị trí lưu/
└── TheNhanSu/
    └── NhanSu/
        ├── Thiết kế.pptx
        └── Hỗ trợ.pptx
```

| Trường hợp | Tên được dùng |
|---|---|
| File `.csv` | File trình chiếu mang tên của file, ví dụ `TheNhanSu/KhachMoi/KhachMoi.pptx` |
| Một file mẫu dùng cho nhiều slide | Mỗi slide một thư mục, ví dụ `TheNhanSu - slide 1` và `TheNhanSu - slide 3` |
| Hai file khác nhau nhưng trùng tên | Thêm số ở cuối, ví dụ `NhanSu (1)` |
| Tên trang tính có ký tự không dùng được trong tên file | Ký tự đó đổi thành `_` |

## Khi danh sách trống {#empty-list}

- *Cần ít nhất 1 thiết lập Thay thế để tiếp tục*: chưa có cột nào được gắn ở bước 3 hoặc bước 4.
- *Không có file trình chiếu nào sẽ được tạo*: bạn chưa chọn [vị trí lưu](../run-info.md#save-folder), hoặc không trang tính nào ở [bước 2](data.md) có hàng để lấy.

## Thông báo {#messages}

| Thông báo | Loại | Cách xử lý |
|---|---|---|
| Đã có file này trong thư mục; lượt chạy mới sẽ thay thế nó | Cảnh báo | Nếu muốn giữ file cũ, chọn vị trí lưu khác. Ứng dụng còn hỏi lại một lần khi bạn bấm **Chạy** |
| Đường dẫn dài hơn 259 ký tự | Cảnh báo | Chỉ có trên Windows. PowerPoint có thể không mở được file. Chọn vị trí lưu có đường dẫn ngắn hơn |
| Một lượt chạy đang chạy cũng ghi vào file này | Vấn đề | Bấm vào link để xem lượt chạy đó. Chờ nó xong, dừng nó, hoặc chọn vị trí lưu khác |
| File sẽ tạo trùng với file đầu vào | Vấn đề | File sắp tạo chính là file mẫu, file dữ liệu hoặc ảnh thay thế của lượt chạy. Chọn vị trí lưu khác |

Mỗi dòng chỉ hiện một thông báo, vấn đề được ưu tiên trước cảnh báo. Sửa xong mà còn điều khác, thông báo tiếp theo sẽ hiện ra.
