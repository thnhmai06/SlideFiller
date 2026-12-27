import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { CopyPath } from "@/components/ui/path-row";
import type { Machine } from "@/platform/platform";
import type { Language, Theme } from "@/services/preferences";
import { wordsOf } from "@/services/services";

type RefusedScreenProps = {
  folder: string;
  os: Machine["os"];
  language: Language;
  theme: Theme;
  onQuit: () => void;
};

/** Takes the place of the app when it cannot keep its data beside itself: says how to put that right. */
export function RefusedScreen({ folder, os, language, theme, onQuit }: RefusedScreenProps) {
  const { desktop, settings } = wordsOf(language);
  const text = desktop.refused;
  const dark = theme === "system" ? matchMedia("(prefers-color-scheme: dark)").matches : theme === "dark";
  return (
    <div className={dark ? "kit-root dark" : "kit-root"} lang={language}>
      <div className="kit">
        <main className="kit-main" style={{ justifyContent: "center" }}>
          <EmptyState
            icon="folder"
            title={text.title}
            action={
              <Button variant="primary" onClick={onQuit}>
                {text.quit}
              </Button>
            }
          >
            {text.why}
            <br />
            <CopyPath value={folder} copyHint={settings.copyPath} doneLabel={settings.copied} />
            <br />
            <br />
            {text.remedy[os]}
          </EmptyState>
        </main>
      </div>
    </div>
  );
}
