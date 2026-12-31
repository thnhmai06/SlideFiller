export const BASE = "/SlideFiller/";
const ORIGIN = "https://thnhmai06.github.io";

/** First folders of the site that are not old addresses of the guide. */
const RESERVED = ["download", "about", "acknowledgements", "home", "docs", "samples", "vi"];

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
 * The redirect pages of the site, by their file under BASE. `en` and `vi` are the folders of the built guide that
 * hold a page, "" or ending in "/", such as "install/".
 */
export function redirects(en: string[], vi: string[]): Map<string, string> {
  const files = new Map<string, string>();
  for (const path of en) {
    if (RESERVED.includes(path.split("/")[0])) {
      throw new Error(`The guide page "${path}" would take over ${BASE}${path}, which the site uses itself.`);
    }
    files.set(`docs/${path}index.html`, page(path, true));
    // The old address of the English guide. Its start is now the home page.
    if (path) files.set(`${path}index.html`, page(`docs/en/${path}`, false));
  }
  for (const path of vi) files.set(`vi/${path}index.html`, page(`docs/vi/${path}`, false));
  return files;
}
