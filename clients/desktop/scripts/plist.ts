/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: plist.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

/** What of `tauri.conf.json` the `Info.plist` tells. */
type App = {
  productName: string;
  mainBinaryName: string;
  identifier: string;
  version: string;
  bundle: { copyright: string; macOS: { minimumSystemVersion: string } };
};

/**
 * The `Info.plist` of the package of macOS. Velopack makes a generic one, which cannot name the oldest system the app runs
 * on: this holds the same entries and that one.
 */
export function infoPlist(app: App, icon: string): string {
  const entries = {
    CFBundleName: app.productName,
    CFBundleIdentifier: app.identifier,
    CFBundleVersion: app.version,
    CFBundleShortVersionString: app.version.split("-")[0],
    CFBundlePackageType: "APPL",
    CFBundleSignature: "????",
    CFBundleExecutable: app.mainBinaryName,
    CFBundleIconFile: icon,
    NSPrincipalClass: "NSApplication",
    LSMinimumSystemVersion: app.bundle.macOS.minimumSystemVersion,
    NSHumanReadableCopyright: app.bundle.copyright,
    LSApplicationCategoryType: "public.app-category.productivity",
  };
  const lines = Object.entries(entries).map(([key, value]) => `  <key>${key}</key>\n  <string>${value}</string>`);
  return `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
${lines.join("\n")}
  <key>NSHighResolutionCapable</key>
  <true/>
</dict>
</plist>
`;
}
