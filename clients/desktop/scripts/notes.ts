/**
 * Cuts the notes of a version out of `CHANGELOG.md`, in the form that the daemon reads (`ReleaseNotes`). While the
 * version has no section of its own, they are those under `[Unreleased]`, and with neither there are none.
 */
export function releaseNotes(changelog: string, version: string, date: string): string {
  const notes = notesOf(changelog, version) ?? notesOf(changelog, "Unreleased");
  return notes ? `Date: ${date}\n\n${notes}\n` : `Date: ${date}\n`;
}

/** The text of one section of the changelog, or `undefined` when it has no such section. */
export function notesOf(changelog: string, name: string): string | undefined {
  const sections = changelog.replaceAll("\r\n", "\n").split(/^## /m).slice(1);
  const section = sections.find((text) => text.startsWith(`[${name}]`));
  return section
    ?.replace(/^.*\n?/, "")
    .replace(/^\[[^\]]+\]: .*$/gm, "")
    .trim();
}
