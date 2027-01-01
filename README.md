<div align="center">

<a href="https://thnhmai06.github.io/SlideFiller/"><img src="assets/logo/app-icon.png" alt="SlideFiller" width="170"></a>

# SlideFiller

**A tool to automatically create presentations in bulk from templates.**

**[Homepage](https://thnhmai06.github.io/SlideFiller/)** · [Download](https://thnhmai06.github.io/SlideFiller/download/) · [Documentation](https://thnhmai06.github.io/SlideFiller/docs/) · [Support](#-support)

[![CI](https://img.shields.io/github/actions/workflow/status/thnhmai06/SlideFiller/ci.yml?branch=main&label=CI&style=flat&labelColor=111B61)](https://github.com/thnhmai06/SlideFiller/actions/workflows/ci.yml?query=branch%3Amain)
[![CodeFactor](https://img.shields.io/codefactor/grade/github/thnhmai06/SlideFiller?style=flat&labelColor=111B61&color=1E90FF&label=CodeFactor)](https://www.codefactor.io/repository/github/thnhmai06/SlideFiller)
[![Lines of code](https://img.shields.io/endpoint?url=https://ghloc.vercel.app/api/thnhmai06/SlideFiller/badge%3Ffilter=.cs$,.ts$,.tsx$,.rs$,.css$,.html$%26format=human&style=flat&labelColor=111B61&color=1E90FF)](https://ghloc.vercel.app/thnhmai06/SlideFiller)
[![Last commit](https://img.shields.io/github/last-commit/thnhmai06/SlideFiller/main?style=flat&labelColor=111B61&color=1E90FF)](https://github.com/thnhmai06/SlideFiller/commits/main)

[![Latest release](https://img.shields.io/github/v/release/thnhmai06/SlideFiller?style=flat&labelColor=111B61&color=1E90FF)](https://github.com/thnhmai06/SlideFiller/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/thnhmai06/SlideFiller/total?style=flat&labelColor=111B61&color=1E90FF)](https://github.com/thnhmai06/SlideFiller/releases/latest)
[![Stars](https://img.shields.io/github/stars/thnhmai06/SlideFiller?style=flat&labelColor=111B61&color=1E90FF)](https://github.com/thnhmai06/SlideFiller/stargazers)
[![License](https://img.shields.io/github/license/thnhmai06/SlideFiller?style=flat&labelColor=111B61&color=1E90FF)](LICENSE)

</div>

<img src="assets/readme/overview.png" alt="A workbook with two rows and a template slide go into SlideFiller. Row 1 becomes the slide of Laura Bennett, row 2 the slide of Marcus Reed.">

<sub>Photos: <a href="https://www.flickr.com/photos/wocintechchat/">WOCinTech Chat</a>, <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>, cropped.</sub>

💻 **Cross-platform:** Windows, macOS and Linux.

Runs on **your own computer, no Microsoft Office needed**. Goes online only for linked pictures and updates.

## ✨ What it does

- ✏️ **Fills text** in text boxes, tables, SmartArt, charts and notes, with [Mustache](https://thnhmai06.github.io/SlideFiller/docs/en/features/prepare/template/#placeholder-syntax) syntax.
- 🖼️ **Places pictures** from links, Google Drive or your computer, cropped around a face, a point or a whole region of interest.
- 📦 **Handles large runs** of tens of thousands of slides across several workbooks. Pause or reorder any time.
- 🛟 **Survives crashes.** Reopen the app and resume; saved slides stay.
- ✅ **Checks first.** Files are checked again when you start, so a change made since setup that breaks the run stops it before anything is made.

### 🧩 Mustache syntax

SlideFiller uses this part of [Mustache](https://thnhmai06.github.io/SlideFiller/docs/en/features/prepare/template/#placeholder-syntax). Every cell is text and is filled in as it is.

| Write | To get |
|---|---|
| `{{{Name}}}` | the value |
| `{{#Phone}}…{{/Phone}}` | a block when the cell has a value |
| `{{^Phone}}…{{/Phone}}` | a block when the cell is blank |
| `{{!note}}` | nothing: a comment |

### 📁 Supported files

| | Formats |
|---|---|
| Workbooks | `.xlsx`, `.xls`, `.xlsb`, `.xltx`, `.csv`, `.tsv` |
| Presentations (template) | `.pptx`, `.potx` |
| Presentations (result) | `.pptx`, `.ppsx` |

Files with macros are not accepted.

<table>
  <tr>
    <td rowspan="2" width="48%"><img align="top" src="assets/readme/new.png" alt="The New tab, with the picture column and crops of a picture shape"></td>
    <td width="52%"><img align="top" src="assets/readme/progress.png" alt="The Progress tab, down to the log of one row"></td>
  </tr>
  <tr>
    <td><img align="top" src="assets/readme/results.png" alt="The Results tab, with three finished runs"></td>
  </tr>
</table>

## 🚀 Getting started

[Download SlideFiller](https://thnhmai06.github.io/SlideFiller/download/): the page picks the package for your system and shows how to install and open it. Then follow
[Getting started](https://thnhmai06.github.io/SlideFiller/docs/en/getting-started/) ([in Vietnamese](https://thnhmai06.github.io/SlideFiller/docs/vi/getting-started/)).

### 🛠️ Build it from source

You need the .NET 11 SDK, a GitHub token for one package feed, Bun and Rust. [Build and run](docs/dev/getting-started/build-and-run.md) explains them.

```bash
dotnet build daemon/src/SlideFiller.Daemon/SlideFiller.Daemon.csproj
cd clients/desktop
bun install
bun run pack
```

The package is then in `clients/desktop/release`.

The app is a client of a headless daemon, and you can [write your own](docs/dev/protocol/write-a-client.md). The [developer documentation](https://slidefiller.docs7.io) explains how both work; its source is in [`docs/dev`](docs/dev/index.md).

## 💙 Support

<table>
  <tr>
    <td>
      <p><b>SlideFiller</b> is free and open-source software, built to make creating and filling presentations in bulk simple, convenient and fast.</p>
      <p>If <b>SlideFiller</b> helps you, your support keeps the project going: development, bug fixes and new features.</p>
      <p>Every contribution, big or small, is appreciated. Thank you for being with <b>SlideFiller</b>! 💙</p>
      <p align="right"><i>- Mai Thành, author of <b>SlideFiller</b> -</i></p>
      <p><a href="https://github.com/sponsors/thnhmai06"><img src="https://img.shields.io/badge/Sponsor-GitHub-EA4AAA?style=for-the-badge&labelColor=111B61&logo=githubsponsors&logoColor=white" alt="Sponsor on GitHub"></a> <a href="https://ko-fi.com/thnhmai06"><img src="https://img.shields.io/badge/Support-Ko--fi-FF5E5B?style=for-the-badge&labelColor=111B61&logo=kofi&logoColor=white" alt="Support on Ko-fi"></a></p>
    </td>
    <td width="180" align="center">
      <a href="https://github.com/sponsors/thnhmai06"><img src="assets/readme/heart.svg" width="130" alt="Support SlideFiller"></a>
    </td>
  </tr>
</table>

Bug reports and pull requests are welcome too. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

## 🙌 Credits

| [<img src="https://github.com/thnhmai06.png" width="100" alt=""><br><sub>**Mai Thành**</sub><br><sub><i>@thnhmai06</i></sub>](https://github.com/thnhmai06) | [<img src="https://github.com/NAV-adsf23fd.png" width="100" alt=""><br><sub>**Nguyễn Hoàng Văn**</sub><br><sub><i>@NAV-adsf23fd</i></sub>](https://github.com/NAV-adsf23fd) |
|:---:|:---:|
| <span title="Author">👑</span> <span title="Developer">💻</span> <span title="UI/UX">🎨</span> | <span title="Logo">🖌️</span> |

## 📄 License

Copyright © 2027 Mai Thành. Licensed under the [Apache License 2.0](LICENSE).

SlideFiller is built on the work of many other projects: see the [Acknowledgements](https://thnhmai06.github.io/SlideFiller/acknowledgements/).

## ⭐ Star history

<a href="https://www.star-history.com/#thnhmai06/SlideFiller&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=thnhmai06/SlideFiller&type=Date&theme=dark">
    <img alt="Star history chart" src="https://api.star-history.com/svg?repos=thnhmai06/SlideFiller&type=Date">
  </picture>
</a>
