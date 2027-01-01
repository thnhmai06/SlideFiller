import type { Files } from "@/platform/platform";

/** Asks where to put every log in one file, for a bug report, makes it and shows it in its folder. */
export async function exportLogs(files: Files): Promise<void> {
  // Swedish writes a day as 2026-12-28.
  const day = new Date().toLocaleDateString("sv");
  const path = await files.exportLogs(`SlideFiller-logs-${day}.zip`);
  if (path) await files.reveal(path).catch(() => {});
}
