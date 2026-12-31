---
title: Cách cắt
sidebar_position: 3
---

Ảnh hiếm khi có đúng tỉ lệ với khung trên slide. Ảnh chụp dọc đặt vào khung vuông thì phải bỏ bớt phần trên hoặc phần dưới. **Cách cắt** quyết định giữ lại phần nào.

Ví dụ: một ảnh chụp cả người đặt vào khung tròn của thẻ nhân viên. Nếu cắt ở chính giữa, khung chỉ thấy áo. Với cách cắt theo khuôn mặt, khung thấy đúng khuôn mặt.

Phần này hiện ra khi khung ảnh đã có cột hoặc ảnh thay thế.

## Danh sách cách cắt {#list}

Mỗi khung ảnh có một danh sách cách cắt. SlideFiller thử từ trên xuống và dùng cách đầu tiên được. Danh sách có sẵn gồm ba cách:

| Thứ tự | Cách cắt | Khi nào được dùng |
|---|---|---|
| 1 | **Điểm neo · Khuôn mặt · Giữa hai mắt** | Ảnh có khuôn mặt. Hai mắt nằm ở khoảng một phần ba phía trên của khung |
| 2 | **Điểm neo · Khuôn mặt · Cả khuôn mặt** | Thấy khuôn mặt nhưng không xác định được hai mắt |
| 3 | **Vùng · Entropy** | Ảnh không có khuôn mặt, ví dụ ảnh sản phẩm. Cách này luôn dùng được |

Có hai kiểu cắt:

- [**Điểm neo**](anchor.md) bám vào một điểm, ví dụ hai mắt, và đặt điểm đó vào chỗ bạn muốn trong khung.
- [**Vùng**](region.md) tự tìm phần đáng giữ lại của ảnh.

:::tip[Mẹo]

Luôn để một cách kiểu **Vùng** ở cuối danh sách. Nếu chỉ có cách cắt theo khuôn mặt, ảnh nào không có khuôn mặt sẽ bị báo *không cắt được ảnh*.

:::

## Thay đổi danh sách {#changes}

<video src="/SlideFiller/docs/vi/img/vi/crop.mp4" controls muted loop playsinline preload="metadata" aria-label="Mở một cách cắt, kéo điểm trong khung và đổi thứ tự hai cách cắt"></video>

| Muốn | Làm |
|---|---|
| Xem hoặc sửa một cách cắt | Bấm vào dòng của nó để mở, bấm lần nữa để đóng |
| Đổi thứ tự | Kéo tay nắm ⠿ ở đầu dòng, hoặc bấm vào dòng rồi nhấn <kbd>Alt</kbd>+<kbd>↑</kbd> hay <kbd>Alt</kbd>+<kbd>↓</kbd> |
| Thêm một cách cắt | Bấm **+ Thêm cách cắt** rồi chọn **Điểm neo** hoặc **Vùng**. Cách mới nằm ở cuối |
| Bỏ một cách cắt | Bấm × ở cuối dòng. Cách cuối cùng còn lại thì không bỏ được |
| Quay về danh sách có sẵn | Bấm **Đặt lại** |

## SlideFiller cắt như thế nào {#how-it-works}

SlideFiller luôn giữ lại phần lớn nhất có thể của ảnh theo tỉ lệ của khung. Cách cắt chỉ quyết định phần đó nằm ở đâu, không phóng to ảnh lên.

Ví dụ: ảnh dọc 600 × 900 đặt vào khung vuông. Phần giữ lại là một hình vuông 600 × 600. Bề ngang đã dùng hết, nên cách cắt chỉ dời được hình vuông đó lên hoặc xuống.

Vì vậy:

- Khuôn mặt nhỏ trong một ảnh rộng vẫn nhỏ trên slide. Muốn khuôn mặt lớn hơn, hãy cắt ảnh trước.
- Ảnh đã có đúng tỉ lệ của khung thì không bị cắt gì, dù bạn chọn cách nào.
