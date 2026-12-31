---
title: Vùng
sidebar_position: 2
---

Kiểu **Vùng** tìm phần đáng giữ lại của ảnh mà không cần khuôn mặt. Dùng kiểu này cho ảnh sản phẩm, phong cảnh, hoặc làm cách dự phòng ở cuối danh sách.

![Phần thiết lập của một vùng](/img/vi/region.png)

## Cách dùng {#how-to-use}

1. Mở một cách cắt có tên bắt đầu bằng **Vùng**, hoặc thêm một cách mới.
2. Chọn **Loại vùng**.
3. Xem ảnh ví dụ: phần sáng là phần được giữ lại với tỉ lệ của khung ảnh trên mẫu.

## Các phần {#parts}

| Số | Phần | Dùng để |
|---|---|---|
| 1 | **Kiểu cắt** | Đổi giữa [**Điểm neo**](anchor.md) và **Vùng** |
| 2 | **Loại vùng** | Chọn cách tìm phần giữ lại |
| 3 | Ảnh ví dụ | Cho thấy loại vùng đó cắt một ảnh mẫu ra sao |

## Các loại vùng {#types}

**Chi tiết** mở đoạn code tìm phần giữ lại trong thư viện ảnh libvips, giống link cùng tên trong ứng dụng.

| Loại | Mô tả | Chi tiết |
|---|---|---|
| **Attention** | Tìm những đặc điểm dễ thu hút sự chú ý của con người. | [Chi tiết](https://github.com/libvips/libvips/blob/v8.18.8/libvips/conversion/smartcrop.c#L202-L318) |
| **Entropy** | Dùng phép đo entropy. | [Chi tiết](https://github.com/libvips/libvips/blob/v8.18.8/libvips/conversion/smartcrop.c#L104-L174) |
| **Low** | Đặt khung cắt về phía tọa độ thấp. | [Chi tiết](https://github.com/libvips/libvips/blob/v8.18.8/libvips/conversion/smartcrop.c#L358-L362) |
| **High** | Đặt khung cắt về phía tọa độ cao. | [Chi tiết](https://github.com/libvips/libvips/blob/v8.18.8/libvips/conversion/smartcrop.c#L381-L384) |
| **All** | Mọi phần đều đáng chú ý. Ảnh không bị cắt mà được kéo giãn cho đầy khung. | [Chi tiết](https://github.com/libvips/libvips/blob/v8.18.8/libvips/conversion/smartcrop.c#L386-L391) |

Nói đơn giản:

- **Attention** hợp với ảnh có một vật nổi bật, như người, màu rực hoặc chỗ có độ tương phản cao.
- **Entropy** giữ phần có nhiều chi tiết và bỏ phần trống trơn như bầu trời hay bức tường.
- **Low** giữ phần bên trái của ảnh ngang, hoặc phần trên của ảnh dọc.
- **High** giữ phần bên phải của ảnh ngang, hoặc phần dưới của ảnh dọc.
- **All** giữ cả tấm ảnh nhưng làm hình bị méo nếu tỉ lệ khác nhau. Chỉ nên dùng cho hoa văn, hoặc khi mọi ảnh đã đúng tỉ lệ.

## Chọn loại nào {#which}

| Ảnh | Nên thử |
|---|---|
| Sản phẩm, đồ ăn, thú cưng | **Attention** |
| Phong cảnh, tòa nhà, ảnh không rõ chủ thể | **Entropy** |
| Tài liệu, ảnh chụp màn hình có phần đầu quan trọng | **Low** |

Kiểu này dùng được với mọi ảnh đọc được, nên các cách cắt nằm sau nó trong danh sách không bao giờ được thử.
