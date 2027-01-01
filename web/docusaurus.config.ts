/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-docs
 * File: docusaurus.config.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Options, ThemeConfig } from "@docusaurus/preset-classic";
import type { Config } from "@docusaurus/types";
import type { PluginOptions as SearchOptions } from "@easyops-cn/docusaurus-search-local";

const REPOSITORY = "https://github.com/thnhmai06/SlideFiller";

// The documentation lies under the home page. `pathname://` marks a page outside this site: a full load, no link check.
// Links to it also need `autoAddBaseUrl: false`, see src/theme.
const BASE = "/SlideFiller/";

// The site is built once for each language, and each reads its own folder.
// `docusaurus start` without a language sets it to the text "undefined".
const LANGUAGE = process.env.DOCUSAURUS_CURRENT_LOCALE === "vi" ? "vi" : "en";
const PAGES = `../docs/guide/${LANGUAGE}`;
// The home pages have an address for each language.
const HOME = `pathname://${BASE}${LANGUAGE === "vi" ? "vi/" : ""}`;

// The page of the changelog is the file of the repository, in English in both languages. Git ignores the copy.
const CHANGELOG = readFileSync(join(__dirname, "../CHANGELOG.md"), "utf8").replace(/^# .*\n/, "");
writeFileSync(
  join(__dirname, PAGES, "changelog.md"),
  `---
title: ${LANGUAGE === "vi" ? "Lịch sử thay đổi" : "Changelog"}
sidebar_position: 9
custom_edit_url: ${REPOSITORY}/edit/main/CHANGELOG.md
toc_max_heading_level: 2
---
${CHANGELOG}`,
);

export default {
  title: "SlideFiller",
  tagline: "Create presentations in bulk from templates",
  favicon: "img/logo.svg",
  url: "https://thnhmai06.github.io",
  baseUrl: `${BASE}docs/`,
  trailingSlash: true,
  organizationName: "thnhmai06",
  projectName: "SlideFiller",
  future: {
    faster: true,
    v4: {
      removeLegacyPostBuildHeadAttribute: true,
      mdx1CompatDisabledByDefault: true,
      fasterByDefault: true,
      // The key of the theme stays `theme`, without a suffix: the home page reads it too.
      siteStorageNamespacing: false,
      // With CSS layers Infima beats src/css/custom.css: its colours and the header would not show.
      useCssCascadeLayers: false,
    },
  },
  // The pictures of the documentation are beside its pages.
  staticDirectories: ["static", "../docs/guide/static"],
  // The fonts of the home page, for the header and the footer.
  headTags: [{ tagName: "link", attributes: { rel: "stylesheet", href: `${BASE}home/fonts/fonts.css` } }],

  onBrokenLinks: "throw",
  onBrokenAnchors: "throw",
  markdown: { format: "md", hooks: { onBrokenMarkdownLinks: "throw", onBrokenMarkdownImages: "throw" } },

  i18n: {
    defaultLocale: "en",
    locales: ["en", "vi"],
    localeConfigs: {
      en: { label: "English", baseUrl: `${BASE}docs/en/` },
      vi: { label: "Tiếng Việt", baseUrl: `${BASE}docs/vi/` },
    },
  },

  presets: [
    [
      "classic",
      {
        docs: {
          path: PAGES,
          routeBasePath: "/",
          sidebarPath: "./sidebars.ts",
          editUrl: ({ locale, docPath }) => `${REPOSITORY}/edit/main/docs/guide/${locale}/${docPath}`,
        },
        blog: false,
        pages: false,
        theme: { customCss: "./src/css/custom.css" },
        // A page of results is nothing to find by a search engine.
        sitemap: { ignorePatterns: [`${BASE}docs/*/search/`] },
      } satisfies Options,
    ],
  ],
  themes: [
    [
      "@easyops-cn/docusaurus-search-local",
      {
        hashed: true,
        docsDir: PAGES,
        language: ["en", "vi"],
        indexBlog: false,
        docsRouteBasePath: "/",
      } satisfies Partial<SearchOptions>,
    ],
  ],

  themeConfig: {
    image: "img/en/new-ready.png",
    colorMode: { respectPrefersColorScheme: true },
    navbar: {
      title: "SlideFiller",
      logo: { alt: "", src: "img/mark.webp", href: HOME, target: "_self", width: 60, height: 52 },
      // The theme button and the language menu are in src/theme/Navbar/Content.
      items: [
        { href: `${HOME}about/`, target: "_self", label: "About", position: "right", autoAddBaseUrl: false },
        { href: `${HOME}download/`, target: "_self", label: "Download", position: "right", autoAddBaseUrl: false },
        // Every page of this site is documentation, so this link is always the current one.
        { type: "docSidebar", sidebarId: "guide", label: "Docs", position: "right", "aria-current": "true" },
        { href: REPOSITORY, label: "GitHub", position: "right", className: "header-github" },
      ],
    },
  } satisfies ThemeConfig,
} satisfies Config;
