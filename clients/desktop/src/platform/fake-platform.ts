/*
 * Copyright (C) 2027 Mai Thành (thnhmai06)
 *
 * Solution: SlideFiller
 * Project: slidefiller-desktop
 * File: fake-platform.ts
 *
 * This file is part of this solution.
 * You can find the full source code here: https://github.com/thnhmai06/SlideFiller.
 *
 * Licensed under the Apache License 2.0.
 * See the LICENSE file in the project root for full license information.
 */

import { FakePipe } from "@/daemon/fake-pipe";
import type { Files, Machine, Platform, PreferenceFile, Shell } from "./platform";

/** The platform of the stories: nothing is there, and a story says what it needs otherwise. */
export function fakePlatform(
  over: {
    machine?: Partial<Machine>;
    preferences?: Partial<PreferenceFile>;
    draft?: Partial<PreferenceFile>;
    files?: Partial<Files>;
    shell?: Partial<Shell>;
  } = {},
): Platform & { pipe: FakePipe } {
  return {
    pipe: new FakePipe(),
    preferences: { load: async () => null, save: async () => {}, ...over.preferences },
    draft: { load: async () => null, save: async () => {}, ...over.draft },
    files: {
      pick: async () => [],
      pickFolder: async () => null,
      exportLogs: async () => null,
      modified: async (paths) => paths.map(() => null),
      open: async () => {},
      reveal: async () => {},
      // Says nothing: the slides stay blank.
      renderer: () => ({ write: () => {}, end: () => {} }),
      previewUrl: (path) => path,
      savePreview: async () => false,
      writeFailure: async () => {},
      readLog: async (_, from) => ({ text: "", end: from }),
      onDrop: () => () => {},
      ...over.files,
    },
    shell: {
      listen: () => {},
      setTitle: () => {},
      setProgress: () => {},
      setTray: () => {},
      notify: () => {},
      show: () => {},
      hide: () => {},
      openPage: async () => {},
      quit: async () => {},
      ...over.shell,
    },
    machine: async () => ({ os: "linux", tray: true, ...over.machine }),
    refusedFolder: async () => null,
  };
}
