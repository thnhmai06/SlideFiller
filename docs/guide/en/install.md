---
title: Installation
sidebar_position: 2
---

SlideFiller has no installer. You download one package, unpack it where you want to keep the app, and open it from there.

## Download {#download}

Get the package for your operating system from the [download page](https://thnhmai06.github.io/SlideFiller/download/).

On a Mac, choose *Apple silicon* if it has an M-series chip. SlideFiller needs macOS 14 (Sonoma) or later.

On Windows, SlideFiller needs Windows 10 version 1903 or later, or Windows 11. It also needs Microsoft Edge WebView2. Windows 11 has it, and so do most Windows 10 computers. If yours doesn't, install it from [Microsoft](https://developer.microsoft.com/microsoft-edge/webview2/).

On Linux, SlideFiller needs glibc 2.35 or later and WebKitGTK 4.1. To see your glibc version, run `ldd --version` in a terminal. On Ubuntu and Debian, install WebKitGTK with `sudo apt install libwebkit2gtk-4.1-0`. Other distributions may name the package differently.

## First launch {#first-launch}

The packages aren't signed, so your operating system asks before it opens one. Download SlideFiller only from the page above.

### Windows

1. Unpack the `.zip` file into a folder you can write to, such as one in your user folder. Your data is saved there too, so don't use a folder that others can open.
2. Open **SlideFiller**.
3. If Windows shows "Windows protected your PC", choose **More info**, then **Run anyway**.

### macOS

1. Unpack the `.zip` file and use the Finder to move **SlideFiller** to where you want to keep the app, such as **Applications**. If you open it right where you unpacked it, it might not run, because macOS doesn't let it save data beside itself.
2. If macOS says the app is damaged or can't be checked, run this command once in the Terminal:

   ```bash
   xattr -dr com.apple.quarantine /Applications/SlideFiller.app
   ```

   If you keep the app somewhere else, use that path instead.

3. Open **SlideFiller**.

### Linux

1. Move the file to the folder where you want to keep the app, because your data is saved right beside it.
2. Allow the file to run:

   ```bash
   chmod +x SlideFiller-*.AppImage
   ```

3. Open the file.

## App language {#app-language}

The first time you open it, the app is in English. To switch to Vietnamese, open **Settings** at the top right, choose **Appearance**, and set **Language** to **Tiếng Việt**. The language changes at once.

## Where your data is saved {#data}

Settings, runs, logs and what you've entered in **New** are in a folder that goes with the app. Updates keep this folder.

| Operating system | Folder |
|---|---|
| Windows | `Data`, in the folder you unpacked |
| macOS | `SlideFiller-Data`, beside the app |
| Linux | `SlideFiller-Data`, beside the `.AppImage` file |

To move SlideFiller to another folder, a USB drive or another computer, quit the app and move it together with this folder. Runs and drafts find their data files and template files only if those are at the same paths. The folder can hold passwords in readable form, so don't send it to anyone.

If SlideFiller says it can't save in its current location, it can't write beside itself. Move the app to one of your own folders and open it from there.

Versions up to 2.0.0-beta.1 saved data in your user account: `%LOCALAPPDATA%\SlideFiller` on Windows, `~/Library/Application Support/SlideFiller` on macOS and `~/.local/share/SlideFiller` on Linux. Newer versions don't move data over from there.

## Remove the app {#removal}

All of SlideFiller's data is in its [data folder](#data). Quit the app and delete that folder, and all its data is gone.

1. Quit SlideFiller. If the app is in the tray, choose **Quit** in its menu there.
2. Delete the app.
3. If you don't want to keep your settings, runs and logs, delete the [data folder](#data) too. On Windows, it's inside the app's folder, so it's already gone.

A few small things stay in your user account. They hold none of your data. It's fine to leave them. To remove everything, delete them:

| Operating system | What's left |
|---|---|
| Windows | The folder `%LOCALAPPDATA%\SlideFiller` and one registry entry: `HKEY_CURRENT_USER\Software\Classes\AppUserModelId\com.thnhmai06.slidefiller` |
| macOS | The folder `~/Library/Application Support/SlideFiller` |
| Linux | The app menu entry `~/.local/share/applications/com.thnhmai06.slidefiller.desktop`, the icon `~/.local/share/icons/hicolor/128x128/apps/com.thnhmai06.slidefiller.png`, and the folder `~/.local/share/SlideFiller` |

If you ever used version 2.0.0-beta.1 or earlier, the `SlideFiller` folder above also holds that version's settings and runs.

Versions up to 2.0.0-beta.2 also made the folder `%LOCALAPPDATA%\com.thnhmai06.slidefiller` on Windows and `~/.local/share/com.thnhmai06.slidefiller` on Linux, which you can delete if it's still there.

The presentations you made are in the save folders you chose. Removing the app doesn't affect them.
