---
title: Cài ứng dụng
sidebar_position: 2
---

SlideFiller không có trình cài đặt. Bạn tải một gói về, giải nén vào nơi muốn để ứng dụng rồi mở từ đó.

## Gói cài đặt {#download}

Lấy file cho hệ điều hành của bạn từ [bản phát hành mới nhất](https://github.com/thnhmai06/SlideFiller/releases/latest).

| Hệ điều hành | Intel / AMD (x64) | ARM64 |
|---|---|---|
| 🪟&nbsp;Windows | [![x64 .zip](https://img.shields.io/badge/T%E1%BA%A3i%20v%E1%BB%81-x64%20.zip-0078D4?style=for-the-badge)](https://github.com/thnhmai06/SlideFiller/releases/latest/download/SlideFiller-win-x64-Portable.zip) | [![arm64 .zip](https://img.shields.io/badge/T%E1%BA%A3i%20v%E1%BB%81-arm64%20.zip-0078D4?style=for-the-badge)](https://github.com/thnhmai06/SlideFiller/releases/latest/download/SlideFiller-win-arm64-Portable.zip) |
| 🍎&nbsp;macOS | [![Intel .zip](https://img.shields.io/badge/T%E1%BA%A3i%20v%E1%BB%81-Intel%20.zip-111111?style=for-the-badge&logoColor=white)](https://github.com/thnhmai06/SlideFiller/releases/latest/download/SlideFiller-osx-x64-Portable.zip) | [![Apple silicon .zip](https://img.shields.io/badge/T%E1%BA%A3i%20v%E1%BB%81-Apple%20silicon%20.zip-111111?style=for-the-badge&logoColor=white)](https://github.com/thnhmai06/SlideFiller/releases/latest/download/SlideFiller-osx-arm64-Portable.zip) |
| 🐧&nbsp;Linux | [![x64 .AppImage](https://img.shields.io/badge/T%E1%BA%A3i%20v%E1%BB%81-x64%20.AppImage-E95420?style=for-the-badge&logo=linux&logoColor=white)](https://github.com/thnhmai06/SlideFiller/releases/latest/download/SlideFiller-linux-x64.AppImage) | [![arm64 .AppImage](https://img.shields.io/badge/T%E1%BA%A3i%20v%E1%BB%81-arm64%20.AppImage-E95420?style=for-the-badge&logo=linux&logoColor=white)](https://github.com/thnhmai06/SlideFiller/releases/latest/download/SlideFiller-linux-arm64.AppImage) |

Trên máy Mac, chọn *Apple silicon* nếu máy dùng chip dòng M. SlideFiller cần macOS 14 (Sonoma) trở lên.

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

1. Thoát SlideFiller. Nếu ứng dụng đang nằm ở khay, chọn **Thoát** trong menu ở đó.
2. Xóa ứng dụng.
3. Nếu không muốn giữ cài đặt, lượt chạy và nhật ký, xóa cả [thư mục dữ liệu](#data). Trên Windows, thư mục này nằm trong thư mục của ứng dụng nên đã mất theo.

Một vài thứ nhỏ còn lại trong tài khoản của bạn. Để lại cũng không sao; muốn sạch hẳn thì xóa:

| Hệ điều hành | Còn lại |
|---|---|
| Windows | Thư mục `%LOCALAPPDATA%\com.thnhmai06.slidefiller` và `%LOCALAPPDATA%\SlideFiller`, cùng một mục trong registry: `HKEY_CURRENT_USER\Software\Classes\AppUserModelId\com.thnhmai06.slidefiller` |
| macOS | Thư mục `~/Library/Application Support/SlideFiller` |
| Linux | Mục trong menu ứng dụng `~/.local/share/applications/com.thnhmai06.slidefiller.desktop`, biểu tượng `~/.local/share/icons/hicolor/128x128/apps/com.thnhmai06.slidefiller.png`, và các thư mục `~/.local/share/com.thnhmai06.slidefiller`, `~/.local/share/SlideFiller` |

Nếu từng dùng bản 2.0.0-beta.1 trở về trước, thư mục `SlideFiller` ở trên còn chứa cài đặt và lượt chạy của bản đó.

Các file trình chiếu đã tạo nằm ở vị trí lưu bạn chọn. Gỡ ứng dụng không ảnh hưởng tới chúng.
