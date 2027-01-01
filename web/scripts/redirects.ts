/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: redirects.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

export const BASE = "/SlideFiller/";
const ORIGIN = "https://thnhmai06.github.io";

/** Where the pages of the first guide are now. Their addresses are in published files and in older versions of the app. */
export const MOVED: Record<string, string> = {
  "": "",
  "install/": "install/",
  "first-run/": "getting-started/",
  "prepare-workbook/": "features/prepare/data-file/",
  "prepare-template/": "features/prepare/template/",
  "run/": "features/new/run-info/",
  "templates/": "features/new/template-slide/template/",
  "data/": "features/new/template-slide/data/",
  "placeholders/": "features/new/template-slide/texts/",
  "pictures/": "features/new/template-slide/pictures/",
  "output/": "features/new/template-slide/results/",
  "start/": "features/new/run-bar/",
  "progress/": "features/progress/",
  "controls/": "features/progress/controls/",
  "log/": "features/progress/log/",
  "results/": "features/results/",
  "settings/": "features/settings/",
  "updates/": "features/about/",
  "errors/": "troubleshooting/",
  "faq/": "faq/",
};

/** The same rule as on the home page: the picked language, else the first of the browser's that is one of both. */
const CHOOSE = `var l;try{l=localStorage.getItem("language")}catch(e){}
if(l!=="en"&&l!=="vi")l=/^vi/i.test((navigator.languages||[]).find(function(x){return /^(en|vi)/i.test(x)})||"")?"vi":"en";`;

function page(to: string, choose: boolean): string {
  const fallback = choose ? `${BASE}docs/en/${to}` : BASE + to;
  const target = choose ? `${JSON.stringify(`${BASE}docs/`)}+l+${JSON.stringify(`/${to}`)}` : JSON.stringify(fallback);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Moved | SlideFiller</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="${ORIGIN}${fallback}">
<script>${choose ? `${CHOOSE}\n` : ""}location.replace(${target}+location.search+location.hash)</script>
<noscript><meta http-equiv="refresh" content="0; url=${fallback}"></noscript>
</head>
<body><noscript><a href="${fallback}">SlideFiller</a></noscript></body>
</html>
`;
}

/**
 * The redirect pages of the site, by their file under BASE. `en` and `vi` are the folders of the built documentation
 * that hold a page, "" or ending in "/", such as "install/".
 */
export function redirects(en: string[], vi: string[]): Map<string, string> {
  const files = new Map<string, string>();
  const languages = { en, vi };
  // An address without a language goes on to the language of the visitor.
  for (const path of en) files.set(`docs/${path}index.html`, page(path, true));
  for (const [from, to] of Object.entries(MOVED)) {
    for (const [language, pages] of Object.entries(languages)) {
      if (!pages.includes(to)) throw new Error(`"${from}" moved to "${to}", which is no page of the ${language} documentation.`);
      const root = language === "en" ? "" : "vi/";
      // The start of the site is the home page, in both languages.
      if (from) files.set(`${root}${from}index.html`, page(`docs/${language}/${to}`, false));
      if (from !== to) files.set(`docs/${language}/${from}index.html`, page(`docs/${language}/${to}`, false));
    }
    if (from !== to) files.set(`docs/${from}index.html`, page(to, true));
  }
  return files;
}
