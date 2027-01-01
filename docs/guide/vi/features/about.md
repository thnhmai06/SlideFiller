---
title: Giới thiệu
sidebar_position: 6
---

Cửa sổ **Giới thiệu** cho biết bạn đang dùng phiên bản nào, giúp bạn cập nhật, và dẫn tới các trang của dự án. Mở bằng nút hình chữ i ở góc trên bên phải. Nút này có một chấm khi có bản cập nhật.

![Cửa sổ Giới thiệu](/img/vi/about.png)

## Các phần {#parts}

| Số | Phần | Dùng để |
|---|---|---|
| 1 | **Giới thiệu**, **Tài liệu**, **Mã nguồn** | Mở trang tương ứng trong trình duyệt |
| 1 | **Báo lỗi** | Mở một báo cáo mới trên GitHub, có sẵn phiên bản và hệ điều hành của bạn. Xem [Cách báo lỗi](../faq.md#bug-reports) |
| 2 | **Phiên bản hiện tại** | Số phiên bản và ngày phát hành, kèm nhãn **Ổn định** hoặc **Thử nghiệm**. Hãy nêu số này khi nhờ trợ giúp |
| 3 | [Khung cập nhật](#update-card) | Kiểm tra và cài phiên bản mới |
| 4 | **Ủng hộ** | Ủng hộ tác giả qua GitHub Sponsors hoặc Ko-fi |
| 5 | **Ghi công** | Những người làm ra ứng dụng |

## Cập nhật ứng dụng {#updates}

Ban đầu, ứng dụng tự kiểm tra khi khởi động và mỗi sáu giờ, rồi tự tải xuống phiên bản mới. Khi bản mới sẵn sàng, bạn chỉ cần khởi động lại:

- Bấm **Khởi động lại** trong **Giới thiệu**. Lượt chạy đang làm được tạm dừng, các slide đã xong được lưu. Sau khi ứng dụng mở lại, vào **Tiến độ** và bấm **Tiếp tục**.
- Hoặc cứ làm việc bình thường. Bản mới được cài ở lần mở ứng dụng tiếp theo.

### Khung cập nhật {#update-card}

| Khung ghi | Bạn có thể |
|---|---|
| **Bạn đang dùng bản mới nhất** | Bấm **Kiểm tra lại** |
| **Chưa kiểm tra bản cập nhật** | Bấm **Kiểm tra** |
| **Đang kiểm tra bản cập nhật…** | Chờ một lát |
| **Phiên bản mới: …** | Bấm **Cập nhật** để tải xuống. **Có gì mới** liệt kê các thay đổi, bằng tiếng Anh |
| **Đang tải bản cập nhật…** | Chờ. Thanh tiến độ cho biết đã tải tới đâu |
| **Khởi động lại để áp dụng** | Bấm **Khởi động lại** |
| **Chưa kiểm tra được…**, **Chưa tải được…** | Kiểm tra mạng rồi bấm **Thử lại** |

### Tự động cập nhật {#manual-updates}

Tắt **Tự động cập nhật** nếu bạn muốn tự quyết định, ví dụ khi dùng mạng tính theo dung lượng. Khi đó ứng dụng không tự kiểm tra nữa. Bạn bấm **Kiểm tra** khi nào tiện.

### Kênh cập nhật {#update-channel}

Chọn kênh trong danh sách trên khung cập nhật.

| Kênh | Nhận được |
|---|---|
| **Ổn định** | Chỉ những phiên bản đã hoàn thiện |
| **Thử nghiệm** | Cả những phiên bản ra sớm để dùng thử. Có tính năng mới trước, nhưng có thể còn lỗi |

Nếu bạn chưa chọn, kênh theo phiên bản đang dùng. Khi bạn đổi kênh, ứng dụng kiểm tra ngay.

Chuyển từ **Thử nghiệm** về **Ổn định** không cài lại phiên bản cũ hơn. Bản đang dùng được giữ cho tới khi có bản ổn định mới hơn.

Bạn không đổi được kênh khi đang tải bản cập nhật hoặc khi đang chờ khởi động lại.

### Khi không cập nhật được {#update-problems}

Bản cập nhật được lấy từ GitHub. Hãy kiểm tra mạng và [proxy](settings.md#proxy). Nếu vẫn không được, [tải gói mới nhất](../install.md#download) và thay cho bản cũ. Thư mục dữ liệu nằm riêng nên cài đặt và lượt chạy vẫn còn; trên Windows, hãy giữ lại thư mục `Data`.

## Người dùng SlideGenerator {#slidegenerator-users}

SlideFiller 2 là tên mới của SlideGenerator. Lượt chạy và cài đặt của phiên bản 1 không chuyển sang được. Các file trình chiếu đã tạo là file bình thường nên vẫn dùng được.
