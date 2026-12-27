---
title: Installation
---

There is no installer. You download one package, unpack it where you want to keep it, and open the app from there.

## Download

Get the file for your system from the [latest release](https://github.com/thnhmai06/SlideFiller/releases/latest).

| System | Intel / AMD (x64) | ARM64 |
|---|---|---|
| 🪟&nbsp;Windows | [![x64 .zip](https://img.shields.io/badge/Download-x64%20.zip-0078D4?style=for-the-badge)](https://github.com/thnhmai06/SlideFiller/releases/latest/download/SlideFiller-win-x64-Portable.zip) | [![arm64 .zip](https://img.shields.io/badge/Download-arm64%20.zip-0078D4?style=for-the-badge)](https://github.com/thnhmai06/SlideFiller/releases/latest/download/SlideFiller-win-arm64-Portable.zip) |
| 🍎&nbsp;macOS | [![Intel .zip](https://img.shields.io/badge/Download-Intel%20.zip-111111?style=for-the-badge&logo=apple&logoColor=white)](https://github.com/thnhmai06/SlideFiller/releases/latest/download/SlideFiller-osx-x64-Portable.zip) | [![Apple silicon .zip](https://img.shields.io/badge/Download-Apple%20silicon%20.zip-111111?style=for-the-badge&logo=apple&logoColor=white)](https://github.com/thnhmai06/SlideFiller/releases/latest/download/SlideFiller-osx-arm64-Portable.zip) |
| 🐧&nbsp;Linux | [![x64 .AppImage](https://img.shields.io/badge/Download-x64%20.AppImage-E95420?style=for-the-badge&logo=linux&logoColor=white)](https://github.com/thnhmai06/SlideFiller/releases/latest/download/SlideFiller-linux-x64.AppImage) | [![arm64 .AppImage](https://img.shields.io/badge/Download-arm64%20.AppImage-E95420?style=for-the-badge&logo=linux&logoColor=white)](https://github.com/thnhmai06/SlideFiller/releases/latest/download/SlideFiller-linux-arm64.AppImage) |

On a Mac, choose *Apple silicon* for an M-series chip.

## First launch

The packages are not signed, so your system asks before it opens one. Download SlideFiller only from the page above.

### Windows

1. Unpack the `.zip` file into a folder you can write to, such as one in your user folder. Updates replace files there.
2. Open **SlideFiller**.
3. If Windows says "Windows protected your PC", choose **More info**, then **Run anyway**.

### macOS

1. Unpack the `.zip` file and move **SlideFiller** to **Applications**.
2. If macOS says that the app is damaged or cannot be checked, run this once in the Terminal:

   ```bash
   xattr -dr com.apple.quarantine /Applications/SlideFiller.app
   ```

3. Open **SlideFiller**.

### Linux

1. Allow the file to run:

   ```bash
   chmod +x SlideFiller-*.AppImage
   ```

2. Open it.

## App language

The app starts in English. To switch to Vietnamese, open **Settings** at the top right, choose **Appearance** and set **Language**. It changes at once.

## Removal

Quit SlideFiller, then delete the app. Your settings, runs and logs are in a separate folder. Delete that one too if you do not want to keep them:

| System | Folder |
|---|---|
| Windows | `%LOCALAPPDATA%\SlideFiller` |
| macOS | `~/Library/Application Support/SlideFiller` |
| Linux | `~/.local/share/SlideFiller` |

The presentations you made are in the folders you chose for them. Removing the app does not touch them.
