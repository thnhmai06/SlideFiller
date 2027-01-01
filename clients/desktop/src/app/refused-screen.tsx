import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { CopyPath } from "@/components/ui/path-row";
import type { Language, Theme } from "@/services/preferences";
import { wordsOf } from "@/services/services";
import { LoneScreen } from "./lone-screen";

type RefusedScreenProps = {
  folder: string;
  language: Language;
  theme: Theme;
  onQuit: () => void;
};

/** Takes the place of the app when it cannot keep its data beside itself: says how to put that right. */
export function RefusedScreen({ folder, language, theme, onQuit }: RefusedScreenProps) {
  const { desktop, settings } = wordsOf(language);
  const text = desktop.refused;
  return (
    <LoneScreen language={language} theme={theme}>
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
        {text.remedy}
      </EmptyState>
    </LoneScreen>
  );
}
