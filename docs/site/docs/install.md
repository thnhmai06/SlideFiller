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

1. Unpack the `.zip` file into a folder you can write to, such as one in your user folder. Your data is kept there too, so do not use a folder that others can open.
2. Open **SlideFiller**.
3. If Windows says "Windows protected your PC", choose **More info**, then **Run anyway**.

### macOS

1. Unpack the `.zip` file and move **SlideFiller** in the Finder to the place where you want to keep it, such as **Applications**. Opened where it was unpacked, it may not start, because macOS can keep it from storing its data beside itself.
2. If macOS says that the app is damaged or cannot be checked, run this once in the Terminal:

   ```bash
   xattr -dr com.apple.quarantine /Applications/SlideFiller.app
   ```

   If you put the app somewhere else, use that path.

3. Open **SlideFiller**.

### Linux

1. Move the file to the folder where you want to keep it, because its data is stored beside it.
2. Allow the file to run:

   ```bash
   chmod +x SlideFiller-*.AppImage
   ```

3. Open it.

## App language

The app starts in English. To switch to Vietnamese, open **Settings** at the top right, choose **Appearance** and set **Language**. It changes at once.

## Where your data is {#data}

Settings, runs, logs and what you have entered in **New** are in a folder that goes with the app. Updates leave it alone.

| System | Folder |
|---|---|
| Windows | `Data`, in the folder you unpacked |
| macOS | `SlideFiller-Data`, beside the app |
| Linux | `SlideFiller-Data`, beside the `.AppImage` file |

To move SlideFiller to another folder, a USB drive or another computer, quit it and move the app together with this folder. A run or draft finds its workbooks and templates only if they are at the same paths there. The folder can hold passwords in readable form, so do not pass it on.

If SlideFiller says that it cannot save here, it cannot write beside itself. Move it to one of your own folders and open it from there.

Versions up to 2.0.0-beta.1 kept their data in your user account: `%LOCALAPPDATA%\SlideFiller` on Windows, `~/Library/Application Support/SlideFiller` on macOS and `~/.local/share/SlideFiller` on Linux. Newer versions do not take it over.

## Removal

Quit SlideFiller, then delete the app. Delete the [data folder](#data) too if you do not want to keep your settings, runs and logs. On Windows it is inside the folder of the app.

The presentations you made are in the folders you chose for them. Removing the app does not touch them.
