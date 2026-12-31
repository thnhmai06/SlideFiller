// The header of the home page: logo, links, theme, language, and the search box at the right end. Ejected, because Docusaurus has no
// place for the theme button before the language menu, and its language menu cannot remember the choice.
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import { useLocation } from "@docusaurus/router";
import { useThemeConfig } from "@docusaurus/theme-common";
import { useAlternatePageUtils, useNavbarMobileSidebar } from "@docusaurus/theme-common/internal";
import ColorModeToggle from "@theme/Navbar/ColorModeToggle";
import Logo from "@theme/Navbar/Logo";
import MobileSidebarToggle from "@theme/Navbar/MobileSidebar/Toggle";
import NavbarItem, { type Props as ItemProps } from "@theme/NavbarItem";
import SearchBar from "@theme/SearchBar";
import { GLOBE } from "../../icons";

function Language() {
  const {
    i18n: { currentLocale, locales, localeConfigs },
  } = useDocusaurusContext();
  const { createUrl } = useAlternatePageUtils();
  const { search, hash } = useLocation();

  // Only a choice of the person is kept, for the home page to open in the same language.
  const choose = (locale: string) => {
    try {
      localStorage.setItem("language", locale);
    } catch {
      // A browser may forbid storage; the language still changes.
    }
    location.assign(createUrl({ locale, fullyQualified: false }) + search + hash);
  };

  return (
    <label className="header-language">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={GLOBE} />
      </svg>
      <select aria-label="Ngôn ngữ / Language" value={currentLocale} onChange={(e) => choose(e.target.value)}>
        {locales.map((locale) => (
          <option key={locale} value={locale} lang={localeConfigs[locale]!.htmlLang}>
            {localeConfigs[locale]!.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function NavbarContent() {
  const mobileSidebar = useNavbarMobileSidebar();
  const items = useThemeConfig().navbar.items as ItemProps[];
  return (
    <div className="navbar__inner">
      <Logo />
      {items.map((item, i) => (
        <NavbarItem {...item} key={i} />
      ))}
      <ColorModeToggle />
      <Language />
      <div className="header-search">
        <SearchBar />
      </div>
      {!mobileSidebar.disabled && <MobileSidebarToggle />}
    </div>
  );
}
