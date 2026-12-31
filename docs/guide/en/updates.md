---
title: Updates
---

SlideFiller looks for a new version when it starts and every six hours, and downloads it. When it is ready and you are in another window, you get a notification. The update is installed when the app restarts.

To restart right away, open **About** at the top right and click **Restart**. Runs that are at work are paused and their finished slides saved. Resume them afterwards.

![The About window](/img/en/about.png)

## Update card

The card in **About** shows how things stand, with one button for the next step:

| Card | Button |
|---|---|
| **You're on the latest version** | **Check again** looks once more. The time of the last check is below |
| **Updates not checked** | **Check** |
| **New version: …**, with its size and date | **Update** downloads it. **What's new** lists the changes |
| **Downloading the update…** | None. A bar shows how far it is |
| **Restart to apply** | **Restart** |
| **Couldn't check for updates**, **Couldn't download the update** | **Try again** |

## Update channel

Choose the channel in the list on the update card in **About**:

- **Stable** offers finished versions only.
- **Pre-release** offers these and the pre-releases, which come sooner but may still have bugs.

Until you choose, the channel matches the version you run: **Pre-release** for a pre-release, **Stable** otherwise. A change checks for an update at once. Going back to **Stable** never installs an older version: a pre-release you already use stays until a newer finished version is out.

The channel cannot be changed while an update downloads or waits for the restart.

## Manual updates

Switch off **Update automatically** in **About**. You can still click **Check** there and download a new version when it suits you.

## Update problems

The updates come from GitHub Releases. If the app cannot reach them, check your connection and the proxy in the [settings](settings.md#network). You can always [download the newest package](install.md#download) and replace the old one. Your settings and runs are kept in another folder and stay.

## Other parts of About

- **Current version** is what to name when you ask for help. The label beside it says whether it is a **Stable** version or a **Pre-release**.
- **Folder** and **Log file** show where the app keeps its data. Click a path to copy it, or **Show** to go there.
- **Report an issue** opens a new report on GitHub with your version and system filled in. See [Bug reports](faq.md#bug-reports).
- **About**, **Documentation** and **Source code** open their pages in your browser. The copyright line at the end opens the licence.

## SlideGenerator users

SlideFiller 2 is the new name of SlideGenerator. Runs, settings and exported configurations of version 1 are not carried over. Presentations you made with it are normal files and keep working.
