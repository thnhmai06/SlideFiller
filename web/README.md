# The website

The home page of SlideFiller and the guide for people who use the app, published from `main` to
<https://thnhmai06.github.io/SlideFiller/>. The home page is plain HTML, CSS and JavaScript; the guide is made with
[Docusaurus](https://docusaurus.io), in English and Vietnamese.

| Path | What it holds |
|---|---|
| `home/` | The home, download, about and acknowledgements pages. `home/build.ts` builds them, the last one from [`ACKNOWLEDGEMENTS.md`](../ACKNOWLEDGEMENTS.md). They are written in English; the Vietnamese is in `home/src/words.js` |
| `i18n/vi/` | The Vietnamese words around the pages: menus, buttons, footer |
| `sidebars.ts` | The order of the pages |
| `shots/` | Takes the pictures of the app for the guide, the README and the home page, and records the film |
| `scripts/` | Builds the whole site and serves it |

This folder only holds the code that shows them. What the guide says is in [`docs/guide`](../docs/guide):

| Path | What it holds |
|---|---|
| `en/`, `vi/` | The pages in each language, with the same file names |
| `static/img/` | The pictures of the app, taken by a script |
| `samples/` | The files of the first tutorial. The workbooks link to the pictures on the published site |

## Addresses

All under `/SlideFiller/`. The app opens `docs/en/` or `docs/vi/`, by its language.

| Address | What it shows |
|---|---|
| `/`, `download/`, `about/`, `acknowledgements/` | The home pages, one address each for both languages |
| `docs/en/…`, `docs/vi/…` | The guide |
| `docs/…` without a language | Goes on to the language the visitor picked, else the browser's |
| `<page>/`, `vi/<page>/` | The old addresses of the guide. They go on to `docs/en/<page>/` and `docs/vi/<page>/` |
| `samples/…` | The files of the tutorial. Published workbooks link to them, so this address cannot move |

`scripts/redirects.ts` makes a redirect page for every page of the built guide. A guide page cannot be named `download`,
`about`, `acknowledgements`, `home`, `docs`, `samples` or `vi`.

## Commands

Run them in this folder with [Bun](https://bun.sh).

| Command | What it does |
|---|---|
| `bun install` | Installs the packages |
| `bun run start`, `bun run start:vi` | Shows one language of the guide and follows your changes |
| `bun run build` | Builds the whole site into `build/`. A broken link, anchor or picture of the guide stops it |
| `bun run serve` | Shows what was built, at <http://localhost:3000/SlideFiller/>; `PORT` names another port |
| `bun run test` | Checks the redirects, that every problem of the app is explained in both languages, and that the region types have the descriptions and links of the app |
| `bun run typecheck` | Checks the types |

The download page asks GitHub for the version and the sizes of the latest release when it is opened, so a release needs no
new build. GitHub allows 60 such requests an hour from one address; past that, or offline, the page leaves both out.

## Writing

Change both languages in the same commit. Use the words the app uses: they are in `clients/desktop/src/i18n`. A Vietnamese
heading carries the id of the English one, such as `{#crops}`, so that links work in both.

The title of a page is its name in the sidebar, and the pages of **New**, **Progress** and **Results** are named after the
tabs and steps of the app. They go through every part of the screen; what is the same in **Results** as in **Progress** is
only linked. What a workbook or template has to look like is in **Preparation**. Prefer nouns to verbs in headings: "Removal", not "Remove the app".

## Taking the pictures and the film again

The pictures and the film show the real app with a real daemon. Take them again when a change shows on them. Build the
daemon, then run these in `clients/desktop`:

| Command | What it makes |
|---|---|
| `bun run shots` | The pictures of the guide, in `docs/guide/static/img/`, and those of the README of the repository, in `assets/readme/` |
| `bun run shots:home` | The film and the pictures of the home page, in `web/home/img/` |

Both need the network, because the workbooks link to the photos on the published site. Without a Syncfusion key the
previews of slides carry a watermark; see [CONTRIBUTING.md](../CONTRIBUTING.md#syncfusion-optional). `GUIDE_SAMPLES` names
another folder with the sample files for `shots`.

About shows the version of the daemon. Give it the coming one first, as in [releases.md](../docs/dev/releases.md).

`shots:home` also needs `ffmpeg`. It films in real time, once for each language and theme, so leave the computer alone
while it runs. Its files are in the folder `SlideFiller` of the temporary folder of the system. It stops when that folder is
already there; after a run you broke off, delete it. To make only some of them, name them: `bun run shots:home -g "vi-dark film"`. The files in `shots/home/`:

| File | What it does |
|---|---|
| `home.shots.ts` | The story: what is clicked, in which order, and when a picture is taken |
| `people.ts` | The names, columns and worksheets of the story in each language |
| `hand.ts` | Moves the mouse like a person and draws the pointer |
| `camera.ts` | Films the window and hands the frames to `ffmpeg` |
| `workbook.ts` | Writes the workbooks |

`app-new-ready.webp` (Vietnamese) and `app-new-ready-en.webp` on the download page are the pictures `new-ready.png` of the
guide in another format. Make them again after `shots`, from the root of the repository:

```bash
ffmpeg -y -i docs/guide/static/img/vi/new-ready.png -quality 86 web/home/img/app-new-ready.webp
ffmpeg -y -i docs/guide/static/img/en/new-ready.png -quality 86 web/home/img/app-new-ready-en.webp
```
