---
title: Danh sách slide mẫu
sidebar_position: 2
---

Danh sách này chứa các **slide mẫu** của lượt chạy. Mỗi slide mẫu là một slide trong file PowerPoint, kèm dữ liệu và thiết lập thay thế của riêng nó.

Phần lớn lượt chạy chỉ cần một slide mẫu. Bạn cần nhiều hơn khi muốn làm nhiều thứ cùng lúc, ví dụ vừa làm thẻ nhân viên vừa làm giấy khen cho cùng một danh sách.

![Danh sách với hai slide mẫu](/img/vi/template-slides.png)

## Các phần {#parts}

| Số | Phần | Dùng để |
|---|---|---|
| 1 | **Các slide mẫu (n)** | Cho biết có bao nhiêu slide mẫu |
| 2 | **Tìm slide mẫu** | [Thu gọn danh sách](#search) |
| 3 | [Slide mẫu](template-slide/index.md) | Bấm để mở và thiết lập |
| 4 | Vùng kéo thả và **Thêm file mẫu** | [Thêm slide mẫu](#add) |

## Thêm slide mẫu {#add}

Kéo file mẫu từ File Explorer hoặc Finder vào cửa sổ, hoặc bấm **Thêm file mẫu**. Bạn thêm được nhiều file một lúc. Slide mẫu vừa thêm tự mở ra ở bước 1.

<video src="/SlideFiller/docs/vi/img/vi/drop-files.mp4" controls muted loop playsinline preload="metadata" aria-label="Kéo một file mẫu rồi một file dữ liệu vào cửa sổ"></video>

**Dùng thêm một slide của file đã có.** Bấm **Thêm file mẫu** và chọn file đó trong danh sách hiện ra. Ứng dụng chọn sẵn slide đầu tiên chưa dùng. File đã dùng hết slide thì không có trong danh sách. Muốn tìm file khác trên máy, bấm **Chọn file khác…** ở cuối.

### Kéo file dữ liệu vào cửa sổ {#drop-data}

File dữ liệu được thêm vào slide mẫu đang mở, và slide mẫu đó chuyển sang [bước 2](template-slide/data.md). Bạn thả được ở bất kỳ chỗ nào trong cửa sổ.

Nếu thả cả file mẫu lẫn file dữ liệu cùng lúc, file mẫu được thêm trước, rồi file dữ liệu vào slide mẫu vừa tạo.

## Tìm slide mẫu {#search}

Gõ vài chữ của tên file. Không cần gõ dấu hay gõ đủ chữ: *tns* cũng tìm ra *TheNhanSu*. Bấm × hoặc nhấn <kbd>Esc</kbd> để xem lại tất cả.

## Chép thiết lập sang slide mẫu khác {#copy}

Khi nhiều slide mẫu dùng chung dữ liệu, bạn chỉ cần thiết lập một lần.

1. Thiết lập xong một slide mẫu.
2. Bấm nút **Chép sang…** trên dòng tiêu đề của nó.
3. Đánh dấu những slide mẫu cần nhận, hoặc **Chọn tất cả**.
4. Bấm **Chép thiết lập**.

| Phần được chép | Điều xảy ra ở slide mẫu nhận |
|---|---|
| Dữ liệu | File dữ liệu, trang tính và hàng đã chọn thay cho dữ liệu cũ |
| Thay thế Văn bản, Thay thế Hình ảnh | Toàn bộ thiết lập cũ ở bước 3 và 4 bị thay. Chỗ điền và khung ảnh trùng tên nhận thiết lập mới. Những cái còn lại trở về trống, kể cả khi bạn đã thiết lập |
| **Thay cả trong ghi chú** | Được chép theo |

Bản thân slide của slide mẫu nhận không thay đổi. Nếu nó đã có thiết lập, ứng dụng hỏi lại trước khi ghi đè.

Nút **Chép sang…** chỉ bấm được khi có từ hai slide mẫu trở lên, và slide mẫu này đã có gì đó để chép. Slide mẫu có file đang được đọc hoặc không đọc được thì chưa nhận được.

## Bỏ slide mẫu {#remove}

Bấm nút thùng rác trên dòng tiêu đề. Dữ liệu và thiết lập thay thế của slide mẫu đó bị xóa theo, nên ứng dụng hỏi lại nếu bạn đã thiết lập gì. File trên máy vẫn còn.

## Khi bạn sửa file ở chương trình khác {#changed-files}

Khi bạn sửa file mẫu hoặc file dữ liệu rồi quay lại cửa sổ SlideFiller, ứng dụng đọc lại file và báo cho bạn. Các thiết lập vẫn còn.

File đang báo lỗi, ví dụ vì không tìm thấy, không tự được đọc lại. Bấm **Thử lại** ở file đó.

## Thông báo {#messages}

Các thông báo này tự biến mất sau vài giây.

| Thông báo | Ý nghĩa |
|---|---|
| Mở hoặc thêm một slide mẫu trước | Bạn thả file dữ liệu khi không có slide mẫu nào đang mở |
| Mọi slide của … đang được sử dụng | File mẫu này không còn slide nào để thêm. Trong một lượt chạy, mỗi slide chỉ dùng một lần |
| Bỏ qua … file không phải mẫu hay dữ liệu | Có file không đúng loại, hoặc có thư mục |
| Bỏ qua … file dữ liệu đã có trong danh sách | Slide mẫu đang mở đã có file đó |
| Đã đọc lại … vừa được sửa | File vừa được sửa ở chương trình khác |
