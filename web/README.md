# The website

The home page of SlideFiller and the documentation for people who use the app, published from `main` to
<https://thnhmai06.github.io/SlideFiller/>. The home page is plain HTML, CSS and JavaScript; the documentation is made with
[Docusaurus](https://docusaurus.io), in English and Vietnamese.

| Path | What it holds |
|---|---|
| `home/` | The home, download, about and acknowledgements pages. `home/build.ts` builds them, the last one from [`ACKNOWLEDGEMENTS.md`](../ACKNOWLEDGEMENTS.md). They are written in English; the Vietnamese is in `home/src/words.js` |
| `i18n/vi/` | The Vietnamese words around the pages: menus, buttons, footer |
| `sidebars.ts` | The sidebar, made from the folders of the documentation |
| `shots/` | Takes the pictures of the app for the documentation, the README and the home page, and records the films |
| `scripts/` | Builds the whole site and serves it |

This folder only holds the code that shows them. What the documentation says is in [`docs/guide`](../docs/guide):

| Path | What it holds |
|---|---|
| `en/`, `vi/` | The pages in each language, with the same file names. `changelog.md` is not in the repository: the build makes it from `CHANGELOG.md` |
| `static/img/` | The pictures and films of the app, taken by a script |
| `samples/` | The files of **Getting started**. The workbooks link to the pictures on the published site |

## Addresses

All under `/SlideFiller/`. The app opens `docs/en/` or `docs/vi/`, by its language.

| Address | What it shows |
|---|---|
| `/`, `download/`, `about/`, `acknowledgements/` | The home pages in English. A visitor who reads Vietnamese is taken to the same page under `vi/` |
| `vi/`, `vi/download/`, `vi/about/`, `vi/acknowledgements/` | The home pages in Vietnamese. The build words them from the English ones with `home/src/words.js` |
| `sitemap.xml`, `docs/en/sitemap.xml`, `docs/vi/sitemap.xml` | The pages for search engines |
| `docs/en/…`, `docs/vi/…` | The documentation |
| `docs/…` without a language | Goes on to the language the visitor picked, else the browser's |
| `<page>/`, `vi/<page>/`, and the old pages under `docs/` | The addresses of earlier documentation. They go on to the page that has their content now |
| `samples/…` | The files of the tutorial. Published workbooks link to them, so this address cannot move |

`scripts/redirects.ts` makes a redirect page for every page of the documentation, and holds the list of the pages that moved.
Add a page there when you move or rename it.

## Commands

Run them in this folder with [Bun](https://bun.sh).

| Command | What it does |
|---|---|
| `bun install` | Installs the packages |
| `bun run start`, `bun run start:vi` | Shows one language of the documentation and follows your changes |
| `bun run build` | Builds the whole site into `build/`. A broken link, anchor or picture stops it |
| `bun run serve` | Shows what was built, at <http://localhost:3000/SlideFiller/>; `PORT` names another port |
| `bun run test` | Checks the redirects, that both languages have the same pages and headings, that every problem of the app is explained, that the region types have the descriptions and links of the app, and that the links of the developer documentation lead somewhere and its navigation has every page |
| `bun run typecheck` | Checks the types |

The download page asks GitHub for the version and the sizes of the latest release when it is opened, so a release needs no
new build. GitHub allows 60 such requests an hour from one address; past that, or offline, the page leaves both out.

## Writing

Change both languages in the same commit. Use the words the app uses: they are in `clients/desktop/src/i18n`. A Vietnamese
heading carries the id of the English one, such as `{#crops}`, so that links work in both.

The readers work in offices and do not program. The language is based on the Microsoft Writing Style Guide, and the way the
pages describe a function on ISO/IEC/IEEE 26514:

- **Usage** is a tree with the shape of the app: a tab, its parts, their parts. A page has the name of the part, letter
  for letter; only the Vietnamese page of the settings is called *Thiết lập*, not *Cài đặt*. A part that stands in several places has one page, and the others link to it.
- A page says what the part is for, how to use it in steps, what each part does in a table, then the parts that need more,
  the special cases, and links to the problems.
- A control that behaves in a way of its own gets a heading, with its first value, its limits and an example.
- The numbers in a picture are the numbers in the table below it.
- Explain a word the first time a reader meets it. Use one example throughout: the staff cards of **Getting started**.

## Taking the pictures and the film again

The pictures and the film show the real app with a real daemon. Take them again when a change shows on them. Build the
daemon, then run these in `clients/desktop`:

| Command | What it makes |
|---|---|
| `bun run shots` | The pictures and films of the documentation, in `docs/guide/static/img/`, and those of the README of the repository, in `assets/readme/` |
| `bun run shots:home` | The film and the pictures of the home page, in `web/home/img/` |

Both need the network, because the workbooks link to the photos on the published site. Without a Syncfusion key the
previews of slides carry a watermark; see [Build and run](../docs/dev/getting-started/build-and-run.md#the-syncfusion-key). `GUIDE_SAMPLES` names
another folder with the sample files for `shots`.

About shows the version of the daemon. Give it the coming one first, as in [Releasing a version](../docs/dev/delivery/releasing.md#steps).

The pictures and the films are taken on a computer with Linux and a graphics card. Besides `ffmpeg` they need `kwin_wayland`, `Xwayland`,
`xdotool` and `dbus-run-session`. The films show the real pointer of a screen that nobody sees, so your own mouse stays free. The
browser runs on that screen, `xdotool` moves the pointer, and `ffmpeg` films it at full speed, 60 frames a second. Leave a busy
computer alone while it films: what is slow there is slow in the film.

`shots:home` films once for each language and theme. Its files are in the folder `SlideFiller` of the temporary folder of the system. It stops when that folder is
already there; after a run you broke off, delete it. To make only some of them, name them: `bun run shots:home -g "vi-dark film"`. The files in `shots/home/`:

| File | What it does |
|---|---|
| `home.shots.ts` | The story: what is clicked, in which order, and when a picture is taken |
| `people.ts` | The names, columns and worksheets of the story in each language |
| `hand.ts` | Moves the pointer of the screen like a person |
| `camera.ts` | Starts the screen, puts the browser on it and films it with `ffmpeg`. What the app takes to load is cut out |
| `workbook.ts` | Writes the workbooks |

`app-new-ready.webp` (Vietnamese) and `app-new-ready-en.webp` on the download page are the pictures `new-ready.png` of the
documentation in another format. Make them again after `shots`, from the root of the repository:

```bash
ffmpeg -y -i docs/guide/static/img/vi/new-ready.png -quality 86 web/home/img/app-new-ready.webp
ffmpeg -y -i docs/guide/static/img/en/new-ready.png -quality 86 web/home/img/app-new-ready-en.webp
```
