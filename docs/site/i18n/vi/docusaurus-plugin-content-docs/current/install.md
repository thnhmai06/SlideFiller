---
title: Tải về
---

SlideFiller không có trình cài đặt. Bạn tải một gói về, giải nén vào nơi muốn để ứng dụng rồi mở từ đó.

## Gói cài đặt {#download}

Lấy file cho hệ điều hành của bạn từ [bản phát hành mới nhất](https://github.com/thnhmai06/SlideFiller/releases/latest).

| Hệ điều hành | Bộ xử lý | File |
|---|---|---|
| Windows | Intel hoặc AMD | [`SlideFiller-win-x64-Portable.zip`](https://github.com/thnhmai06/SlideFiller/releases/latest/download/SlideFiller-win-x64-Portable.zip) |
| Windows | ARM | [`SlideFiller-win-arm64-Portable.zip`](https://github.com/thnhmai06/SlideFiller/releases/latest/download/SlideFiller-win-arm64-Portable.zip) |
| macOS | Apple silicon (dòng M) | [`SlideFiller-osx-arm64-Portable.zip`](https://github.com/thnhmai06/SlideFiller/releases/latest/download/SlideFiller-osx-arm64-Portable.zip) |
| macOS | Intel | [`SlideFiller-osx-x64-Portable.zip`](https://github.com/thnhmai06/SlideFiller/releases/latest/download/SlideFiller-osx-x64-Portable.zip) |
| Linux | Intel hoặc AMD | [`SlideFiller-linux-x64.AppImage`](https://github.com/thnhmai06/SlideFiller/releases/latest/download/SlideFiller-linux-x64.AppImage) |
| Linux | ARM | [`SlideFiller-linux-arm64.AppImage`](https://github.com/thnhmai06/SlideFiller/releases/latest/download/SlideFiller-linux-arm64.AppImage) |

## Lần mở đầu tiên {#first-launch}

Các gói chưa được ký số nên hệ điều hành sẽ hỏi trước khi mở. Chỉ tải SlideFiller từ trang ở trên.

### Windows

1. Giải nén file `.zip` vào thư mục bạn có quyền ghi, ví dụ trong thư mục người dùng của bạn. Dữ liệu của bạn cũng được lưu ở đó, nên đừng dùng thư mục mà người khác mở được.
2. Mở **SlideFiller**.
3. Nếu Windows hiện "Windows protected your PC", chọn **More info** rồi **Run anyway**.

### macOS

1. Giải nén file `.zip` và dùng Finder chuyển **SlideFiller** vào nơi bạn muốn để ứng dụng, ví dụ **Applications**. Nếu mở ngay tại chỗ vừa giải nén, ứng dụng có thể không chạy, vì macOS không cho nó lưu dữ liệu bên cạnh.
2. Nếu macOS báo ứng dụng bị hỏng hoặc không kiểm tra được, chạy lệnh này một lần trong Terminal:

   ```bash
   xattr -dr com.apple.quarantine /Applications/SlideFiller.app
   ```

   Nếu để ứng dụng ở nơi khác, hãy thay bằng đường dẫn đó.

3. Mở **SlideFiller**.

### Linux

1. Chuyển file vào thư mục bạn muốn để ứng dụng, vì dữ liệu được lưu ngay bên cạnh.
2. Cấp quyền chạy cho file:

   ```bash
   chmod +x SlideFiller-*.AppImage
   ```

3. Mở file.

## Ngôn ngữ ứng dụng {#app-language}

Lần đầu mở, ứng dụng dùng tiếng Anh. Mở **Settings** ở góc trên bên phải, chọn **Appearance**, đổi **Language** thành **Tiếng Việt**. Ngôn ngữ đổi ngay.

## Nơi lưu dữ liệu {#data}

Cài đặt, lượt chạy, nhật ký và những gì bạn đã nhập ở **Tạo mới** nằm trong một thư mục đi kèm ứng dụng. Khi cập nhật, thư mục này được giữ nguyên.

| Hệ điều hành | Thư mục |
|---|---|
| Windows | `Data`, trong thư mục bạn đã giải nén |
| macOS | `SlideFiller-Data`, bên cạnh ứng dụng |
| Linux | `SlideFiller-Data`, bên cạnh file `.AppImage` |

Để chuyển SlideFiller sang thư mục khác, USB hoặc máy khác, hãy thoát ứng dụng rồi chuyển ứng dụng cùng với thư mục này. Lượt chạy và bản nháp chỉ tìm thấy workbook và template nếu chúng nằm ở cùng đường dẫn. Thư mục có thể chứa mật khẩu ở dạng đọc được, nên đừng gửi cho người khác.

Nếu SlideFiller báo không lưu được ở đây, ứng dụng không ghi được vào bên cạnh nó. Hãy chuyển ứng dụng vào một thư mục của bạn rồi mở từ đó.

Các phiên bản đến 2.0.0-beta.1 lưu dữ liệu trong tài khoản của bạn: `%LOCALAPPDATA%\SlideFiller` trên Windows, `~/Library/Application Support/SlideFiller` trên macOS và `~/.local/share/SlideFiller` trên Linux. Phiên bản mới hơn không chuyển dữ liệu từ đó sang.

## Cách gỡ ứng dụng {#removal}

Thoát SlideFiller rồi xóa ứng dụng. Nếu không muốn giữ cài đặt, lượt chạy và nhật ký, xóa cả [thư mục dữ liệu](#data). Trên Windows, thư mục này nằm trong thư mục của ứng dụng.

Các presentation đã tạo nằm ở vị trí lưu bạn chọn. Gỡ ứng dụng không ảnh hưởng tới chúng.
