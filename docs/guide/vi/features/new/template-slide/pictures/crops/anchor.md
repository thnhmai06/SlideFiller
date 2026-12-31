---
title: Điểm neo
sidebar_position: 1
---

Kiểu **Điểm neo** lấy một điểm trên ảnh, ví dụ điểm giữa hai mắt, và đặt điểm đó vào một chỗ bạn chọn trong khung. Dùng kiểu này cho ảnh chân dung, để mọi khuôn mặt nằm cùng một chỗ trên các slide.

![Phần thiết lập của một điểm neo](/img/vi/crop.png)

## Cách dùng {#how-to-use}

1. Mở một cách cắt có tên bắt đầu bằng **Điểm neo**, hoặc thêm một cách mới.
2. Ở **Neo theo**, chọn **Khuôn mặt** hoặc **Tỉ lệ ảnh**.
3. Nếu theo khuôn mặt, bấm vào chấm trên khuôn mặt vẽ sẵn để chọn bộ phận.
4. Trong khung bên phải, kéo điểm màu xanh tới chỗ bạn muốn bộ phận đó nằm.

## Các phần {#parts}

| Số | Phần | Dùng để |
|---|---|---|
| 1 | **Kiểu cắt** | Đổi giữa **Điểm neo** và [**Vùng**](region.md) |
| 2 | **Neo theo** | **Khuôn mặt**, hoặc **Tỉ lệ ảnh** để lấy một điểm của chính tấm ảnh |
| 3 | **Bộ phận** | Chọn bộ phận của khuôn mặt. Chỉ có khi neo theo khuôn mặt |
| 4 | **Anchor** | [Dịch điểm neo](#anchor) ra khỏi bộ phận đã chọn |
| 5 | **Pivot** | [Chỗ đặt điểm neo](#pivot) trong khung |
| 6 | Khuôn mặt vẽ sẵn | Bấm vào chấm để chọn bộ phận |
| 7 | Khung xem trước | Có tỉ lệ của khung ảnh trên mẫu. Kéo điểm xanh để đặt Pivot |

Mũi tên cong cạnh **Anchor** và **Pivot** đưa các số về ban đầu.

## Neo theo khuôn mặt {#face}

Các bộ phận chọn được: cả khuôn mặt, mắt trái, giữa hai mắt, mắt phải, mũi, miệng, khóe miệng trái và khóe miệng phải. Trái và phải tính theo người trong ảnh, nên mắt trái nằm ở bên phải tấm ảnh.

Bấm vào phần đầu của khuôn mặt vẽ sẵn để chọn **Cả khuôn mặt**.

- **Không tìm thấy khuôn mặt** thì cách cắt này bị bỏ qua và SlideFiller thử cách tiếp theo. Khuôn mặt quá nhỏ, quay nghiêng nhiều hoặc bị che có thể không được nhận ra.
- **Có nhiều khuôn mặt** thì SlideFiller lấy vị trí ở giữa tất cả, không chọn riêng ai. Với ảnh nhóm chụp rộng, người ở hai bên có thể bị cắt mất.

## Neo theo tỉ lệ ảnh {#image}

Lấy một điểm của tấm ảnh mà không cần khuôn mặt. Lúc đầu là chính giữa ảnh. Dùng cách này khi mọi ảnh có cùng bố cục, ví dụ ảnh sản phẩm chụp cùng một kiểu.

Khi chọn **Tỉ lệ ảnh**, khuôn mặt vẽ sẵn được thay bằng một khung hình thứ hai. Kéo điểm trong khung đó để đặt Anchor.

## Anchor {#anchor}

Anchor cho biết điểm trên ảnh được lấy làm mốc khi cắt. **x** là chiều ngang, **y** là chiều dọc. Số dương dịch sang phải và xuống dưới, số âm dịch sang trái và lên trên. 0 là không dịch.

Số 1 dịch đi xa bao nhiêu thì tùy bộ phận:

| Neo theo | Số 1 bằng |
|---|---|
| Cả khuôn mặt, mũi | Cỡ khuôn mặt |
| Mắt trái, giữa hai mắt, mắt phải | Khoảng cách giữa hai mắt |
| Miệng, khóe miệng | Bề rộng miệng |
| Tỉ lệ ảnh | Cỡ ảnh. −0,5 là mép trái hoặc trên, 0,5 là mép phải hoặc dưới |

Ví dụ: neo theo **Cả khuôn mặt** với y = −0,5 thì điểm mốc là đỉnh của khuôn mặt, ở khoảng trán.

## Pivot {#pivot}

Pivot cho biết điểm mốc nằm ở đâu trong khung sau khi cắt. 0 là mép trái hoặc trên, 1 là mép phải hoặc dưới, 0,5 là chính giữa.

| Pivot x, y | Điểm mốc nằm ở |
|---|---|
| 0,5 và 0,5 | Chính giữa khung |
| 0,5 và 0,33 | Giữa theo chiều ngang, một phần ba phía trên theo chiều dọc |
| 0 và 0 | Góc trên bên trái |

Có ba cách đặt:

- Kéo điểm xanh trong khung xem trước. Điểm tự bám vào các đường một phần ba và chính giữa.
- Bấm vào khung rồi dùng các phím mũi tên, mỗi lần 0,01.
- Gõ số vào ô, hoặc lăn chuột trên ô để tăng giảm 0,05.

Các số phần trăm quanh khung cho biết điểm chia khung thành những phần rộng bao nhiêu.

:::note[Điểm mốc không phải lúc nào cũng nằm đúng Pivot]

Phần cắt không vượt ra ngoài ảnh. Nếu khuôn mặt ở sát mép ảnh, SlideFiller đặt nó gần Pivot nhất có thể. Ở chiều mà ảnh đã được dùng hết, Pivot không có tác dụng. Xem [SlideFiller cắt như thế nào](index.md#how-it-works).

:::

## Ví dụ {#examples}

| Muốn | Thiết lập |
|---|---|
| Thẻ nhân viên, mắt ngang tầm một phần ba phía trên | Khuôn mặt, **Giữa hai mắt**, Pivot 0,5 và 0,33 |
| Khuôn mặt ở chính giữa khung tròn | Khuôn mặt, **Cả khuôn mặt**, Pivot 0,5 và 0,5 |
| Luôn giữ phần trên của ảnh | **Tỉ lệ ảnh**, Anchor y = −0,5, Pivot y = 0 |
