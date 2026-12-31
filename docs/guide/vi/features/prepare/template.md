---
title: File mẫu
sidebar_position: 2
---

**File mẫu** là một file PowerPoint bình thường. Với mỗi hàng dữ liệu, SlideFiller chép một slide của file này rồi thay chữ và ảnh trên bản chép.

![Slide mẫu với bốn chỗ điền và một ảnh tròn](/img/vi/template.png)

## Loại file dùng được {#supported-files}

`.pptx` và `.potx`. SlideFiller không nhận file có macro (`.pptm`) và file có mật khẩu.

## Các bước làm mẫu {#template-slide}

1. Thiết kế slide trong PowerPoint đúng như bạn muốn, với nội dung ví dụ.
2. Thay mỗi đoạn chữ sẽ thay đổi bằng một [chỗ điền](#text-placeholders), ví dụ đổi *Nguyễn Thu Hà* thành `{{{Họ tên}}}`.
3. Chèn một ảnh bất kỳ vào chỗ cần [ảnh](#pictures).
4. Đặt tên cho các ảnh đó.
5. Lưu file.

File có thể có nhiều slide. Bạn chọn slide cần dùng trong ứng dụng, và một lượt chạy dùng được nhiều slide.

## Chỗ điền {#text-placeholders}

**Chỗ điền** là một cái tên đặt trong ba cặp ngoặc nhọn, ví dụ `{{{Họ tên}}}`. Khi chạy, cả cụm đó được thay bằng nội dung lấy từ file dữ liệu.

- Đặt tên giống tên cột thì thiết lập nhanh hơn, nhưng không bắt buộc.
- Tên có dấu và khoảng trắng đều được. Tên không được có dấu chấm và không được xuống dòng.
- Chữ hoa và chữ thường được coi như nhau.
- Hai cặp ngoặc, như `{{Họ tên}}`, cũng dùng được và cho kết quả giống hệt.

**Định dạng.** Định dạng chỗ điền như chữ bình thường. Nội dung điền vào lấy font, cỡ và màu của chữ cái đầu tiên trong tên. Bạn đặt được chữ khác ở trước và sau, ví dụ `Chào {{{Họ tên}}}!`.

**Chỗ đặt được chỗ điền:**

| Được | Không được |
|---|---|
| Hộp văn bản, hình vẽ | Bố cục (layout) và slide master |
| Ô của bảng | Tên chuỗi dữ liệu và tên danh mục của biểu đồ |
| SmartArt | Văn bản thay thế (alt text) của ảnh |
| Tiêu đề, nhãn và hộp chữ của biểu đồ | |
| Ghi chú của slide, khi bật [**Thay cả trong ghi chú**](../new/template-slide/texts.md#notes) | |

## Hình ảnh {#pictures}

Chèn một ảnh bất kỳ vào chỗ cần ảnh. SlideFiller chỉ giữ lại vị trí, kích thước và hình dạng của nó, nên ảnh gì cũng được.

- **Muốn ảnh tròn**, bấm vào ảnh rồi chọn **Picture Format > Crop > Crop to Shape** và chọn hình tròn.
- **Hình vẽ được tô bằng ảnh** cũng dùng được.
- **Đặt tên cho ảnh** để dễ nhận ra trong ứng dụng. Mở **Home > Arrange > Selection Pane**, bấm đúp vào tên như *Picture 7* rồi gõ tên mới, ví dụ *Ảnh*.
- **Các ảnh cùng tên** trên một slide nhận cùng một ảnh.

Ảnh có sẵn trên mẫu sẽ hiện trên slide của những hàng không có ảnh. Vì vậy nên dùng một hình trung tính, ví dụ hình bóng người màu xám.

## Những gì còn trên slide tạo ra {#content-of-the-made-slides}

Mỗi slide là một bản chép đầy đủ. Bố cục, hiệu ứng, biểu đồ, SmartArt và ghi chú đều còn, và bạn sửa tiếp được trong PowerPoint. Hai thứ bị bỏ:

- nhận xét (comment)
- liên kết tới slide khác trong file mẫu, vì file mới không có những slide đó. Bạn sẽ thấy một [cảnh báo](../../troubleshooting.md#slide-links-removed). Liên kết tới trang web vẫn còn.

## Nội dung thay đổi theo dữ liệu {#placeholder-syntax}

Phần này dành cho mẫu cần nhiều hơn việc thay chữ. Phần lớn mẫu chỉ cần `{{{Họ tên}}}`, và bạn có thể bỏ qua.

Chỗ điền theo cách viết [Mustache](https://mustache.github.io/mustache.5.html), một cách viết mẫu phổ biến.

| Viết | Kết quả |
|---|---|
| `{{{Tên}}}` | Nội dung của ô |
| `{{#Tên}}…{{/Tên}}` | Đoạn ở giữa, chỉ hiện khi ô có nội dung |
| `{{^Tên}}…{{/Tên}}` | Đoạn ở giữa, chỉ hiện khi ô trống |
| `{{{.}}}` | Nội dung hiện tại, dùng bên trong một đoạn như trên |
| `{{{Địa chỉ.City}}}` | Một phần của ô có nhiều phần |
| `{{!ghi chú}}` | Không hiện gì. Đây là lời nhắc cho riêng bạn |

Phần mở và đóng một đoạn chỉ có hai cặp ngoặc. Nếu viết ba cặp, đoạn đó không được ẩn đi hay lặp lại.

### Hiện hoặc ẩn một đoạn {#conditional-text}

Bạn muốn ghi *Gọi 0912 345 678*, còn ai không có số thì ghi *Chưa có số*:

```text
{{#SĐT}}Gọi {{{.}}}{{/SĐT}}{{^SĐT}}Chưa có số{{/SĐT}}
```

| Ô *SĐT* | Trên slide |
|---|---|
| 0912 345 678 | Gọi 0912 345 678 |
| *(trống)* | Chưa có số |

Bên trong đoạn, viết `{{{.}}}` thay vì lặp lại tên. Trong ứng dụng, `SĐT` vẫn chỉ là một chỗ điền, bạn gắn cột một lần.

:::caution[Dấu phẩy tạo thành danh sách]

Ô có dấu phẩy được tách thành [danh sách](#lists), và đoạn lặp lại cho từng mục. Với ô `12 Lê Lợi, Huế`, `{{#Địa chỉ}}Địa chỉ: {{{.}}}{{/Địa chỉ}}` cho ra `Địa chỉ: 12 Lê LợiĐịa chỉ: Huế`.

Với nội dung có thể có dấu phẩy, như địa chỉ, hãy để một cột khác quyết định. Thêm cột *Có địa chỉ*, ghi *có* ở những hàng có địa chỉ, rồi viết:

```text
{{#Có địa chỉ}}Địa chỉ: {{{Địa chỉ}}}{{/Có địa chỉ}}
```

Đừng dùng `{{{Địa chỉ}}}` cùng với `{{#Địa chỉ}}` hoặc `{{^Địa chỉ}}` trong một hộp văn bản nếu ô có thể có dấu phẩy. Khi đó địa chỉ không hiện ra thành chữ.

:::

### Danh sách {#lists}

Viết các mục trong một ô, cách nhau bằng dấu phẩy, ví dụ `Figma, Sketch, Blender`. Trên slide, viết:

```text
{{#Công cụ}}• {{{.}}} {{/Công cụ}}
```

Kết quả là `• Figma • Sketch • Blender`. Đoạn ở giữa lặp lại cho từng mục.

Ô có dấu hai chấm thì không được tách thành danh sách.

### Ô có nhiều phần {#json-fields}

Nếu file dữ liệu được xuất từ một phần mềm khác, một ô có thể chứa nhiều phần viết theo kiểu JSON, ví dụ `{"City": "Huế", "Country": "Việt Nam"}`. Khi cột đó điền vào `Địa chỉ`, `{{{Địa chỉ.City}}}` cho ra *Huế*.

Vì dấu chấm có nghĩa riêng như vậy, tên chỗ điền không được có dấu chấm. Với cột tên *S.T.T*, hãy viết `{{{STT}}}` trên slide rồi gắn cột *S.T.T* vào đó.

## Khi dấu ngoặc vẫn còn trên slide {#unreplaced-text}

Mở slide đã tạo mà vẫn thấy `{{{Họ tên}}}` thì kiểm tra theo thứ tự:

1. **Dấu ngoặc có đủ và khớp không.** Nếu một đoạn có `{{#Tên}}` mà thiếu `{{/Tên}}`, cả hộp văn bản được giữ nguyên.
2. **Chỗ điền có nằm trong ghi chú không.** Bật [**Thay cả trong ghi chú**](../new/template-slide/texts.md#notes) ở bước 3.
3. **Chỗ điền có nằm trong bố cục hoặc slide master không.** Chuyển nó ra chính slide đó.
