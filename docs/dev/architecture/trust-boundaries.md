---
title: Trust boundaries
---

SlideFiller runs on the user's computer with the rights of the user. It takes in files, links and messages that others may
have made. This page tells what is checked where.

```mermaid
flowchart LR
    F["Workbooks, templates,<br>pictures"] -- "1" --> D[Daemon]
    W["Web servers"] -- "2" --> D
    C["Clients"] -- "3" --> D
    D -- "4" --> K[("Data folder")]
    G["GitHub Releases"] -- "5" --> D
    N["Web pages"] -- "6" --> P["Page of the app"]
```

| No. | Boundary | What is checked |
|---|---|---|
| 1 | Files of others | Files with macros are not accepted. A cell reaches the network or the disk only through `ImageSourcePolicy`: a local path only when the user allowed it, otherwise a link with a host. A BMP or HEIC over the [limits](/daemon/images#limits) is refused before it is decoded |
| 2 | Downloads | At most `MaxDownloadBytes`, and a file is a real picture before it gets its final name. A resolved download address can hold a token, so it is in no log, event or stored error |
| 3 | The pipe | Only the same user can connect, and the app checks that the other end is a program of the same user (`peer.rs`). A name is looked up in a list and never resolved to a type. Bodies are read strictly, and paths have to be absolute (`Routes/Paths`) |
| 4 | The data folder | It belongs to the user, not to the shared temporary folder where others could plant files. Beside a package it is made for the user alone on Linux and macOS |
| 5 | Updates | They come from the releases of this repository, through Velopack. The packages are not signed |
| 6 | The page of the app | The content security policy names every address it may load from. Links open in the browser, `https` only |

What is accepted for now, such as links to the local network and passwords of workbooks stored in the database, is in
[Known gaps](/known-gaps).

[CodeQL](/delivery/ci#code-scanning) checks every pull request. The patterns it knows as safe for paths, connection
strings and log lines are in [AGENTS.md](https://github.com/thnhmai06/SlideFiller/blob/main/AGENTS.md#security-patterns-codeql). To report a weakness, use the private
report of the [security page](https://github.com/thnhmai06/SlideFiller/security) on GitHub and not an issue.
