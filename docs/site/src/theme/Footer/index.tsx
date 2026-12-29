// The footer of the home page: logo, the four pages of the header with their icons, and the copyright.
import Link from "@docusaurus/Link";
import Translate from "@docusaurus/Translate";
import { useThemeConfig } from "@docusaurus/theme-common";
import ExternalLinkIcon from "@theme/Icon/ExternalLink";
import Logo from "@theme/Navbar/Logo";
import { ABOUT, DOCS, DOWNLOAD, GITHUB } from "../icons";

/** In the order of the links in docusaurus.config.ts. */
const ICONS = [ABOUT, DOWNLOAD, DOCS, GITHUB];

export default function Footer() {
  const { links, copyright } = useThemeConfig().footer!;
  return (
    <footer className="footer">
      <div className="footer__row">
        <Logo />
        {(links as { label: string; to?: string; href?: string }[]).map(({ label, to, href }, i) => {
          const outside = href?.startsWith("https:");
          return (
            <Link
              key={label}
              className="footer__link"
              to={to ?? href}
              target={outside ? "_blank" : "_self"}
              autoAddBaseUrl={!href}
            >
              <svg viewBox={ICONS[i] === GITHUB ? "0 0 16 16" : "0 0 24 24"} aria-hidden="true">
                <path d={ICONS[i]} />
              </svg>
              {label}
              {outside && <ExternalLinkIcon width={15} height={15} />}
            </Link>
          );
        })}
        <span className="footer__copy">{copyright}</span>
      </div>
      <p className="footer__review">
        <Translate id="footer.review">Slides are filled automatically. Please review them before presenting.</Translate>
      </p>
    </footer>
  );
}
