---
title: Thông tin lượt chạy
---

Phần trên của **Tạo mới** chứa những gì áp dụng cho cả lượt chạy: tên, nơi lưu file, loại file và các slide mẫu được dùng.

![Thông tin lượt chạy](/img/vi/run-info.png)

## Tên lượt chạy {#run-name}

Tên giúp phân biệt các lượt chạy trong **Tiến độ** và **Kết quả**, và cũng là tên của log. Tên dài tối đa 100 ký tự.

Khi bạn chưa gõ gì, lượt chạy lấy tên file của mẫu đầu tiên, thêm (2), (3)… phía sau nếu tên đó đã có. Xóa trống ô để quay về cách đặt tên này.

Tên không được trùng. Muốn dùng lại một tên, hãy xóa lượt chạy cũ khỏi [Kết quả](results.md#deletion) trước.

## Vị trí lưu {#save-folder}

Gõ đường dẫn đầy đủ như `D:\Slides`, hoặc bấm **Chọn…**. Thư mục chưa có sẽ được tạo. Trong đó, SlideFiller tạo một thư mục cho mỗi mẫu, bên trong là một thư mục cho mỗi file dữ liệu, rồi tới một file cho mỗi trang tính:

```text
Vị trí lưu/
└── TheNhanSu/              mẫu
    └── NhanSu/             file dữ liệu
        ├── Thiết kế.pptx   trang tính
        └── Hỗ trợ.pptx
```

Nếu lượt chạy dùng nhiều slide của cùng một file mẫu, tên thư mục có thêm số thứ tự của slide, ví dụ `TheNhanSu - slide 2`.

Khi đường dẫn không dùng được, lý do hiện ngay dưới ô:

| Thông báo | Nguyên nhân |
|---|---|
| Cần đường dẫn đầy đủ | Đường dẫn thiếu phần đầu, ví dụ `Slides\Thang5` |
| Đường dẫn không được chứa `< > " \| ? *` | Đường dẫn có một trong các ký tự này, hoặc có dấu hai chấm không nằm sau tên ổ đĩa |
| Tên … không được kết thúc bằng dấu cách hay dấu chấm | Windows bỏ các ký tự này nên thư mục sẽ mang tên khác |
| Windows không cho đặt tên … | Các tên như `CON`, `NUL` dành riêng cho Windows |
| … dài quá 255 ký tự | Tên của một thư mục hoặc file quá dài |
| Không ghi được vào thư mục này | Bạn không có quyền ghi, hoặc ổ đĩa chưa được kết nối |

Sau mỗi lượt chạy, ô này được để trống lại để bạn không lỡ ghi đè lên kết quả vừa rồi.

## Loại file {#file-format}

- `.pptx` là bài thuyết trình thường.
- `.ppsx` mở ra là trình chiếu ngay. Muốn sửa thì mở nó từ trong PowerPoint.

Lựa chọn này áp dụng cho mọi file của lượt chạy.

## Đường dẫn ảnh trên máy {#picture-paths-on-this-computer}

**Cho phép đường dẫn ảnh trên máy** cho phép ô chỉ tới ảnh bằng đường dẫn như `D:\Anh\ha.jpg`. Khi tắt, chỉ link được dùng.

Mục này tắt sẵn để file dữ liệu của người khác không thể âm thầm đưa file của bạn lên slide.

## Danh sách slide mẫu {#list-of-template-slides}

Bên dưới thông tin lượt chạy là các slide mẫu được dùng, kèm số lượng. Mỗi slide mẫu có dữ liệu và thiết lập thay thế riêng, nên cùng một lượt chạy có thể vừa làm thẻ từ slide này, vừa làm giấy khen từ slide kia.

**Thêm slide mẫu.** Kéo file mẫu vào cửa sổ, hoặc bấm **Thêm file mẫu**. Bạn thêm được nhiều file cùng lúc. Muốn dùng thêm một slide của cùng file, bấm **Thêm file mẫu** rồi chọn file đó trong danh sách: ứng dụng chọn sẵn slide đầu tiên chưa được dùng. File đã dùng hết slide thì không có trong danh sách. Mục **Chọn file khác…** ở cuối danh sách mở hộp thoại chọn file. Trong một lượt chạy, mỗi slide chỉ dùng được một lần.

File dữ liệu kéo vào cửa sổ sẽ vào slide mẫu đang mở. File không đúng loại và file dữ liệu mà slide mẫu đó đã có sẽ bị bỏ qua, và ứng dụng báo cho bạn.

**Tìm slide mẫu** thu gọn danh sách ngay khi bạn gõ. Không cần gõ dấu hay gõ đủ chữ.

**File vừa được sửa.** Khi bạn sửa file dữ liệu hoặc mẫu ở chương trình khác rồi quay lại, ứng dụng tự đọc lại file và báo cho bạn trong vài giây. Các thiết lập vẫn còn.

### Dòng tiêu đề của slide mẫu {#heading-of-a-template-slide}

Bấm vào dòng tiêu đề để mở hoặc đóng một slide mẫu. Mỗi lúc chỉ mở một slide mẫu.

| Thành phần | Chức năng |
|---|---|
| Tên | Tên file mẫu và số thứ tự của slide. Khi hai file trùng tên, thư mục cũng được hiện ra |
| Tóm tắt | Số presentation và số slide, hoặc điều đang chờ: **Đang đọc file…**, **Cần mật khẩu**, **Không tìm thấy file**, **Không đọc được file** |
| Cảnh báo và vấn đề | Số lượng trong slide mẫu này |
| **Chép sang…** | [Chép thiết lập](#same-setup-for-other-template-slides) sang slide mẫu khác. Cần có ít nhất hai slide mẫu |
| **Bỏ slide mẫu** | Bỏ khỏi lượt chạy cùng với dữ liệu và thiết lập thay thế của nó. File trên máy vẫn còn. Nếu bạn đã thiết lập gì đó, ứng dụng hỏi lại trước |

Bên trong là năm bước, mỗi lúc mở một bước. Khi bước đang đóng, dòng của nó tóm tắt những gì bạn đã chọn. Các trang tiếp theo nói về từng bước.

### Thiết lập chung cho nhiều slide mẫu {#same-setup-for-other-template-slides}

Thiết lập xong một slide mẫu, rồi bấm **Chép sang…** trên nó. Cửa sổ hiện ra liệt kê các slide mẫu khác và cho biết từng cái **cùng file mẫu** hay **khác file mẫu**. Slide mẫu nào có file đang được đọc hoặc không đọc được thì chưa chọn được.

Tìm theo tên file, đánh dấu những slide mẫu cần chép hoặc **Chọn tất cả**, rồi bấm **Chép thiết lập**. Nếu có thiết lập cũ sắp bị ghi đè, ứng dụng hỏi thêm một lần.

| Phần được chép | Điều xảy ra |
|---|---|
| Dữ liệu | File dữ liệu, trang tính đã chọn và nội dung cần lấy thay cho dữ liệu cũ của slide mẫu kia |
| Thiết lập thay thế | Chỉ chỗ điền và ảnh trùng tên mới nhận được |

Bản thân slide mẫu kia giữ nguyên.

## Xóa tất cả {#clear-all}

**Xóa tất cả** ở góc trên bên phải làm trống cả trang. Đánh dấu **Chỉ xóa các slide mẫu** để giữ lại tên, vị trí lưu và loại file. Thao tác này không hoàn tác được. File trên máy không bị ảnh hưởng.
