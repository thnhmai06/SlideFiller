---
title: Cài đặt
sidebar_position: 2
---

SlideFiller không có trình cài đặt. Bạn tải xuống một gói, giải nén vào nơi muốn để ứng dụng rồi mở từ đó.

## Gói cài đặt {#download}

Tải xuống gói cho hệ điều hành của bạn từ [trang Tải xuống](https://thnhmai06.github.io/SlideFiller/vi/download/).

Trên máy Mac, chọn *Apple silicon* nếu máy dùng chip dòng M. SlideFiller cần macOS 14 (Sonoma) trở lên.

Trên Windows, SlideFiller cần Windows 10 bản 1903 trở lên, hoặc Windows 11. Máy cũng cần Microsoft Edge WebView2. Windows 11 đã có sẵn, và hầu hết máy Windows 10 cũng có. Nếu máy bạn chưa có, tải về từ [Microsoft](https://developer.microsoft.com/microsoft-edge/webview2/).

Trên Linux, SlideFiller cần glibc 2.35 trở lên và WebKitGTK 4.1. Để xem phiên bản glibc, chạy `ldd --version` trong cửa sổ terminal. Trên Ubuntu và Debian, cài WebKitGTK bằng `sudo apt install libwebkit2gtk-4.1-0`. Các bản phân phối khác có thể đặt tên gói khác.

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

Để chuyển SlideFiller sang thư mục khác, USB hoặc máy khác, hãy thoát ứng dụng rồi chuyển ứng dụng cùng với thư mục này. Lượt chạy và bản nháp chỉ tìm thấy file dữ liệu và file mẫu nếu chúng nằm ở cùng đường dẫn. Thư mục có thể chứa mật khẩu ở dạng đọc được, nên đừng gửi cho người khác.

Nếu SlideFiller báo không lưu được ở vị trí hiện tại, ứng dụng không ghi được vào bên cạnh nó. Hãy chuyển ứng dụng vào một thư mục của bạn rồi mở từ đó.

Các phiên bản đến 2.0.0-beta.1 lưu dữ liệu trong tài khoản của bạn: `%LOCALAPPDATA%\SlideFiller` trên Windows, `~/Library/Application Support/SlideFiller` trên macOS và `~/.local/share/SlideFiller` trên Linux. Phiên bản mới hơn không chuyển dữ liệu từ đó sang.

## Cách gỡ ứng dụng {#removal}

Mọi dữ liệu của SlideFiller nằm trong [thư mục dữ liệu](#data). Thoát ứng dụng rồi xóa thư mục đó là toàn bộ dữ liệu của nó được xóa.

1. Thoát SlideFiller. Nếu ứng dụng đang nằm ở khay, chọn **Thoát** trong menu ở đó.
2. Xóa ứng dụng.
3. Nếu không muốn giữ cài đặt, lượt chạy và nhật ký, xóa cả [thư mục dữ liệu](#data). Trên Windows, thư mục này nằm trong thư mục của ứng dụng nên đã mất theo.

Một vài thứ nhỏ còn lại trong tài khoản của bạn. Chúng không chứa dữ liệu nào của bạn. Để lại cũng không sao; muốn sạch hẳn thì xóa:

| Hệ điều hành | Còn lại |
|---|---|
| Windows | Thư mục `%LOCALAPPDATA%\SlideFiller` và một mục trong registry: `HKEY_CURRENT_USER\Software\Classes\AppUserModelId\com.thnhmai06.slidefiller` |
| macOS | Thư mục `~/Library/Application Support/SlideFiller` |
| Linux | Mục trong menu ứng dụng `~/.local/share/applications/com.thnhmai06.slidefiller.desktop`, biểu tượng `~/.local/share/icons/hicolor/128x128/apps/com.thnhmai06.slidefiller.png`, và thư mục `~/.local/share/SlideFiller` |

Nếu từng dùng bản 2.0.0-beta.1 trở về trước, thư mục `SlideFiller` ở trên còn chứa cài đặt và lượt chạy của bản đó.

Các phiên bản đến 2.0.0-beta.2 còn tạo thư mục `%LOCALAPPDATA%\com.thnhmai06.slidefiller` trên Windows và `~/.local/share/com.thnhmai06.slidefiller` trên Linux. Nếu thư mục đó vẫn còn, bạn có thể xóa.

Các file trình chiếu đã tạo nằm ở vị trí lưu bạn chọn. Gỡ ứng dụng không ảnh hưởng tới chúng.
