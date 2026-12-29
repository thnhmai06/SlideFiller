// The theme button of the home page: two states. Docusaurus's own button also offers "system".
import { useColorMode } from "@docusaurus/theme-common";
import { translate } from "@docusaurus/Translate";
import { THEME_DARK, THEME_LIGHT } from "../../icons";

export default function ColorModeToggle({ className }: { className?: string }) {
  const { colorMode, setColorMode } = useColorMode();
  const dark = colorMode === "dark";
  const light = translate({ id: "header.theme.light", message: "Light" });
  const night = translate({ id: "header.theme.dark", message: "Dark" });
  const label = translate(
    { id: "header.theme.button", message: "Theme: {now}. Click to switch to {next}." },
    { now: dark ? night : light, next: dark ? light : night },
  );
  return (
    <button
      type="button"
      className={`header-theme ${className ?? ""}`}
      title={label}
      aria-label={label}
      onClick={() => setColorMode(dark ? "light" : "dark")}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={dark ? THEME_DARK : THEME_LIGHT} />
      </svg>
    </button>
  );
}
