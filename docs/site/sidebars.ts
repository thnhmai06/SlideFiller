import type { SidebarsConfig } from "@docusaurus/plugin-content-docs";

export default {
  guide: [
    "index",
    "install",
    "first-run",
    {
      type: "category",
      label: "Preparation",
      collapsed: false,
      items: ["prepare-workbook", "prepare-template"],
    },
    {
      type: "category",
      label: "New",
      collapsed: false,
      items: ["run", "templates", "data", "placeholders", "pictures", "output", "start"],
    },
    {
      type: "category",
      label: "Progress",
      collapsed: false,
      link: { type: "doc", id: "progress" },
      items: ["controls", "log"],
    },
    "results",
    { type: "category", label: "The app", collapsed: false, items: ["settings", "updates"] },
    { type: "category", label: "Help", collapsed: false, items: ["errors", "faq"] },
    {
      type: "link",
      label: "Developer documentation",
      href: "https://github.com/thnhmai06/SlideFiller/tree/main/docs/dev",
    },
  ],
} satisfies SidebarsConfig;
