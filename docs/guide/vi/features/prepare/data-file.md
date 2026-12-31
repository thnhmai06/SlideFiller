---
title: File dữ liệu
sidebar_position: 1
---

**File dữ liệu** là bảng tính chứa nội dung sẽ điền vào slide. Mỗi trang tính trong file thành một presentation, và mỗi hàng thành một slide.

## Loại file dùng được {#supported-files}

| File | Ghi chú |
|---|---|
| `.xlsx`, `.xls`, `.xlsb`, `.xltx` | File của Excel |
| `.csv`, `.tsv` | File văn bản, được coi là một trang tính mang tên file |

File có macro (`.xlsm`) phải được lưu lại thành `.xlsx`. Với Google Trang tính, chọn **Tệp > Tải xuống > Microsoft Excel (.xlsx)**.

File Excel có mật khẩu vẫn dùng được. SlideFiller [hỏi mật khẩu](../new/template-slide/data.md#workbook-with-a-password) khi bạn thêm file.

## Cách trình bày {#worksheet-layout}

Đặt tên cột ở hàng đầu tiên. Mỗi hàng bên dưới là một slide.

| Họ tên | Chức vụ | Thành phố | Ảnh |
|---|---|---|---|
| Nguyễn Thu Hà | Thiết kế sản phẩm | Hà Nội | `https://example.com/ha.jpg` |
| Trần Minh Đức | Họa sĩ minh họa | Huế | `https://example.com/duc.jpg` |

Bảng trên tạo ra một presentation có hai slide.

Để tránh sự cố:

- **Không đặt tiêu đề phía trên hàng tên cột.** SlideFiller lấy hàng đầu tiên có nội dung làm tên cột. Dòng "Danh sách nhân sự 2026" ở trên cùng sẽ bị hiểu là tên cột.
- **Mỗi cột một tên khác nhau.** Nếu hai cột trùng tên, chỉ cột đầu tiên được dùng. Chữ hoa và chữ thường được coi như nhau.
- **Đặt tên cho mọi cột cần dùng.** Cột không có tên không chọn được.
- **Không để hàng trống ở giữa.** Hàng trống nằm giữa bảng cũng tạo ra một slide, và slide đó không có nội dung. Hàng trống ở cuối bảng thì bị bỏ qua.
- **Không gộp ô.** Khi các ô được gộp, chỉ ô đầu tiên có nội dung. Các hàng còn lại bị coi là trống.

:::caution[Hàng và trang tính bị ẩn vẫn được dùng]

SlideFiller đọc cả những hàng, cột và trang tính mà bạn đã ẩn hoặc lọc trong Excel. Hãy xóa những hàng không cần, hoặc [chọn hàng](../new/template-slide/data.md#row-selection) ở bước 2.

:::

## Chia ra nhiều presentation {#several-presentations}

Đặt mỗi nhóm vào một trang tính riêng. Ví dụ `NhanSu.xlsx` có trang tính *Thiết kế* và *Hỗ trợ* thì bạn nhận được `Thiết kế.pptx` và `Hỗ trợ.pptx`.

## Ô văn bản {#text-cells}

SlideFiller lấy chữ như Excel hiển thị trong ô, kể cả định dạng số và ngày. Muốn slide hiện `1.250.000 ₫`, hãy định dạng ô như vậy trong Excel.

| Ô chứa | Trên slide |
|---|---|
| Chữ | Đúng chữ đó, kể cả chỗ xuống dòng |
| Số, ngày | Theo định dạng của ô |
| Không có gì | Chỗ điền biến mất. Xem [Khi ô trống](../new/template-slide/texts.md#how-text-is-filled) |
| Lỗi như `#N/A` | Coi như ô trống |
| `Figma, Sketch, Blender` | Đúng dòng chữ đó, hoặc [một danh sách](template.md#lists) nếu mẫu yêu cầu |

Dấu thập phân và tên tháng theo cài đặt vùng của máy đang chạy SlideFiller, giống như Excel. Cùng một file có thể cho ra `1,5` trên máy này và `1.5` trên máy khác.

### Ô có công thức {#formulas}

SlideFiller lấy kết quả đã lưu trong file và không tự tính lại. Một số chương trình lưu công thức mà không kèm kết quả, và các ô đó bị đọc là trống. Mở file bằng Excel rồi lưu lại một lần là được.

### File CSV hiện sai dấu tiếng Việt {#csv-encoding}

Hãy lưu file với kiểu mã **UTF-8**. Trong Excel, chọn **File > Save As > CSV UTF-8 (Comma delimited)**.

## Ô chứa ảnh {#picture-cells}

Ghi vào ô địa chỉ của ảnh. Ảnh chèn thẳng vào ô trong Excel không đọc được.

| Ô chứa | Ví dụ | Điều kiện |
|---|---|---|
| Link tới ảnh | `https://example.com/ha.jpg` | Mở link trong trình duyệt phải thấy chính tấm ảnh, không phải một trang web có ảnh |
| Link Google Drive tới một file | `https://drive.google.com/file/d/…` | Chia sẻ ở chế độ *Bất kỳ ai có đường liên kết* |
| Link Google Drive tới một thư mục | `https://drive.google.com/drive/folders/…` | Chia sẻ như trên. File đầu tiên trong thư mục được dùng |
| Đường dẫn trên máy | `D:\Anh\ha.jpg` | Đường dẫn đầy đủ, và đã bật [**Cho phép đường dẫn ảnh trên máy**](../new/run-info.md#picture-paths-on-this-computer) |

Google Drive là dịch vụ lưu trữ duy nhất mà link chia sẻ dùng được trực tiếp. Với dịch vụ khác, bạn cần link mở ra đúng tấm ảnh.

Đường dẫn như `anh\ha.jpg` là chưa đầy đủ nên không dùng được.

:::tip[Ảnh nằm trong một thư mục trên máy]

Trong Excel, bạn tạo được cột đường dẫn bằng công thức. Nếu tên file ảnh là mã nhân viên ở cột A, hãy viết `="D:\Anh\"&A2&".jpg"` rồi kéo xuống cho mọi hàng.

:::

Các loại ảnh dùng được nằm ở trang [Nguồn ảnh](../new/template-slide/pictures/source.md#formats).
