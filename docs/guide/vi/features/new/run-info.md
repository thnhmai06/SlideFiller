---
title: Thông tin lượt chạy
sidebar_position: 1
---

Phần trên cùng của thẻ **Tạo mới** chứa những gì áp dụng cho cả lượt chạy: tên, nơi lưu và loại file.

![Bốn mục của thông tin lượt chạy](/img/vi/run-info.png)

## Các phần {#parts}

| Số | Phần | Ban đầu |
|---|---|---|
| 1 | [**Tên lượt chạy**](#run-name) | Tên của file mẫu đầu tiên |
| 2 | [**Vị trí lưu**](#save-folder) | Trống, bạn phải chọn |
| 3 | [**Loại file**](#file-format) | `.pptx` |
| 4 | [**Cho phép đường dẫn ảnh trên máy**](#picture-paths-on-this-computer) | Tắt |

Rê chuột vào dấu (i) cạnh mỗi mục để đọc giải thích ngắn.

## Tên lượt chạy {#run-name}

Tên giúp bạn phân biệt các lượt chạy trong **Tiến độ** và **Kết quả**. Tên này không ảnh hưởng tới tên các file được tạo.

Nếu bạn không gõ gì, lượt chạy lấy tên của file mẫu đầu tiên. Khi tên đó đã có, ứng dụng thêm (2), (3)… ở cuối. Muốn quay về cách đặt tên này, xóa trống ô.

Tên dài tối đa 100 ký tự. Hai lượt chạy không được trùng tên, và chữ hoa với chữ thường được coi như nhau. Muốn dùng lại một tên, hãy [xóa lượt chạy cũ](../results.md#deletion) trước.

## Vị trí lưu {#save-folder}

Bấm **Chọn…** và chọn một thư mục, hoặc gõ đường dẫn đầy đủ như `D:\Slides`. Thư mục chưa có thì ứng dụng tạo giúp. Bạn cũng dán được đường dẫn sao chép từ File Explorer; dấu ngoặc kép ở hai đầu tự được bỏ.

Trong thư mục này, SlideFiller tự tạo thư mục con cho từng file mẫu và từng file dữ liệu. Xem [File được lưu ở đâu](template-slide/results.md#where-files-go).

Khi đường dẫn không dùng được, lý do hiện ngay dưới ô:

| Thông báo | Nguyên nhân |
|---|---|
| Chọn vị trí lưu | Ô đang trống |
| Cần đường dẫn đầy đủ | Thiếu phần đầu, ví dụ `Slides\Thang5` thay vì `D:\Slides\Thang5` |
| Đường dẫn không được chứa `< > " \| ? *` | Có một trong các ký tự này, hoặc có dấu hai chấm không nằm ngay sau tên ổ đĩa |
| Tên thư mục hoặc file không được kết thúc bằng dấu cách hay dấu chấm | Windows bỏ các ký tự này nên thư mục sẽ mang tên khác |
| Windows không cho đặt tên … | Các tên như `CON`, `NUL` dành riêng cho Windows |
| Tên thư mục hoặc file dài quá 255 ký tự | Tên của một thư mục quá dài |
| Không ghi được vào thư mục này | Bạn không có quyền ghi, hoặc ổ đĩa chưa được kết nối |

## Loại file {#file-format}

| Loại | Khi mở file |
|---|---|
| `.pptx` | Mở để sửa như file trình chiếu bình thường |
| `.ppsx` | Trình chiếu ngay. Muốn sửa thì mở file từ bên trong PowerPoint |

Mọi file của lượt chạy có cùng một loại.

## Cho phép đường dẫn ảnh trên máy {#picture-paths-on-this-computer}

Bật mục này nếu cột ảnh trong file dữ liệu chứa đường dẫn như `D:\Anh\ha.jpg`. Khi tắt, chỉ link trên mạng được dùng.

Mục này tắt sẵn vì lý do an toàn. File dữ liệu nhận từ người khác có thể chứa đường dẫn tới ảnh riêng của bạn, và ảnh đó sẽ nằm trong slide mà bạn không hay biết. Chỉ bật khi bạn biết rõ file dữ liệu.

[Ảnh thay thế](template-slide/pictures/source.md#fallback) là ảnh do chính bạn chọn nên không cần bật mục này.
