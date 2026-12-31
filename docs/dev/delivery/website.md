---
title: The website
---

[thnhmai06.github.io/SlideFiller](https://thnhmai06.github.io/SlideFiller/) has the home page and the documentation for users, in English and Vietnamese.
`docs.yml` publishes it from `main`.

| Part | Where | Made with |
|---|---|---|
| Home, download, about, acknowledgements | `web/home` | Plain HTML, CSS and JavaScript, put together by `build.ts` |
| Documentation for users | Pages in `docs/guide`, code in `web` | Docusaurus |
| Changelog | `CHANGELOG.md` | The build turns it into a page |
| Pictures and films of the app | `web/shots`, results in `docs/guide/static/img`, `assets/readme` and `web/home/img` | Playwright, with the real app and a real daemon |

These pages are not on it: Docs7 publishes them (see [The site](/contributing/writing-documentation#the-site)).

`bun run test` in `web` finds what a reader would stumble over: a page or a heading that one language lacks, a problem of the
app without an entry, a word that differs from the app, and a broken link in these pages. `bun run build` stops at a broken
link of the documentation for users.

The addresses, the commands, and how to take the pictures again are in the [README of the site](https://github.com/thnhmai06/SlideFiller/blob/main/web/README.md).
