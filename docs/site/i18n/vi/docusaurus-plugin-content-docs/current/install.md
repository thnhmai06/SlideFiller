---
title: Tải về
---

SlideFiller không có trình cài đặt. Bạn tải một gói về, giải nén vào nơi muốn để ứng dụng rồi mở từ đó.

## Gói cài đặt {#download}

Lấy file cho hệ điều hành của bạn từ [bản phát hành mới nhất](https://github.com/thnhmai06/SlideFiller/releases/latest).

| Hệ điều hành | Intel / AMD (x64) | ARM64 |
|---|---|---|
| 🪟&nbsp;Windows | [![x64 .zip](https://img.shields.io/badge/T%E1%BA%A3i%20v%E1%BB%81-x64%20.zip-0078D4?style=for-the-badge)](https://github.com/thnhmai06/SlideFiller/releases/latest/download/SlideFiller-win-x64-Portable.zip) | [![arm64 .zip](https://img.shields.io/badge/T%E1%BA%A3i%20v%E1%BB%81-arm64%20.zip-0078D4?style=for-the-badge)](https://github.com/thnhmai06/SlideFiller/releases/latest/download/SlideFiller-win-arm64-Portable.zip) |
| 🍎&nbsp;macOS | [![Intel .zip](https://img.shields.io/badge/T%E1%BA%A3i%20v%E1%BB%81-Intel%20.zip-111111?style=for-the-badge&logo=apple&logoColor=white)](https://github.com/thnhmai06/SlideFiller/releases/latest/download/SlideFiller-osx-x64-Portable.zip) | [![Apple silicon .zip](https://img.shields.io/badge/T%E1%BA%A3i%20v%E1%BB%81-Apple%20silicon%20.zip-111111?style=for-the-badge&logo=apple&logoColor=white)](https://github.com/thnhmai06/SlideFiller/releases/latest/download/SlideFiller-osx-arm64-Portable.zip) |
| 🐧&nbsp;Linux | [![x64 .AppImage](https://img.shields.io/badge/T%E1%BA%A3i%20v%E1%BB%81-x64%20.AppImage-E95420?style=for-the-badge&logo=linux&logoColor=white)](https://github.com/thnhmai06/SlideFiller/releases/latest/download/SlideFiller-linux-x64.AppImage) | [![arm64 .AppImage](https://img.shields.io/badge/T%E1%BA%A3i%20v%E1%BB%81-arm64%20.AppImage-E95420?style=for-the-badge&logo=linux&logoColor=white)](https://github.com/thnhmai06/SlideFiller/releases/latest/download/SlideFiller-linux-arm64.AppImage) |

Trên máy Mac, chọn *Apple silicon* nếu máy dùng chip dòng M.

## Lần mở đầu tiên {#first-launch}

Các gói chưa được ký số nên hệ điều hành sẽ hỏi trước khi mở. Chỉ tải SlideFiller từ trang ở trên.

### Windows

1. Giải nén file `.zip` vào thư mục bạn có quyền ghi, ví dụ trong thư mục người dùng của bạn. Khi cập nhật, ứng dụng sẽ thay các file ở đó.
2. Mở **SlideFiller**.
3. Nếu Windows hiện "Windows protected your PC", chọn **More info** rồi **Run anyway**.

### macOS

1. Giải nén file `.zip` và chuyển **SlideFiller** vào **Applications**.
2. Nếu macOS báo ứng dụng bị hỏng hoặc không kiểm tra được, chạy lệnh này một lần trong Terminal:

   ```bash
   xattr -dr com.apple.quarantine /Applications/SlideFiller.app
   ```

3. Mở **SlideFiller**.

### Linux

1. Cấp quyền chạy cho file:

   ```bash
   chmod +x SlideFiller-*.AppImage
   ```

2. Mở file.

## Ngôn ngữ ứng dụng {#app-language}

Lần đầu mở, ứng dụng dùng tiếng Anh. Mở **Settings** ở góc trên bên phải, chọn **Appearance**, đổi **Language** thành **Tiếng Việt**. Ngôn ngữ đổi ngay.

## Cách gỡ ứng dụng {#removal}

Thoát SlideFiller rồi xóa ứng dụng. Cài đặt, lượt chạy và nhật ký nằm trong một thư mục riêng. Nếu không muốn giữ, xóa cả thư mục đó:

| Hệ điều hành | Thư mục |
|---|---|
| Windows | `%LOCALAPPDATA%\SlideFiller` |
| macOS | `~/Library/Application Support/SlideFiller` |
| Linux | `~/.local/share/SlideFiller` |

Các presentation đã tạo nằm ở vị trí lưu bạn chọn. Gỡ ứng dụng không ảnh hưởng tới chúng.
