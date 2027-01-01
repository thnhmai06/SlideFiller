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
