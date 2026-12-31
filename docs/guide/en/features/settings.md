---
title: Settings
sidebar_position: 5
---

Open **Settings** with the gear button in the upper-right corner, or press <kbd>Ctrl</kbd>+<kbd>,</kbd>. The default values suit most people, so change them only when you have a reason.

![The Settings window](/img/en/settings.png)

## Parts {#settings-window}

| No. | Part | Use it to |
|---|---|---|
| 1 | Groups | Click to switch groups. A dot next to a name means the group has unsaved changes |
| 2 | **Restore defaults** | Put **Network**, **Performance**, and **Preview** back to their defaults, after you confirm. **Appearance** doesn't change |
| 3 | **Discard changes** | Drop what you haven't saved |
| 4 | **Save** | Apply the changes, including to the run in progress |

Settings under **Appearance** take effect right away, without **Save**. For the other groups, click **Save**. If you close the window with unsaved changes, the app asks whether to save them.

## Appearance {#appearance}

| Setting | Default | What it does |
|---|---|---|
| **Language** | English | English or Vietnamese |
| **Theme** | System | **Light**, **Dark**, or **System** to follow your computer |
| **Close to tray** (macOS: **Close to Dock**) | Off | When on, the app [keeps running](../interface.md#closing) after you close the window |
| **Turn off motion** | Off | When on, everything changes at once. Only the opening screen and the logo still move |

On some Linux computers without a system tray, you can't turn on **Close to tray**.

## Network {#network}

### Retries {#retries}

When a picture fails to download, SlideFiller waits a moment and tries again.

| Setting | Default | What it does |
|---|---|---|
| **Number of retries** | 3 | Extra tries for each picture. 0 means no retries |
| **Download timeout (seconds)** | 30 | If the server is silent longer than this, the download counts as failed. At least 1 |
| **Retry delay (seconds)** | 16 | The longest wait before the next try. 0 means try again right away |

If your network often drops, raise **Number of retries** to 5 or more.

### Downloads {#downloads}

| Setting | Default | What it does |
|---|---|---|
| **Maximum picture size (MB)** | 50 | Larger pictures are skipped. 0 means no limit |
| **Download speed limit (KB per second)** | 0 | The limit for all pictures downloading together. 0 means no limit |

Set **Download speed limit (KB per second)** when you need the network for something else, for example an online meeting.

### Proxy {#proxy}

A proxy is a computer in between that some companies and schools use to connect to the internet. If you don't know whether you need one, you usually don't. The IT department where you work gives you the values to enter.

Turn on **Use a proxy** to show the boxes:

| Box | Enter |
|---|---|
| **Proxy address** | The address and port, for example `proxy.local:8080` |
| **Username**, **Password** | Only if the proxy asks for them |
| **Domain** | The Windows domain, if your workplace uses one |

The proxy applies to picture downloads and app updates. The password is stored in readable form in the [data folder](../install.md#data).

## Performance {#performance}

**Worksheets at once** is how many worksheets are processed at the same time. The default is 5, and the minimum is 1.

- If your computer slows down or reports that it's out of memory during a run, lower it to 2 or 3.
- A higher value uses more memory and is rarely much faster.

When you lower it during a run, the worksheets that have to give up their place save their slides and wait for their turn.

## Preview {#preview}

This group affects only the slide pictures shown in the app, not the presentations you create.

### Fallback font {#fallback-font}

The font used to draw a picture when your computer doesn't have the template's font. The default is Arial. The presentations you create keep the template's fonts.

### Slides drawn at once {#slides-drawn-at-once}

How many slides of one file are drawn at the same time. The default is 2. A higher value shows pictures faster but uses more memory.

## Diagnostics {#diagnostics}

Use this group when something goes wrong.

- **Folders** shows where SlideFiller keeps settings, runs, and logs. Click the path to copy it, or click **Open folder**.
- **Export logs** saves the logs of the app and of every run in one `.zip` file. Attach this file when you [report a bug](../faq.md#bug-reports).
- **Log** is the log of the app itself. New lines appear while you watch. Click the number of warnings or errors to go to each one.

:::caution[Review before you send]

The exported file contains the names and paths of your files.

:::

## Messages {#messages}

| Message | What to do |
|---|---|
| Enter at least … | The number is too small. Correct it and click **Save** again |
| This value is too large | The number is too large. Correct it and click **Save** again |
| Not saved: there is no connection to the SlideFiller service | Wait a few seconds and click **Save** again. If it still happens, quit the app and open it again |
| Settings were changed elsewhere. Your unsaved changes are kept. | Another program that uses the SlideFiller service saved the settings. Check your values, then click **Save** |
| Couldn't export the logs | Try another name or folder |
