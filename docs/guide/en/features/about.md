---
title: About
sidebar_position: 5
---

The **About** window shows which version you're using, helps you update, and links to the project's pages. Open it with the i button in the upper-right corner. The button has a dot when there's an update.

![The About window](/img/en/about.png)

## Parts {#parts}

| No. | Part | Use it to |
|---|---|---|
| 1 | **About**, **Documentation**, **Source code** | Open the matching page in your browser |
| 1 | **Report an issue** | Open a new report on GitHub, with your version and operating system filled in. See [Report a bug](../faq.md#bug-reports) |
| 2 | **Current version** | The version number and release date, with a label that says **Stable** or **Pre-release**. Mention the number when you ask for help |
| 3 | [Update card](#update-card) | Check for and install new versions |
| 4 | **Support** | Support the author through GitHub Sponsors or Ko-fi |
| 5 | **Credits** | The people who made the app |

## Update the app {#updates}

By default, the app checks for updates when it starts and every six hours, and downloads new versions itself. When a new version is ready, you only need to restart:

- Click **Restart** in **About**. The run in progress is paused, and the finished slides are saved. After the app opens again, go to **Progress** and click **Resume**.
- Or keep working. The new version is installed the next time you open the app.

### Update card {#update-card}

| The card says | You can |
|---|---|
| **You're on the latest version** | Click **Check again** |
| **Updates not checked** | Click **Check** |
| **Checking for updates…** | Wait a moment |
| **New version: …** | Click **Update** to download it. **What's new** lists the changes, in English |
| **Downloading the update…** | Wait. The progress bar shows how far it is |
| **Restart to apply** | Click **Restart** |
| **Couldn't check for updates**, **Couldn't download the update** | Check your network connection and click **Try again** |

### Automatic updates {#manual-updates}

Turn off **Update automatically** if you want to decide yourself, for example on a metered connection. The app then doesn't check on its own. Click **Check** when it suits you.

### Update channel {#update-channel}

Choose the channel in the list on the update card.

| Channel | You get |
|---|---|
| **Stable** | Only finished versions |
| **Pre-release** | Also early versions to try out. You get new features first, but they might still have bugs |

If you haven't chosen a channel, it follows the version you're using. When you change the channel, the app checks right away.

Switching from **Pre-release** back to **Stable** doesn't install an older version. You keep your current version until a newer stable version is available.

You can't change the channel while an update is downloading or while the app is waiting to restart.

### When an update fails {#update-problems}

Updates come from GitHub. Check your network connection and the [proxy](../settings.md#proxy). If it still doesn't work, [download the latest package](../install.md#download) and replace the old one. The data folder is separate, so your settings and runs stay. On Windows, keep the `Data` folder.

## SlideGenerator users {#slidegenerator-users}

SlideFiller 2 is the new name of SlideGenerator. Runs and settings from version 1 don't carry over. The presentations you created are normal files, so you can still use them.
