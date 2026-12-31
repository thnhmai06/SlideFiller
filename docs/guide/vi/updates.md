---
title: Cập nhật
---

SlideFiller tìm phiên bản mới khi khởi động và sau mỗi sáu giờ, rồi tải về. Khi bản mới sẵn sàng mà bạn đang ở cửa sổ khác, bạn nhận được thông báo. Bản cập nhật được cài khi ứng dụng khởi động lại.

Để khởi động lại ngay, mở **Giới thiệu** ở góc trên bên phải và bấm **Khởi động lại**. Lượt chạy đang diễn ra được tạm dừng, các slide đã xong được lưu. Sau đó bạn bấm tiếp tục.

![Cửa sổ Giới thiệu](/img/vi/about.png)

## Khung cập nhật {#update-card}

Khung cập nhật trong **Giới thiệu** cho biết tình hình hiện tại, kèm một nút cho bước tiếp theo:

| Khung ghi | Nút |
|---|---|
| **Bạn đang dùng bản mới nhất** | **Kiểm tra lại** để tìm thêm lần nữa. Bên dưới là lần kiểm tra cuối |
| **Chưa kiểm tra bản cập nhật** | **Kiểm tra** |
| **Phiên bản mới: …**, kèm dung lượng và ngày phát hành | **Cập nhật** để tải về. **Có gì mới** liệt kê các thay đổi |
| **Đang tải bản cập nhật…** | Không có. Thanh tiến độ cho biết đã tải tới đâu |
| **Khởi động lại để áp dụng** | **Khởi động lại** |
| **Chưa kiểm tra được bản cập nhật**, **Chưa tải được bản cập nhật** | **Thử lại** |

## Kênh cập nhật {#update-channel}

Chọn kênh trong danh sách trên thẻ cập nhật ở **Giới thiệu**:

- **Ổn định** chỉ nhận bản ổn định.
- **Thử nghiệm** nhận cả bản ổn định và bản thử nghiệm. Bản thử nghiệm ra sớm hơn nhưng có thể còn lỗi.

Khi bạn chưa chọn, kênh theo phiên bản đang chạy: **Thử nghiệm** nếu đó là bản thử nghiệm, còn lại là **Ổn định**. Đổi kênh thì ứng dụng kiểm tra cập nhật ngay. Chuyển về **Ổn định** không bao giờ cài phiên bản cũ hơn: bản thử nghiệm đang dùng được giữ đến khi có bản ổn định mới hơn.

Không đổi được kênh khi bản cập nhật đang tải hoặc đang chờ khởi động lại.

## Cập nhật thủ công {#manual-updates}

Tắt **Tự động cập nhật** trong **Giới thiệu**. Bạn vẫn bấm **Kiểm tra** ở đó được và tải phiên bản mới khi nào tiện.

## Sự cố cập nhật {#update-problems}

Bản cập nhật lấy từ GitHub Releases. Nếu ứng dụng không kết nối được, hãy kiểm tra mạng và proxy trong [cài đặt](settings.md#network). Bạn luôn có thể [tải gói mới nhất](install.md#download) và thay bản cũ. Cài đặt và lượt chạy nằm ở thư mục khác nên vẫn còn.

## Các phần khác của Giới thiệu {#other-parts-of-about}

- **Phiên bản hiện tại** là thông tin cần nêu khi bạn nhờ trợ giúp. Nhãn bên cạnh cho biết đó là bản **Ổn định** hay **Thử nghiệm**.
- **Thư mục** và **Tệp nhật ký** cho biết ứng dụng lưu dữ liệu ở đâu. Bấm vào đường dẫn để sao chép, hoặc **Hiện** để tới đó.
- **Báo lỗi** mở một báo cáo mới trên GitHub, đã điền sẵn phiên bản và hệ điều hành của bạn. Xem [Báo lỗi](faq.md#bug-reports).
- **Giới thiệu**, **Tài liệu** và **Mã nguồn** mở trang tương ứng trong trình duyệt. Dòng bản quyền ở cuối mở giấy phép.

## Người dùng SlideGenerator {#slidegenerator-users}

SlideFiller 2 là tên mới của SlideGenerator. Lượt chạy, cài đặt và cấu hình đã xuất của phiên bản 1 không được chuyển sang. Các presentation đã tạo là file bình thường và vẫn dùng được.
