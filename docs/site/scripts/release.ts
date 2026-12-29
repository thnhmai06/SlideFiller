import type { Release } from "../home/build";

/** The packages the home page offers, by the end of the asset name after "SlideFiller-". */
export const PACKAGES = [
  "win-x64-Portable.zip",
  "win-arm64-Portable.zip",
  "osx-x64-Portable.zip",
  "osx-arm64-Portable.zip",
  "linux-x64.AppImage",
  "linux-arm64.AppImage",
];

export type GitHubRelease = { tag_name: string; assets: { name: string; size: number }[] };

/** Turns a release of GitHub into what the home page shows. A package that is missing stops the build. */
export function toRelease({ tag_name, assets }: GitHubRelease): Release {
  const sizes = PACKAGES.map((name) => {
    const asset = assets.find((a) => a.name === `SlideFiller-${name}`);
    if (!asset) throw new Error(`The release ${tag_name} has no SlideFiller-${name}, which the download page offers.`);
    // Decimal megabytes, as the file managers of macOS and Linux count them.
    return [name, Math.round(asset.size / 1_000_000)] as const;
  });
  return { version: tag_name.replace(/^v/, ""), sizes: Object.fromEntries(sizes) };
}

export async function latestRelease(): Promise<Release> {
  const url = "https://api.github.com/repos/thnhmai06/SlideFiller/releases/latest";
  const token = process.env.GITHUB_TOKEN;
  const headers: Record<string, string> = { "User-Agent": "site-build", Accept: "application/vnd.github+json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(30_000) }).catch((cause) => {
    throw new Error(`The latest release cannot be read from ${url}: ${cause.message}`, { cause });
  });
  if (!response.ok) {
    // Without a token GitHub allows few requests an hour.
    throw new Error(`The latest release cannot be read from ${url}: HTTP ${response.status}. Set GITHUB_TOKEN if the limit is reached.`);
  }
  return toRelease((await response.json()) as GitHubRelease);
}
