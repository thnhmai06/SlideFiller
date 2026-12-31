---
title: Thiết lập
sidebar_position: 5
---

Mở **Cài đặt** bằng nút bánh răng ở góc trên bên phải, hoặc nhấn <kbd>Ctrl</kbd>+<kbd>,</kbd>. Các giá trị ban đầu hợp với phần lớn mọi người, nên bạn chỉ cần đổi khi có lý do.

![Cửa sổ Cài đặt](/img/vi/settings.png)

## Các phần {#settings-window}

| Số | Phần | Dùng để |
|---|---|---|
| 1 | Các nhóm | Bấm để chuyển nhóm. Chấm cạnh tên cho biết nhóm đó có thay đổi chưa lưu |
| 2 | **Khôi phục về mặc định** | Đưa **Mạng**, **Hiệu năng** và **Xem trước** về ban đầu, sau khi hỏi lại. **Giao diện** không đổi |
| 3 | **Hủy thay đổi** | Bỏ những gì chưa lưu |
| 4 | **Lưu** | Áp dụng các thay đổi, kể cả với lượt chạy đang làm |

Mục trong **Giao diện** có hiệu lực ngay, không cần **Lưu**. Các nhóm khác cần bấm **Lưu**. Nếu bạn đóng cửa sổ khi còn thay đổi, ứng dụng hỏi có lưu không.

## Giao diện {#appearance}

| Cài đặt | Ban đầu | Ý nghĩa |
|---|---|---|
| **Ngôn ngữ** | English | Tiếng Anh hoặc tiếng Việt |
| **Màu giao diện** | Hệ thống | **Sáng**, **Tối**, hoặc **Hệ thống** để theo máy của bạn |
| **Đóng xuống khay** (macOS: **Đóng xuống Dock**) | Tắt | Khi bật, đóng cửa sổ thì ứng dụng [vẫn chạy](../interface.md#closing) |
| **Tắt chuyển động** | Tắt | Khi bật, mọi thứ thay đổi tức thì. Chỉ màn hình mở đầu và logo còn chuyển động |

Trên một số máy Linux không có khay hệ thống, mục **Đóng xuống khay** không bật được.

## Mạng {#network}

### Thử lại {#retries}

Khi tải một ảnh không được, SlideFiller chờ một chút rồi thử lại.

| Cài đặt | Ban đầu | Ý nghĩa |
|---|---|---|
| **Số lần thử lại** | 3 | Số lần thử thêm cho mỗi ảnh. 0 là không thử lại |
| **Chờ tải xuống (giây)** | 30 | Nếu máy chủ im lặng lâu hơn số này thì coi như tải lỗi. Tối thiểu 1 |
| **Chờ thử lại (giây)** | 16 | Thời gian chờ lâu nhất trước lần thử tiếp theo. 0 là thử lại ngay |

Nếu mạng của bạn hay chập chờn, hãy tăng **Số lần thử lại** lên 5 hoặc hơn.

### Tải xuống {#downloads}

| Cài đặt | Ban đầu | Ý nghĩa |
|---|---|---|
| **Kích thước ảnh tối đa (MB)** | 50 | Ảnh lớn hơn bị bỏ qua. 0 là không giới hạn |
| **Tốc độ tải tối đa (KB/giây)** | 0 | Tính chung cho mọi ảnh đang tải. 0 là không giới hạn |

Đặt **Tốc độ tải tối đa** khi bạn cần dành mạng cho việc khác, ví dụ đang họp trực tuyến.

### Proxy {#proxy}

Proxy là máy trung gian mà một số công ty và trường học dùng để kết nối ra mạng. Nếu không biết mình có cần không thì thường là không cần. Thông tin để điền do bộ phận kỹ thuật của nơi bạn làm việc cung cấp.

Bật **Sử dụng Proxy** để hiện các ô:

| Ô | Cần nhập |
|---|---|
| **Địa chỉ proxy** | Địa chỉ và cổng, ví dụ `proxy.local:8080` |
| **Tên đăng nhập**, **Mật khẩu** | Chỉ khi proxy yêu cầu |
| **Tên miền** | Tên miền Windows, nếu nơi bạn làm việc dùng |

Proxy dùng cho cả việc tải ảnh và cập nhật ứng dụng. Mật khẩu được lưu ở dạng đọc được trong [thư mục dữ liệu](../install.md#data).

## Hiệu năng {#performance}

**Số trang tính đồng thời** là số trang tính được làm cùng lúc. Ban đầu là 5, tối thiểu là 1.

- Nếu máy chậm đi hoặc báo thiếu bộ nhớ khi chạy, giảm xuống 2 hoặc 3.
- Tăng lên thì tốn thêm bộ nhớ mà hiếm khi nhanh hơn nhiều.

Khi bạn giảm trong lúc đang chạy, những trang tính phải nhường chỗ lưu slide của mình và chờ tới lượt.

## Xem trước {#preview}

Nhóm này chỉ ảnh hưởng tới hình slide hiện trong ứng dụng, không ảnh hưởng tới file trình chiếu được tạo.

### Font thay thế {#fallback-font}

Font dùng để vẽ hình khi máy bạn không có font của mẫu. Ban đầu là Arial. File trình chiếu được tạo vẫn giữ font của mẫu.

### Số slide vẽ đồng thời {#slides-drawn-at-once}

Số slide của một file được vẽ cùng lúc. Ban đầu là 2. Nhiều hơn thì hình hiện nhanh hơn nhưng tốn thêm bộ nhớ.

## Chẩn đoán {#diagnostics}

Nhóm này dùng khi có trục trặc.

- **Thư mục** cho biết SlideFiller lưu cài đặt, lượt chạy và nhật ký ở đâu. Bấm vào đường dẫn để sao chép, hoặc bấm **Mở thư mục**.
- **Xuất log** lưu nhật ký của ứng dụng và của mọi lượt chạy vào một file `.zip`. Hãy đính kèm file này khi [báo lỗi](../faq.md#bug-reports).
- **Log** là nhật ký của chính ứng dụng, tự thêm dòng mới khi bạn đang xem. Bấm vào số cảnh báo hoặc số lỗi để tới từng chỗ.

:::caution[Xem lại trước khi gửi]

File xuất ra có tên và đường dẫn các file của bạn.

:::

## Thông báo {#messages}

| Thông báo | Cách xử lý |
|---|---|
| Nhập tối thiểu … | Số quá nhỏ. Sửa rồi bấm **Lưu** lại |
| Giá trị này quá lớn | Số quá lớn. Sửa rồi bấm **Lưu** lại |
| Chưa lưu được: không kết nối được tới dịch vụ SlideFiller | Chờ vài giây rồi bấm **Lưu** lại. Nếu vẫn vậy, thoát ứng dụng rồi mở lại |
| Cài đặt vừa được đổi ở nơi khác. Các thay đổi chưa lưu của bạn vẫn được giữ. | Một chương trình khác dùng dịch vụ SlideFiller vừa lưu cài đặt. Xem lại các giá trị rồi bấm **Lưu** |
| Không xuất được log | Thử tên khác hoặc thư mục khác |
