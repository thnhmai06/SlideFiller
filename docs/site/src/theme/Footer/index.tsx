// The footer of the home page, whole: what it says, its links and its sizes are those of home/index.html.
import Link from "@docusaurus/Link";
import Translate, { translate } from "@docusaurus/Translate";
import { useThemeConfig } from "@docusaurus/theme-common";
import Logo from "@theme/Navbar/Logo";
import { useEffect, useRef, useState } from "react";
import { ABOUT, DOCS, DOWNLOAD, GITHUB, OPEN } from "../icons";

/** In the order of the links in docusaurus.config.ts. */
const ICONS = [ABOUT, DOWNLOAD, DOCS, GITHUB];

function Icon({ path, className }: { path: string; className?: string }) {
  return (
    <svg className={className} viewBox={path === GITHUB ? "0 0 16 16" : "0 0 24 24"} aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

/** The last line is typed once it is reached. What is not typed yet keeps its place, so nothing moves. */
function Last() {
  const text = translate({ id: "footer.last", message: "Just design, SlideFiller does the rest." });
  const title = useRef<HTMLHeadingElement>(null);
  const [typed, setTyped] = useState(text.length);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    const type = (n: number) => {
      setTyped(n);
      if (n < text.length) timer = window.setTimeout(type, text[n] === " " ? 70 : 42, n + 1);
    };
    setMoving(true);
    setTyped(0);
    const reached = new IntersectionObserver(([entry]) => {
      if (!entry!.isIntersecting) return;
      reached.disconnect();
      type(0);
    });
    reached.observe(title.current!);
    return () => {
      reached.disconnect();
      clearTimeout(timer);
    };
  }, [text]);

  return (
    <h2 ref={title} aria-label={text}>
      <span className={moving ? "footer__typed" : undefined}>{text.slice(0, typed)}</span>
      <span className="footer__rest">{text.slice(typed)}</span>
    </h2>
  );
}

export default function Footer() {
  const { links, copyright } = useThemeConfig().footer!;
  const pages = links as { label: string; to?: string; href?: string }[];
  return (
    <footer className="footer">
      <div className="footer__in">
        <div className="footer__last">
          <Last />
          <Link className="footer__download" to={pages[1]!.href} target="_self" autoAddBaseUrl={false}>
            <Icon path={DOWNLOAD} />
            <Translate id="footer.download">Download for free</Translate>
          </Link>
        </div>
        <div className="footer__row">
          <Logo />
          {pages.map(({ label, to, href }, i) => {
            const outside = href?.startsWith("https:");
            return (
              <Link
                key={label}
                className="footer__link"
                to={to ?? href}
                target={outside ? "_blank" : "_self"}
                autoAddBaseUrl={!href}
              >
                <Icon path={ICONS[i]!} />
                {label}
                {outside && (
                  <>
                    <Icon path={OPEN} className="footer__out" />
                    <span className="footer__sr">
                      <Translate id="footer.outside">(opens a new tab)</Translate>
                    </span>
                  </>
                )}
              </Link>
            );
          })}
          <span className="footer__copy">
            {copyright}
            <small>
              <Translate
                id="footer.photos"
                values={{
                  author: (
                    <a href="https://www.flickr.com/photos/wocintechchat/" target="_blank" rel="noopener">
                      WOCinTech Chat
                    </a>
                  ),
                  license: (
                    <a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noopener">
                      CC BY 2.0
                    </a>
                  ),
                }}
              >
                {"Photos: {author}, {license}, cropped."}
              </Translate>
            </small>
          </span>
        </div>
        <p className="footer__review">
          <Translate id="footer.review">
            Slides are filled automatically. Please review them before presenting.
          </Translate>
        </p>
      </div>
    </footer>
  );
}
